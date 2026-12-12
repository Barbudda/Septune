/**
 * Règles pures de l'espace compte : validation des champs, suppression du
 * compte dans l'ordre sûr, export sans secret. Aucune dépendance à Next ou
 * à Supabase : tout arrive par paramètre, pour que les tests tournent seuls.
 */

export const NAME_MAX = 80;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type Checked<T> = { ok: true; value: T } | { ok: false; error: string };

export function checkLabel(raw: unknown, what: string): Checked<string> {
  const v = typeof raw === "string" ? raw.trim().replace(/\s+/g, " ") : "";
  if (!v) return { ok: false, error: `${what} can't be empty.` };
  if (v.length > NAME_MAX) return { ok: false, error: `${what} is limited to ${NAME_MAX} characters.` };
  return { ok: true, value: v };
}

/** Client name on a site: empty clears it. */
export function checkClientName(raw: unknown): Checked<string | null> {
  const v = typeof raw === "string" ? raw.trim().replace(/\s+/g, " ") : "";
  if (!v) return { ok: true, value: null };
  if (v.length > NAME_MAX) return { ok: false, error: `A client name is limited to ${NAME_MAX} characters.` };
  return { ok: true, value: v };
}

export function checkEmail(raw: unknown): Checked<string> {
  const v = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(v) || v.length > 254) return { ok: false, error: "That email address doesn't look right." };
  return { ok: true, value: v };
}

export function checkNewPassword(next: unknown, current: unknown): Checked<string> {
  const n = typeof next === "string" ? next : "";
  if (n.length < PASSWORD_MIN) return { ok: false, error: `The new password needs at least ${PASSWORD_MIN} characters.` };
  if (n.length > PASSWORD_MAX) return { ok: false, error: `The new password is limited to ${PASSWORD_MAX} characters.` };
  if (n === current) return { ok: false, error: "The new password must differ from the current one." };
  return { ok: true, value: n };
}

// ── Suppression du compte ────────────────────────────────────────────

export interface DeleteDeps {
  /** True when the password is the account's. */
  verifyPassword(): Promise<boolean>;
  /** Cancels every live Stripe subscription; throws when Stripe refuses. */
  cancelSubscriptions(): Promise<void>;
  /** Best effort: a failure here never blocks the deletion. */
  revokeGoogle(): Promise<void>;
  /** Removes the auth user (SQL cascade does the rest). Returns an error message or null. */
  deleteUser(): Promise<string | null>;
}

export type DeleteResult = { ok: true } | { ok: false; error: string; step: "input" | "password" | "stripe" | "delete" };

/**
 * The order matters: nothing irreversible happens before the checks pass.
 * Password and typed email first, then Stripe (if it fails, nothing is
 * deleted), then Google (best effort), and only then the user.
 */
export async function deleteAccount(
  deps: DeleteDeps,
  input: { email: string; typedEmail: string; password: string },
): Promise<DeleteResult> {
  if (input.typedEmail.trim().toLowerCase() !== input.email.trim().toLowerCase()) {
    return { ok: false, step: "input", error: "Type your account email exactly to confirm." };
  }
  if (!input.password) return { ok: false, step: "input", error: "Enter your current password." };
  if (!(await deps.verifyPassword())) return { ok: false, step: "password", error: "That password isn't right." };

  try {
    await deps.cancelSubscriptions();
  } catch (e) {
    console.error("[account/delete] stripe", e instanceof Error ? e.message : e);
    return {
      ok: false,
      step: "stripe",
      error:
        "We couldn't cancel your subscription with Stripe, so nothing was deleted. Try again in a minute, or cancel it from Billing first.",
    };
  }

  try {
    await deps.revokeGoogle();
  } catch {
    /* The token is deleted with the account either way. */
  }

  const failure = await deps.deleteUser();
  if (failure) {
    console.error("[account/delete] user", failure);
    return {
      ok: false,
      step: "delete",
      error: "Your subscription is cancelled but the account couldn't be deleted. Try again, and write to support if it keeps failing.",
    };
  }
  return { ok: true };
}

interface StripeLike {
  subscriptions: {
    list(p: { customer: string; status: "all"; limit: number }): Promise<{ data: { id: string; status: string }[] }>;
    cancel(id: string): Promise<unknown>;
  };
}

/** Cancels every subscription of the customer that isn't already over. Throws on the first Stripe error. */
export async function cancelLiveSubscriptions(stripe: StripeLike, customerId: string): Promise<number> {
  const { data } = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 100 });
  const live = data.filter((s) => s.status !== "canceled" && s.status !== "incomplete_expired");
  for (const s of live) await stripe.subscriptions.cancel(s.id);
  return live.length;
}

// ── Export ───────────────────────────────────────────────────────────

/** Keys never exported, at any depth: OAuth and share tokens, embeddings, secrets. */
const SECRET_KEY = /token|secret|password|embedding|api_key/i;

export function stripSecrets<T>(value: T): T {
  if (Array.isArray(value)) return value.map(stripSecrets) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) if (!SECRET_KEY.test(k)) out[k] = stripSecrets(v);
    return out as T;
  }
  return value;
}

export interface ExportInput {
  exportedAt: string;
  account: { id: string; email: string | null };
  /** Table name -> rows read under the user's own session. */
  tables: Record<string, unknown[]>;
  googleConnectedAt: string | null;
  /** Table name -> why it is missing (table not created yet). */
  unavailable?: string[];
}

export function buildExport(input: ExportInput) {
  return stripSecrets({
    exported_at: input.exportedAt,
    account: input.account,
    ...input.tables,
    search_console: input.googleConnectedAt ? { connected: true, connected_at: input.googleConnectedAt } : { connected: false },
    ...(input.unavailable?.length ? { not_included: input.unavailable } : {}),
  });
}
