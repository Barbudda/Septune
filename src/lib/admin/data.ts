import "server-only";
import type { Plan } from "@/types";
import { BILLING_OPEN, PRICING_TIERS, accountPlan } from "@/lib/pricing";
import { integrationChecks, isOperator, type IntegrationCheck } from "@/lib/integrations";
import { getTicket, listTickets, type TicketStatus, type TicketWithMessages } from "@/lib/support/tickets";
import type { Operator } from "./guard";

/**
 * Everything the console reads. Each function takes the Operator returned by
 * requireAdmin(): no operator, no service-role client, no data.
 */

/** A read either works or says why, so a missing migration shows as such instead of as zeros. */
export type Read<T> = { ok: true; value: T } | { ok: false; error: string };

const failed = (what: string, e: { code?: string; message: string }): { ok: false; error: string } => {
  console.error(`[admin] ${what}:`, e.code, e.message);
  const missing = /42P01|42703|PGRST20[245]/.test(e.code ?? "");
  return { ok: false, error: missing ? "Une migration manque sur cette base (0010 à 0012)." : "La base n'a pas répondu. Recharge la page." };
};

// ── Overview ───────────────────────────────────────────────────────────
export interface Overview {
  users: number;
  users_7d: number;
  users_30d: number;
  active_30d: number;
  paying_pro: number;
  paying_studio: number;
  past_due: number;
  cancelling: number;
  granted: number;
  suspended: number;
  sites: number;
  audits_7d: number;
  monitors: number;
  monitors_late: number;
  checks_24h: number;
  checks_failed_24h: number;
  alerts_7d: number;
  preorders_waiting: number;
  signups_by_day: { day: string; count: number }[];
  /** List price × paying accounts, in euros. Ignores discounts and taxes: Stripe has the real figure. */
  mrrEstimate: number;
  openTickets: number;
  billingOpen: boolean;
}

const price = (p: Plan) => PRICING_TIERS.find((t) => t.id === p)!.priceMonthly;

export async function getOverview(op: Operator): Promise<Read<Overview>> {
  const [{ data, error }, tickets] = await Promise.all([
    op.db.rpc("admin_overview"),
    op.db.from("support_tickets").select("id", { count: "exact", head: true }).eq("status", "open"),
  ]);
  if (error) return failed("overview", error);
  if (tickets.error) return failed("overview.tickets", tickets.error);
  const o = data as Omit<Overview, "mrrEstimate" | "openTickets" | "billingOpen">;
  return {
    ok: true,
    value: {
      ...o,
      mrrEstimate: o.paying_pro * price("pro") + o.paying_studio * price("studio"),
      openTickets: tickets.count ?? 0,
      billingOpen: BILLING_OPEN,
    },
  };
}

// ── Accounts ───────────────────────────────────────────────────────────
export const USER_FILTERS = ["all", "paying", "past_due", "granted", "suspended"] as const;
export type UserFilter = (typeof USER_FILTERS)[number];
export const USERS_PER_PAGE = 50;

export interface UserRow {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  confirmed: boolean;
  /** What Stripe says. */
  plan: string;
  subscription_status: string | null;
  comp_plan: string | null;
  comp_until: string | null;
  suspended_at: string | null;
  sites: number;
  monitors: number;
  total: number;
  /** What the account really gets. */
  effective: Plan;
}

export async function listUsers(
  op: Operator,
  q: { search?: string; filter?: UserFilter; page?: number },
): Promise<Read<{ users: UserRow[]; total: number; pages: number }>> {
  const { data, error } = await op.db.rpc("admin_list_users", {
    p_search: q.search?.trim().slice(0, 200) || null,
    p_filter: q.filter ?? "all",
    p_limit: USERS_PER_PAGE,
    p_offset: (Math.max(1, q.page ?? 1) - 1) * USERS_PER_PAGE,
  });
  if (error) return failed("users", error);
  const users = ((data ?? []) as Omit<UserRow, "effective">[]).map((u) => ({ ...u, effective: accountPlan(u.plan, u) }));
  const total = users[0]?.total ?? 0;
  return { ok: true, value: { users, total, pages: Math.max(1, Math.ceil(total / USERS_PER_PAGE)) } };
}

