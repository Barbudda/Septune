import type { AdminEvent } from "@/lib/admin/data";
import { fmtDate, planLabel } from "./format";

/** Les actions du journal en français lisible. Une action inconnue s'affiche telle quelle plutôt que d'être cachée. */
export function describeEvent(e: Pick<AdminEvent, "action" | "detail">): string {
  const d = e.detail ?? {};
  const str = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : null);
  switch (e.action) {
    case "login.attempt":
      return "Tentative de connexion à la console";
    case "login.ok":
      return "Console ouverte";
    case "logout":
      return "Console fermée";
    case "plan.grant": {
      const plan = str("plan");
      if (plan === "none") return "Offre accordée retirée";
      const until = str("until");
      return `Offre ${planLabel(plan)} accordée ${until ? `jusqu'au ${fmtDate(until)}` : "sans fin"}`;
    }
    case "note.save":
      return "Note privée enregistrée";
    case "user.suspend":
      return "Compte suspendu";
    case "user.restore":
      return "Compte rétabli";
    case "user.password_reset":
      return "E-mail de réinitialisation du mot de passe envoyé";
    case "billing.resync":
      return "Facturation resynchronisée avec Stripe";
    case "user.erase":
      return "Compte supprimé définitivement";
    case "support.reply":
      return "Réponse envoyée à une demande de support";
    case "support.closed":
      return "Demande de support fermée";
    case "support.open":
      return "Demande de support rouverte";
    case "preorders.notify":
      return "E-mail envoyé aux réservations en attente";
    default:
      return e.action;
  }
}
