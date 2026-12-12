import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Support tickets: types, validation, and reads/replies that take a Supabase
 * client. The customer's pages pass the signed-in client (RLS limits it to
 * their own tickets); the admin screen passes the service-role client, which
 * also lets it write as 'staff' and close tickets.
 */

export const TICKET_CATEGORIES = ["billing", "audits", "monitoring", "account", "bug", "other"] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];
export type TicketStatus = "open" | "answered" | "closed";
export type TicketAuthor = "user" | "staff";

export const CATEGORY_LABEL: Record<TicketCategory, string> = {
  billing: "Billing",
  audits: "Audits and fixes",
  monitoring: "Monitoring",
  account: "Account",
  bug: "Something is broken",
  other: "Other",
};

export const SUBJECT_MAX = 120;
export const SUBJECT_MIN = 3;
export const BODY_MAX = 5000;

export interface Ticket {
  id: string;
  userId: string;
  subject: string;
  category: TicketCategory;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  author: TicketAuthor;
  body: string;
  createdAt: string;
}

export interface TicketWithMessages extends Ticket {
  messages: TicketMessage[];
}

export type Valid<T> = { ok: true; value: T } | { ok: false; error: string };

export interface NewTicketInput {
  subject: string;
  category: TicketCategory;
  message: string;
}

export function isCategory(v: unknown): v is TicketCategory {
  return typeof v === "string" && (TICKET_CATEGORIES as readonly string[]).includes(v);
}

export function validateMessageBody(raw: unknown): Valid<string> {
  const body = typeof raw === "string" ? raw.replace(/\r\n/g, "\n").trim() : "";
  if (!body) return { ok: false, error: "Write a message first." };
  if (body.length > BODY_MAX) return { ok: false, error: `Messages are limited to ${BODY_MAX} characters.` };
  return { ok: true, value: body };
}

export function validateNewTicket(raw: { subject?: unknown; category?: unknown; message?: unknown }): Valid<NewTicketInput> {
  const subject = typeof raw.subject === "string" ? raw.subject.trim().replace(/\s+/g, " ") : "";
  if (subject.length < SUBJECT_MIN) return { ok: false, error: "Give your request a short subject." };
  if (subject.length > SUBJECT_MAX) return { ok: false, error: `The subject is limited to ${SUBJECT_MAX} characters.` };
  if (!isCategory(raw.category)) return { ok: false, error: "Pick a category." };
  const body = validateMessageBody(raw.message);
  if (!body.ok) return body;
  return { ok: true, value: { subject, category: raw.category, message: body.value } };
}

/** The database's anti-burst trigger raises this message. */
export function isRateLimited(error: { message?: string } | null | undefined): boolean {
  return Boolean(error?.message?.includes("support_rate_limited"));
}

// ── Rows ↔ domain ────────────────────────────────────────────────────
interface TicketRow {
  id: string;
  user_id: string;
  subject: string;
  category: string;
  status: string;
  created_at: string;
  updated_at: string;
}
interface MessageRow {
  id: string;
  ticket_id: string;
  author: string;
  body: string;
  created_at: string;
}

const toTicket = (r: TicketRow): Ticket => ({
  id: r.id,
  userId: r.user_id,
  subject: r.subject,
  category: isCategory(r.category) ? r.category : "other",
  status: r.status === "answered" || r.status === "closed" ? r.status : "open",
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});
const toMessage = (r: MessageRow): TicketMessage => ({
  id: r.id,
  ticketId: r.ticket_id,
  author: r.author === "staff" ? "staff" : "user",
  body: r.body,
  createdAt: r.created_at,
});

const TICKET_COLS = "id, user_id, subject, category, status, created_at, updated_at";
const MESSAGE_COLS = "id, ticket_id, author, body, created_at";

export type ReadResult<T> = { ok: true; value: T } | { ok: false; missingTable: boolean };

const isMissingTable = (code?: string) => code === "42P01" || code === "PGRST205";

/**
 * Tickets with their messages, most recently active first. With the
 * customer's client, RLS keeps it to their own; pass `status` or `userId`
 * to narrow a staff view.
 */
