"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { config } from "@/lib/config";
import { CONTACT_EMAIL } from "@/lib/contact";
import { revokeToken } from "@/lib/gsc/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  checkClientName,
  checkEmail,
  checkLabel,
  checkNewPassword,
  deleteAccount,
} from "./core";
import { eraseSteps } from "./erase";

export type ActionResult = { ok: boolean; error?: string; message?: string };

const SIGN_IN_AGAIN: ActionResult = { ok: false, error: "Your session has ended. Sign in again." };
const UNAVAILABLE: ActionResult = { ok: false, error: "Accounts aren't available on this server." };

async function signedIn() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? { supabase, user } : null;
}

/** Checks a password without touching the user's own session cookies. */
async function passwordMatches(email: string, password: string): Promise<boolean> {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !password) return false;
  const probe = createPlainClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { error } = await probe.auth.signInWithPassword({ email, password });
  return !error;
}

export async function updateProfile(input: { name: string; workspaceName: string }): Promise<ActionResult> {
  const s = await signedIn();
  if (!isSupabaseConfigured) return UNAVAILABLE;
  if (!s) return SIGN_IN_AGAIN;
  const name = checkLabel(input.name, "Your name");
  if (!name.ok) return { ok: false, error: name.error };
  const workspace = checkLabel(input.workspaceName, "The workspace name");
  if (!workspace.ok) return { ok: false, error: workspace.error };
  const { error } = await s.supabase
    .from("profiles")
    .update({ name: name.value, workspace_name: workspace.value })
    .eq("id", s.user.id);
  if (error) return { ok: false, error: "Couldn't save your details. Please try again." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Details saved." };
}

export async function changeEmail(input: { email: string }): Promise<ActionResult> {
  const s = await signedIn();
  if (!isSupabaseConfigured) return UNAVAILABLE;
  if (!s) return SIGN_IN_AGAIN;
  const email = checkEmail(input.email);
  if (!email.ok) return { ok: false, error: email.error };
  if (email.value === s.user.email?.toLowerCase()) return { ok: false, error: "That is already your email address." };
  const { error } = await s.supabase.auth.updateUser({ email: email.value }, { emailRedirectTo: `${config.appUrl}/settings` });
  if (error) {
    const m = error.message.toLowerCase();
    if (m.includes("already") || m.includes("registered")) return { ok: false, error: "Another account already uses that address." };
    if (m.includes("rate limit")) return { ok: false, error: "Too many attempts. Wait a few minutes and try again." };
    return { ok: false, error: "Couldn't start the email change. Please try again." };
  }
  return {
    ok: true,
    message: `Confirmation sent. Open the link we emailed (check both your old and new inbox); your address changes once you confirm.`,
  };
}

export async function changePassword(input: { current: string; next: string }): Promise<ActionResult> {
  const s = await signedIn();
  if (!isSupabaseConfigured) return UNAVAILABLE;
  if (!s || !s.user.email) return SIGN_IN_AGAIN;
  const next = checkNewPassword(input.next, input.current);
  if (!next.ok) return { ok: false, error: next.error };
  if (!(await passwordMatches(s.user.email, input.current))) return { ok: false, error: "The current password isn't right." };
  const { error } = await s.supabase.auth.updateUser({ password: next.value });
  if (error) return { ok: false, error: "Couldn't change the password. Please try again." };
  return { ok: true, message: "Password changed." };
}

/** Ends every session on every device, this one included. */
export async function signOutEverywhere(): Promise<ActionResult> {
  const s = await signedIn();
  if (!isSupabaseConfigured) return UNAVAILABLE;
  if (!s) return SIGN_IN_AGAIN;
  const { error } = await s.supabase.auth.signOut({ scope: "global" });
  if (error) return { ok: false, error: "Couldn't sign out of your other devices. Please try again." };
  redirect("/login");
}

/** Deletes the account for good. Order and failure rules live in core.ts. */
export async function deleteMyAccount(input: { typedEmail: string; password: string }): Promise<ActionResult> {
  const s = await signedIn();
  if (!isSupabaseConfigured) return UNAVAILABLE;
  if (!s || !s.user.email) return SIGN_IN_AGAIN;
  const admin = createAdminClient();
  if (!admin) {
    return { ok: false, error: `Account deletion isn't available right now. Write to ${CONTACT_EMAIL} and we'll do it by hand.` };
  }
  const { user } = s;
  const email = user.email!;

  const res = await deleteAccount(
    {
      verifyPassword: () => passwordMatches(email, input.password),
      ...eraseSteps(admin, { id: user.id, email }),
    },
    { email, typedEmail: input.typedEmail, password: input.password },
  );
  if (!res.ok) return { ok: false, error: res.error };

  try {
    await s.supabase.auth.signOut({ scope: "local" });
  } catch {
    /* The user no longer exists; the cookie is useless anyway. */
  }
  redirect("/login");
}

/** Form action: forgets the Search Console grant, at Google and here. */
export async function disconnectSearchConsole(): Promise<void> {
  const s = await signedIn();
  if (!s) redirect("/login");
  const admin = createAdminClient();
  let status = "error";
  if (admin) {
    const { data } = await admin.from("gsc_connections").select("refresh_token").eq("user_id", s.user.id).maybeSingle();
    if (data?.refresh_token) await revokeToken(data.refresh_token as string);
    const { error } = await admin.from("gsc_connections").delete().eq("user_id", s.user.id);
    if (!error) status = "disconnected";
  }
  revalidatePath("/settings");
  redirect(`/settings?gsc=${status}`);
}

/** Groups a site under a client. Empty clears it. Open to every plan. */
export async function setRepoClientName(repoId: string, raw: string): Promise<ActionResult> {
  const s = await signedIn();
  if (!isSupabaseConfigured) return UNAVAILABLE;
  if (!s) return SIGN_IN_AGAIN;
  const name = checkClientName(raw);
  if (!name.ok) return { ok: false, error: name.error };
  const { data, error } = await s.supabase
    .from("repositories")
    .update({ client_name: name.value })
    .eq("id", repoId)
    .select("id");
  if (error?.code === "42703" || error?.code === "PGRST204") {
    return { ok: false, error: "Client names aren't available yet on this server." };
  }
  if (error || !data?.length) return { ok: false, error: "Couldn't save the client name. Please try again." };
  revalidatePath("/repositories");
  revalidatePath(`/repositories/${repoId}`);
  return { ok: true, message: name.value ? "Saved." : "Client removed." };
}
