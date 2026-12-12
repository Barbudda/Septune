import type { SupabaseClient } from "@supabase/supabase-js";
import { config } from "@/lib/config";
import { sendTransactionalEmail } from "@/lib/email/send";
import { PRICING_TIERS } from "@/lib/pricing";

/** Resend takes two requests a second by default; a batch fits in one server action. */
const BATCH = 40;
const GAP_MS = 600;

/**
 * Tells the people who reserved a plan that it's open, once each. The row is
 * marked first and unmarked if the email fails, so a double click can't
 * write to someone twice. Same message as scripts/notify-preorders.ts.
 */
export async function notifyPreorders(db: SupabaseClient): Promise<{ sent: number; failed: number; remaining: number }> {
  const { data, error } = await db
    .from("preorders")
    .select("id, email, plan")
    .is("notified_at", null)
    .order("created_at", { ascending: true })
    .limit(BATCH);
  if (error) throw new Error(error.message);

  let sent = 0;
  let failed = 0;
  for (const p of data ?? []) {
    const tier = PRICING_TIERS.find((t) => t.id === p.plan);
    if (!tier) continue;
    const { data: claimed } = await db
      .from("preorders")
      .update({ notified_at: new Date().toISOString() })
      .eq("id", p.id)
      .is("notified_at", null)
      .select("id");
    if (!claimed?.length) continue;
    const link = `${config.appUrl}/billing?plan=${p.plan}`;
    const ok = await sendTransactionalEmail({
      to: p.email,
      subject: `Septune ${tier.name} is open`,
      text: `You reserved Septune ${tier.name}: it's open. Start here: ${link}\n\n€${tier.priceMonthly}/month, cancel anytime. This is the one email we promised; we won't write about it again.`,
      html: `<p>You reserved <strong>Septune ${tier.name}</strong>: it's open.</p><p><a href="${link}">Start with ${tier.name}</a> · €${tier.priceMonthly}/month, cancel anytime.</p><p style="color:#888">This is the one email we promised; we won't write about it again.</p>`,
    });
    if (ok) sent++;
    else {
      failed++;
      await db.from("preorders").update({ notified_at: null }).eq("id", p.id);
    }
    await new Promise((r) => setTimeout(r, GAP_MS));
  }
  const { count } = await db.from("preorders").select("id", { count: "exact", head: true }).is("notified_at", null);
  return { sent, failed, remaining: count ?? 0 };
}
