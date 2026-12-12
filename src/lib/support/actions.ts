"use server";

import { revalidatePath } from "next/cache";
import { CONTACT_EMAIL } from "@/lib/contact";
import { config } from "@/lib/config";
import { escapeHtml, sendTransactionalEmail } from "@/lib/email/send";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { CATEGORY_LABEL, createTicket, replyToTicket, validateNewTicket, type NewTicketInput } from "./tickets";

export type SupportState = { status: "idle" } | { status: "done"; message: string } | { status: "error"; error: string };

async function signedIn() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ? { supabase, user: data.user } : null;
}

/** Tells the operator a ticket needs reading. Never blocks the customer's action. */
async function notifyOperator(email: string | undefined, subject: string, text: string) {
  const link = `${config.appUrl}/support`;
  await sendTransactionalEmail({
    to: CONTACT_EMAIL,
    subject,
    text: `${text}\n\nFrom: ${email ?? "unknown"}\nTheir page: ${link}`,
    html: `<p style="white-space:pre-wrap">${escapeHtml(text)}</p><p>From: ${escapeHtml(email ?? "unknown")}</p>`,
  });
}

export async function createTicketAction(_prev: SupportState, form: FormData): Promise<SupportState> {
  const s = await signedIn();
  if (!s) return { status: "error", error: "Sign in again to contact support." };
  const checked = validateNewTicket({
    subject: form.get("subject"),
    category: form.get("category"),
    message: form.get("message"),
  });
  if (!checked.ok) return { status: "error", error: checked.error };
  const input: NewTicketInput = checked.value;

  const res = await createTicket(s.supabase, input);
  if (!res.ok) return { status: "error", error: res.error };
  revalidatePath("/support");
  await notifyOperator(
    s.user.email,
    `[Septune support] ${input.subject}`,
    `${CATEGORY_LABEL[input.category]}: ${input.subject}\n\n${input.message}`,
  );
  return { status: "done", message: "Sent. The answer will arrive by email and on this page." };
}

export async function replyAction(_prev: SupportState, form: FormData): Promise<SupportState> {
  const s = await signedIn();
  if (!s) return { status: "error", error: "Sign in again to reply." };
  const ticketId = String(form.get("ticketId") ?? "");
  const res = await replyToTicket(s.supabase, ticketId, "user", form.get("message"));
  if (!res.ok) return { status: "error", error: res.error };
  revalidatePath("/support");
  await notifyOperator(s.user.email, "[Septune support] New reply on a request", String(form.get("message") ?? "").slice(0, 1000));
  return { status: "done", message: "Reply sent." };
}
