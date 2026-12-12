"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getStripe } from "@/lib/billing/stripe";
import { syncCustomer } from "@/lib/billing/webhook";
import { eraseSteps } from "@/lib/account-settings/erase";
import { config } from "@/lib/config";
import { escapeHtml, sendTransactionalEmail } from "@/lib/email/send";
import { isOperator } from "@/lib/integrations";
import { BILLING_OPEN } from "@/lib/pricing";
import { notifyPreorders } from "@/lib/preorder/notify";
import { replyToTicket, setTicketStatus } from "@/lib/support/tickets";
import { getSupportTicket, isUuid } from "./data";
import { logAdminEvent, requireAdmin, type Operator } from "./guard";

/**
 * What the operator can change. Every action goes through requireAdmin()
 * itself (a server action is a public endpoint) and is written to the log
 * before it runs: if the log refuses, nothing happens.
 */

export interface AdminResult {
  ok: boolean;
  message: string;
}

const no = (message: string): AdminResult => ({ ok: false, message });
const yes = (message: string): AdminResult => ({ ok: true, message });
const LOG_DOWN = no("Le journal n'a pas pu être écrit, donc rien n'a été fait.");

interface Target {
  id: string;
  email: string;
}

async function targetUser(op: Operator, id: string): Promise<Target | null> {
  if (!isUuid(id)) return null;
  const { data } = await op.db.auth.admin.getUserById(id);
  return data?.user ? { id, email: data.user.email ?? "" } : null;
}

const UNKNOWN = no("Compte introuvable.");

