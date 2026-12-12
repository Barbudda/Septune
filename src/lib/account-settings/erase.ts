import type { SupabaseClient } from "@supabase/supabase-js";
import { getStripe } from "@/lib/billing/stripe";
import { revokeToken } from "@/lib/gsc/api";
import { cancelLiveSubscriptions, type DeleteDeps } from "./core";

/**
 * The three steps that erase an account, shared by the customer's own
 * deletion and the operator's. `db` is the service-role client.
 */
export function eraseSteps(
  db: SupabaseClient,
  user: { id: string; email: string },
): Pick<DeleteDeps, "cancelSubscriptions" | "revokeGoogle" | "deleteUser"> {
  return {
    cancelSubscriptions: async () => {
      const { data, error } = await db.from("profiles").select("stripe_customer_id").eq("id", user.id).maybeSingle();
      if (error) throw new Error(error.message);
      const customerId = data?.stripe_customer_id as string | null | undefined;
      if (!customerId) return;
      const stripe = getStripe();
      if (!stripe) throw new Error("Stripe is not configured but the account has a customer");
      await cancelLiveSubscriptions(stripe, customerId);
    },
    revokeGoogle: async () => {
      const { data } = await db.from("gsc_connections").select("refresh_token").eq("user_id", user.id).maybeSingle();
      if (data?.refresh_token) await revokeToken(data.refresh_token as string);
    },
    deleteUser: async () => {
      const { error } = await db.auth.admin.deleteUser(user.id);
      if (error) return error.message;
      // Pre-orders are keyed by email, not by user: erase them too.
      await db.from("preorders").delete().eq("email", user.email.toLowerCase());
      return null;
    },
  };
}