export async function listTickets(
  db: SupabaseClient,
  opts: { status?: TicketStatus; userId?: string; limit?: number } = {},
): Promise<ReadResult<TicketWithMessages[]>> {
  let q = db.from("support_tickets").select(TICKET_COLS).order("updated_at", { ascending: false }).limit(opts.limit ?? 50);
  if (opts.status) q = q.eq("status", opts.status);
  if (opts.userId) q = q.eq("user_id", opts.userId);
  const { data: tickets, error } = await q;
  if (error) return { ok: false, missingTable: isMissingTable(error.code) };
  const rows = (tickets ?? []) as TicketRow[];
  if (!rows.length) return { ok: true, value: [] };

  const { data: msgs, error: msgError } = await db
    .from("support_messages")
    .select(MESSAGE_COLS)
    .in("ticket_id", rows.map((t) => t.id))
    .order("created_at", { ascending: true });
  if (msgError) return { ok: false, missingTable: isMissingTable(msgError.code) };
  const byTicket = new Map<string, TicketMessage[]>();
  for (const m of (msgs ?? []) as MessageRow[]) {
    const list = byTicket.get(m.ticket_id) ?? [];
    list.push(toMessage(m));
    byTicket.set(m.ticket_id, list);
  }
  return { ok: true, value: rows.map((r) => ({ ...toTicket(r), messages: byTicket.get(r.id) ?? [] })) };
}

export async function getTicket(db: SupabaseClient, id: string): Promise<TicketWithMessages | null> {
  const { data } = await db.from("support_tickets").select(TICKET_COLS).eq("id", id).maybeSingle();
  if (!data) return null;
  const { data: msgs } = await db
    .from("support_messages")
    .select(MESSAGE_COLS)
    .eq("ticket_id", id)
    .order("created_at", { ascending: true });
  return { ...toTicket(data as TicketRow), messages: ((msgs ?? []) as MessageRow[]).map(toMessage) };
}

export type WriteResult = { ok: true; id?: string } | { ok: false; error: string; rateLimited?: boolean };

/** New ticket and first message in one database call (RPC create_support_ticket). */
export async function createTicket(db: SupabaseClient, input: NewTicketInput): Promise<WriteResult> {
  const { data, error } = await db.rpc("create_support_ticket", {
    p_subject: input.subject,
    p_category: input.category,
    p_body: input.message,
  });
  if (isRateLimited(error)) return { ok: false, rateLimited: true, error: "You've sent several requests in the last hour. Please wait a little before the next one." };
  if (error) {
    console.error("[support/create]", error.code, error.message);
    return { ok: false, error: "Couldn't send your request. Please try again in a minute." };
  }
  return { ok: true, id: String(data) };
}

/**
 * Adds a message. As 'user' (customer client) RLS checks ownership and that
 * the ticket isn't closed; as 'staff' pass the service-role client. The
 * database moves the status: staff reply -> answered, customer reply -> open.
 */
export async function replyToTicket(
  db: SupabaseClient,
  ticketId: string,
  author: TicketAuthor,
  rawBody: unknown,
): Promise<WriteResult> {
  const body = validateMessageBody(rawBody);
  if (!body.ok) return body;
  // The owner id comes from the ticket itself, never from the caller.
  const { data: ticket } = await db.from("support_tickets").select("user_id, status").eq("id", ticketId).maybeSingle();
  if (!ticket) return { ok: false, error: "That request wasn't found." };
  if (ticket.status === "closed" && author === "user") return { ok: false, error: "This request is closed. Open a new one if you need more help." };
  const { error } = await db
    .from("support_messages")
    .insert({ ticket_id: ticketId, user_id: ticket.user_id, author, body: body.value });
  if (isRateLimited(error)) return { ok: false, rateLimited: true, error: "You've sent a lot of messages in the last hour. Please wait a little." };
  if (error) {
    console.error("[support/reply]", error.code, error.message);
    return { ok: false, error: "Couldn't send your message. Please try again in a minute." };
  }
  return { ok: true };
}

/** Staff only: pass the service-role client (users have no UPDATE right). */
export async function setTicketStatus(db: SupabaseClient, ticketId: string, status: TicketStatus): Promise<WriteResult> {
  const { error } = await db.from("support_tickets").update({ status, updated_at: new Date().toISOString() }).eq("id", ticketId);
  if (error) return { ok: false, error: "Couldn't update the request." };
  return { ok: true };
}
