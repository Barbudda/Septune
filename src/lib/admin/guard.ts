import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isOperator } from "@/lib/integrations";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { adminSecrets, verifySession, type AdminSecrets } from "./crypto";

/**
 * Who may see /admin. Three locks, each checked on every page and every
 * action, never only in a layout (a layout isn't re-run for an action):
 *
 *   1. signed in to Septune with a confirmed address listed in
 *      RANKFORGE_ADMIN_EMAILS;
 *   2. the console's own password;
 *   3. a one-time code from an authenticator app.
 *
 * Anyone failing the first gets the site's ordinary 404: the console never
 * says it exists. Anything missing from the setup closes it the same way.
 */

export const ADMIN_COOKIE = "septune_admin";

export interface Operator {
  id: string;
  email: string;
  secrets: AdminSecrets;
  /** Service-role client: bypasses RLS, so it only leaves here after lock 1. */
  db: SupabaseClient;
}

const currentOperator = cache(async (): Promise<Operator | null> => {
  const secrets = adminSecrets();
  const db = createAdminClient();
  if (!secrets || !db || !isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email || !user.email_confirmed_at || !isOperator(user.email)) return null;
  return { id: user.id, email: user.email, secrets, db };
});

/** Lock 1 only: for the console's sign-in page. */
export async function requireOperator(): Promise<Operator> {
  return (await currentOperator()) ?? notFound();
}

export async function hasConsoleSession(op: Operator): Promise<boolean> {
  return verifySession((await cookies()).get(ADMIN_COOKIE)?.value, op.id, op.secrets);
}

/** All three locks. Call it first in every console page and action. */
export async function requireAdmin(): Promise<Operator> {
  const op = await requireOperator();
  if (!(await hasConsoleSession(op))) redirect("/admin/login");
  return op;
}

export async function requestIp(): Promise<string | null> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip"))?.trim().slice(0, 64) || null;
}

/** Writes to the operator's log. False when the row didn't go in. */
export async function logAdminEvent(
  op: Operator,
  action: string,
  target: string | null = null,
  detail: Record<string, unknown> = {},
): Promise<boolean> {
  const { error } = await op.db
    .from("admin_events")
    .insert({ actor_id: op.id, actor_email: op.email, ip: await requestIp(), action, target, detail });
  if (error) console.error("[admin] log:", error.code, error.message);
  return !error;
}