export interface UserDetail {
  /** Some reads failed: the page must say so instead of passing the gaps off as zeros. */
  incomplete: boolean;
  id: string;
  email: string;
  isOperator: boolean;
  confirmed: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  name: string | null;
  workspace: string | null;
  effective: Plan;
  billing: {
    plan: string;
    status: string | null;
    periodEnd: string | null;
    cancelAt: string | null;
    customerId: string | null;
    /** The customer in the Stripe dashboard. */
    url: string | null;
  };
  grant: { plan: string | null; until: string | null };
  suspendedAt: string | null;
  note: string;
  sites: {
    id: string;
    full_name: string;
    production_url: string;
    score: number;
    last_audit_at: string | null;
    monitor: { enabled: boolean; frequency: string; last_check_at: string | null; last_level: string | null } | null;
  }[];
  tickets: TicketWithMessages[];
  events: AdminEvent[];
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

export async function getUserDetail(op: Operator, id: string): Promise<UserDetail | null> {
  if (!isUuid(id)) return null;
  const { data: auth } = await op.db.auth.admin.getUserById(id);
  const u = auth?.user;
  if (!u) return null;
  const [profile, override, sites, monitors, tickets, events] = await Promise.all([
    op.db
      .from("profiles")
      .select("name, workspace_name, plan, subscription_status, current_period_end, cancel_at, stripe_customer_id")
      .eq("id", id)
      .maybeSingle(),
    op.db.from("account_overrides").select("comp_plan, comp_until, suspended_at, note").eq("user_id", id).maybeSingle(),
    op.db
      .from("repositories")
      .select("id, full_name, production_url, score, last_audit_at")
      .eq("user_id", id)
      .order("connected_at", { ascending: false })
      .limit(100),
    op.db.from("monitors").select("repo_id, enabled, frequency, last_check_at, last_level").eq("user_id", id),
    listTickets(op.db, { userId: id, limit: 20 }),
    op.db.from("admin_events").select(EVENT_COLS).eq("target", id).order("id", { ascending: false }).limit(30),
  ]);
  const p = profile.data;
  const o = override.data;
  const customerId = (p?.stripe_customer_id as string | null) ?? null;
  const test = process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") ? "test/" : "";
  return {
    incomplete: [profile, override, sites, monitors, events].some((r) => r.error) || !tickets.ok,
    id,
    email: u.email ?? "",
    isOperator: isOperator(u.email),
    confirmed: Boolean(u.email_confirmed_at),
    createdAt: u.created_at,
    lastSignInAt: u.last_sign_in_at ?? null,
    name: p?.name ?? null,
    workspace: p?.workspace_name ?? null,
    effective: accountPlan(p?.plan, o),
    billing: {
      plan: p?.plan ?? "free",
      status: p?.subscription_status ?? null,
      periodEnd: p?.current_period_end ?? null,
      cancelAt: p?.cancel_at ?? null,
      customerId,
      url: customerId ? `https://dashboard.stripe.com/${test}customers/${encodeURIComponent(customerId)}` : null,
    },
    grant: { plan: o?.comp_plan ?? null, until: o?.comp_until ?? null },
    suspendedAt: o?.suspended_at ?? null,
    note: o?.note ?? "",
    sites: (sites.data ?? []).map((s) => ({ ...s, monitor: monitors.data?.find((m) => m.repo_id === s.id) ?? null })),
    tickets: tickets.ok ? tickets.value : [],
    events: (events.data ?? []) as AdminEvent[],
  };
}

// ── Support ────────────────────────────────────────────────────────────
export async function listSupport(op: Operator, status?: TicketStatus): Promise<Read<(TicketWithMessages & { email: string })[]>> {
  const res = await listTickets(op.db, { status, limit: 100 });
  if (!res.ok) return { ok: false, error: res.missingTable ? "La migration 0012 manque sur cette base." : "La base n'a pas répondu. Recharge la page." };
  const ids = [...new Set(res.value.map((t) => t.userId))];
  const { data } = ids.length ? await op.db.from("profiles").select("id, email").in("id", ids) : { data: [] };
  const emails = new Map((data ?? []).map((p) => [p.id as string, p.email as string]));
  return { ok: true, value: res.value.map((t) => ({ ...t, email: emails.get(t.userId) ?? "" })) };
}

export async function getSupportTicket(op: Operator, id: string): Promise<(TicketWithMessages & { email: string }) | null> {
  if (!isUuid(id)) return null;
  const t = await getTicket(op.db, id);
  if (!t) return null;
  const { data } = await op.db.auth.admin.getUserById(t.userId);
  return { ...t, email: data?.user?.email ?? "" };
}

// ── Revenue ────────────────────────────────────────────────────────────
export interface Preorder {
  id: string;
  email: string;
  plan: string;
  source: string | null;
  created_at: string;
  notified_at: string | null;
}

export async function getRevenue(op: Operator): Promise<
  Read<{ preorders: Preorder[]; preordersTotal: number; events: { id: string; type: string; created_at: string }[]; billingOpen: boolean }>
> {
  const [preorders, events] = await Promise.all([
    op.db
      .from("preorders")
      .select("id, email, plan, source, created_at, notified_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(200),
    op.db.from("billing_events").select("id, type, created_at").order("created_at", { ascending: false }).limit(50),
  ]);
  const error = preorders.error ?? events.error;
  if (error) return failed("revenue", error);
  return {
    ok: true,
    value: {
      preorders: (preorders.data ?? []) as Preorder[],
      preordersTotal: preorders.count ?? 0,
      events: events.data ?? [],
      billingOpen: BILLING_OPEN,
    },
  };
}

// ── System ─────────────────────────────────────────────────────────────
export interface JobRun {
  id: number;
  job: string;
  started_at: string;
  finished_at: string | null;
  ok: boolean | null;
  detail: { checked?: number; failed?: number; alerted?: number; remaining?: number; error?: string };
}

export interface FailedCheck {
  id: string;
  user_id: string;
  repo_id: string;
  created_at: string;
  error: string | null;
  site: string;
}

export async function getSystem(op: Operator): Promise<
  Read<{ checks: IntegrationCheck[]; runs: JobRun[]; cronLate: boolean; failures: FailedCheck[] }>
> {
  const [runs, failures] = await Promise.all([
    op.db.from("job_runs").select("id, job, started_at, finished_at, ok, detail").order("id", { ascending: false }).limit(30),
    op.db
      .from("monitor_checks")
      .select("id, user_id, repo_id, created_at, error, repositories(full_name)")
      .eq("status", "error")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  const error = runs.error ?? failures.error;
  if (error) return failed("system", error);
  const last = runs.data?.[0]?.started_at;
  return {
    ok: true,
    value: {
      checks: integrationChecks(),
      runs: (runs.data ?? []) as JobRun[],
      // The cron runs once a day: past 26 hours something stopped it.
      cronLate: !last || Date.now() - Date.parse(last) > 26 * 3600_000,
      failures: (failures.data ?? []).map(({ repositories, ...f }) => ({
        ...f,
        site: (repositories as unknown as { full_name: string } | null)?.full_name ?? f.repo_id,
      })),
    },
  };
}

// ── Log ────────────────────────────────────────────────────────────────
const EVENT_COLS = "id, created_at, actor_email, ip, action, target, detail";
export interface AdminEvent {
  id: number;
  created_at: string;
  actor_email: string;
  ip: string | null;
  action: string;
  target: string | null;
  detail: Record<string, unknown>;
}

export async function listEvents(op: Operator, page = 1): Promise<Read<{ events: AdminEvent[]; emails: Map<string, string>; total: number; pages: number }>> {
  const per = 100;
  const from = (Math.max(1, page) - 1) * per;
  const { data, error, count } = await op.db
    .from("admin_events")
    .select(EVENT_COLS, { count: "exact" })
    .order("id", { ascending: false })
    .range(from, from + per - 1);
  if (error) return failed("events", error);
  // The log keeps ids only: it can't be edited, so an address in it would
  // outlive the account. The current one is looked up for display.
  const ids = [...new Set((data ?? []).map((e) => e.target as string | null).filter((t): t is string => !!t && isUuid(t)))];
  const { data: people } = ids.length ? await op.db.from("profiles").select("id, email").in("id", ids) : { data: [] };
  const emails = new Map((people ?? []).map((x) => [x.id as string, x.email as string]));
  return { ok: true, value: { events: (data ?? []) as AdminEvent[], emails, total: count ?? 0, pages: Math.max(1, Math.ceil((count ?? 0) / per)) } };
}
