"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_MS, issueSession, matchTotp, verifyPassword } from "./crypto";
import { ADMIN_COOKIE, logAdminEvent, requireAdmin, requireOperator } from "./guard";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

export interface AdminLoginState {
  error?: string;
}

/**
 * Opens the console. The attempt is written down before anything is checked
 * and counted from the database, so parallel requests or another server
 * instance can't get extra tries. No log, no sign-in.
 */
export async function openConsole(_prev: AdminLoginState, form: FormData): Promise<AdminLoginState> {
  const op = await requireOperator();
  const unavailable = { error: "Console indisponible : le journal ne répond pas. La migration 0010 est-elle passée ?" };
  if (!(await logAdminEvent(op, "login.attempt"))) return unavailable;

  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const { data, error } = await op.db
    .from("admin_events")
    .select("action")
    .eq("actor_id", op.id)
    .in("action", ["login.attempt", "login.ok"])
    .gte("created_at", since)
    .order("id", { ascending: false })
    .limit(MAX_ATTEMPTS + 1);
  if (error || !data) return unavailable;
  // Attempts since the last success, this one included.
  const lastOk = data.findIndex((e) => e.action === "login.ok");
  const attempts = lastOk === -1 ? data.length : lastOk;
  if (attempts > MAX_ATTEMPTS) {
    return { error: "Trop d'essais. Attends 15 minutes avant de recommencer." };
  }

  const password = String(form.get("password") ?? "");
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  const passwordOk = await verifyPassword(password, op.secrets.passwordHash);
  const step = matchTotp(op.secrets.totpSecret, code);
  // One message for both, so a right password alone isn't confirmed.
  const wrong = { error: "Mot de passe ou code incorrect." };
  if (!passwordOk || step === null) return wrong;
  // The unique index refuses a code that already opened the console.
  if (!(await logAdminEvent(op, "login.ok", null, { totp_step: step }))) {
    return { error: "Ce code a déjà servi. Attends le suivant." };
  }

  (await cookies()).set(ADMIN_COOKIE, issueSession(op.id, op.secrets), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: SESSION_MS / 1000,
  });
  redirect("/admin");
}

export async function closeConsole(): Promise<void> {
  const op = await requireAdmin();
  await logAdminEvent(op, "logout");
  (await cookies()).delete({ name: ADMIN_COOKIE, path: "/admin" });
  redirect("/dashboard");
}