function refresh(id: string) {
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/users/${id}`);
}

async function saveOverride(op: Operator, userId: string, fields: Record<string, unknown>): Promise<boolean> {
  const { error } = await op.db
    .from("account_overrides")
    .upsert({ user_id: userId, ...fields, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) console.error("[admin] override:", error.code, error.message);
  return !error;
}

/** Gives a plan for free, for a number of months or with no end date. "none" takes it back. Never touches Stripe. */
export async function grantPlan(userId: string, plan: "pro" | "studio" | "none", months: number | null): Promise<AdminResult> {
  const op = await requireAdmin();
  const user = await targetUser(op, userId);
  if (!user) return UNKNOWN;
  if (!["pro", "studio", "none"].includes(plan)) return no("Offre inconnue.");
  if (months !== null && !(Number.isInteger(months) && months >= 1 && months <= 60)) return no("La durée va de 1 à 60 mois.");
  let until: string | null = null;
  if (plan !== "none" && months !== null) {
    const d = new Date();
    d.setUTCMonth(d.getUTCMonth() + months);
    until = d.toISOString();
  }
  if (!(await logAdminEvent(op, "plan.grant", user.id, { plan, until }))) return LOG_DOWN;
  if (!(await saveOverride(op, user.id, { comp_plan: plan === "none" ? null : plan, comp_until: until }))) {
    return no("L'offre n'a pas été enregistrée.");
  }
  refresh(user.id);
  return yes(plan === "none" ? "Offre accordée retirée." : "Offre accordée.");
}

export async function saveNote(userId: string, note: string): Promise<AdminResult> {
  const op = await requireAdmin();
  const user = await targetUser(op, userId);
  if (!user) return UNKNOWN;
  const text = String(note).trim();
  if (text.length > 2000) return no("La note est limitée à 2 000 caractères.");
  if (!(await logAdminEvent(op, "note.save", user.id))) return LOG_DOWN;
  if (!(await saveOverride(op, user.id, { note: text || null }))) return no("La note n'a pas été enregistrée.");
  refresh(user.id);
  return yes("Note enregistrée.");
}

/**
 * Closes an account without erasing it: sign-in is refused (Supabase ban) and
 * its sites stop being checked. Reversible; the subscription isn't touched.
 */
export async function setSuspended(userId: string, suspended: boolean): Promise<AdminResult> {
  const op = await requireAdmin();
  const user = await targetUser(op, userId);
  if (!user) return UNKNOWN;
  if (isOperator(user.email)) return no("Un compte opérateur ne se suspend pas depuis la console.");
  if (!(await logAdminEvent(op, suspended ? "user.suspend" : "user.restore", user.id))) return LOG_DOWN;
  const { error } = await op.db.auth.admin.updateUserById(user.id, { ban_duration: suspended ? "876000h" : "none" });
  if (error) return no("Supabase a refusé le changement.");
  if (!(await saveOverride(op, user.id, { suspended_at: suspended ? new Date().toISOString() : null }))) {
    return no("La connexion est à jour, mais pas la surveillance. Recommence.");
  }
  refresh(user.id);
  return yes(suspended ? "Compte suspendu." : "Compte rétabli.");
}

export async function sendPasswordReset(userId: string): Promise<AdminResult> {
  const op = await requireAdmin();
  const user = await targetUser(op, userId);
  if (!user?.email) return UNKNOWN;
  if (!(await logAdminEvent(op, "user.password_reset", user.id))) return LOG_DOWN;
  const { error } = await op.db.auth.resetPasswordForEmail(user.email, { redirectTo: `${config.appUrl}/reset-password` });
  return error ? no("Supabase n'a pas envoyé l'e-mail. Réessaie dans une minute.") : yes("E-mail de réinitialisation envoyé.");
}

/** Reads the customer's subscriptions again from Stripe, for when a webhook was missed. */
export async function resyncBilling(userId: string): Promise<AdminResult> {
  const op = await requireAdmin();
  const user = await targetUser(op, userId);
  if (!user) return UNKNOWN;
  const stripe = getStripe();
  if (!stripe) return no("Stripe n'est pas branché.");
  const { data } = await op.db.from("profiles").select("stripe_customer_id").eq("id", user.id).maybeSingle();
  if (!data?.stripe_customer_id) return no("Ce compte n'a pas de client Stripe.");
  if (!(await logAdminEvent(op, "billing.resync", user.id))) return LOG_DOWN;
  try {
    const { plan } = await syncCustomer(stripe, op.db, data.stripe_customer_id as string, user.id);
    refresh(user.id);
    return yes(`Synchronisé avec Stripe : offre ${plan}.`);
  } catch (e) {
    console.error("[admin] resync:", e instanceof Error ? e.message : e);
    return no("Stripe n'a pas répondu. Rien n'a changé.");
  }
}

/** Erases an account for good (a GDPR request). Subscriptions are cancelled first; if Stripe refuses, nothing is deleted. */
export async function eraseUser(userId: string, typedEmail: string): Promise<AdminResult> {
  const op = await requireAdmin();
  const user = await targetUser(op, userId);
  if (!user) return UNKNOWN;
  if (isOperator(user.email)) return no("Un compte opérateur ne se supprime pas depuis la console.");
  if (String(typedEmail).trim().toLowerCase() !== user.email.toLowerCase()) return no("Recopie l'adresse exacte du compte pour confirmer.");
  // No address in this entry: the log can't be edited, and the person asked to be erased.
  if (!(await logAdminEvent(op, "user.erase", user.id))) return LOG_DOWN;
  const steps = eraseSteps(op.db, user);
  try {
    await steps.cancelSubscriptions();
  } catch (e) {
    console.error("[admin] erase/stripe:", e instanceof Error ? e.message : e);
    return no("L'abonnement n'a pas pu être annulé chez Stripe, donc rien n'a été supprimé.");
  }
  await steps.revokeGoogle().catch(() => {});
  const failure = await steps.deleteUser();
  if (failure) {
    console.error("[admin] erase/user:", failure);
    return no("L'abonnement est annulé, mais le compte n'a pas pu être supprimé. Recommence.");
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/users?erased=1");
}

// ── Support ────────────────────────────────────────────────────────────
export async function replyAsStaff(ticketId: string, body: string): Promise<AdminResult> {
  const op = await requireAdmin();
  const ticket = await getSupportTicket(op, ticketId);
  if (!ticket) return no("Demande introuvable.");
  if (!(await logAdminEvent(op, "support.reply", ticket.userId, { ticket: ticket.id }))) return LOG_DOWN;
  const res = await replyToTicket(op.db, ticket.id, "staff", body);
  if (!res.ok) return no("La réponse n'a pas été envoyée. Elle doit faire entre 1 et 5 000 caractères.");
  const link = `${config.appUrl}/support`;
  const text = String(body).trim();
  const mailed = await sendTransactionalEmail({
    to: ticket.email,
    subject: `Re: ${ticket.subject}`,
    text: `${text}\n\nReply from your account: ${link}`,
    html: `<p style="white-space:pre-wrap">${escapeHtml(text)}</p><p><a href="${link}">Reply from your account</a></p>`,
  });
  revalidatePath("/admin", "layout");
  return yes(mailed ? "Réponse envoyée, avec un e-mail au client." : "Réponse enregistrée. E-mail non envoyé : le client la verra sur sa page Support.");
}

export async function setTicket(ticketId: string, status: "open" | "closed"): Promise<AdminResult> {
  const op = await requireAdmin();
  const ticket = await getSupportTicket(op, ticketId);
  if (!ticket || !["open", "closed"].includes(status)) return no("Demande introuvable.");
  if (!(await logAdminEvent(op, `support.${status}`, ticket.userId, { ticket: ticket.id }))) return LOG_DOWN;
  const res = await setTicketStatus(op.db, ticket.id, status);
  revalidatePath("/admin", "layout");
  return res.ok ? yes(status === "closed" ? "Demande fermée." : "Demande rouverte.") : no("Le statut n'a pas changé.");
}

// ── Pre-orders ─────────────────────────────────────────────────────────
export async function emailPreorders(): Promise<AdminResult> {
  const op = await requireAdmin();
  if (!BILLING_OPEN) return no("Les paiements sont fermés : le lien de l'e-mail ne mènerait nulle part.");
  if (!process.env.RESEND_API_KEY) return no("Resend n'est pas branché.");
  if (!(await logAdminEvent(op, "preorders.notify"))) return LOG_DOWN;
  try {
    const r = await notifyPreorders(op.db);
    revalidatePath("/admin", "layout");
    return yes(`${r.sent} envoyé(s), ${r.failed} échec(s), ${r.remaining} en attente.`);
  } catch {
    return no("La liste des réservations n'a pas pu être lue.");
  }
}
