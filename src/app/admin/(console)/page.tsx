import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ChevronRight } from "lucide-react";
import { requireAdmin } from "@/lib/admin/guard";
import { getOverview, getSystem, type Overview } from "@/lib/admin/data";
import { PageTitle, ReadError, Section } from "@/components/admin/ui";
import { SignupsChart } from "@/components/admin/signups-chart";
import { fmtEuro, fmtNumber } from "@/components/admin/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vue d'ensemble", robots: { index: false, follow: false } };

interface Todo {
  href: string;
  title: string;
  hint: string;
  urgent?: boolean;
}

const s = (n: number, one: string, many: string) => `${fmtNumber(n)} ${n > 1 ? many : one}`;

function todos(o: Overview, cronLate: boolean | null): Todo[] {
  const list: Todo[] = [];
  if (o.past_due > 0)
    list.push({ href: "/admin/users?filter=past_due", urgent: true, title: s(o.past_due, "paiement en échec", "paiements en échec"), hint: "Le compte garde son offre le temps que Stripe relance. Ouvre la liste pour les voir." });
  if (cronLate)
    list.push({ href: "/admin/system", urgent: true, title: "Le cron n'a pas tourné depuis plus de 26 heures", hint: "Sans lui, aucune surveillance ne se déclenche. Regarde le dernier passage." });
  if (o.monitors_late > 0)
    list.push({ href: "/admin/system", title: s(o.monitors_late, "surveillance en retard", "surveillances en retard"), hint: "Le dernier contrôle dépasse la fréquence choisie par le client." });
  if (o.openTickets > 0)
    list.push({ href: "/admin/support?status=open", title: s(o.openTickets, "demande ouverte", "demandes ouvertes"), hint: "Un client attend une réponse." });
  if (o.checks_failed_24h > 0)
    list.push({ href: "/admin/system", title: `${s(o.checks_failed_24h, "contrôle en erreur", "contrôles en erreur")} sur 24 h`, hint: `Sur ${fmtNumber(o.checks_24h)} contrôles. Le détail est dans Système.` });
  if (o.billingOpen && o.preorders_waiting > 0)
    list.push({ href: "/admin/revenue", title: `${s(o.preorders_waiting, "réservation", "réservations")} à prévenir`, hint: "Les paiements sont ouverts et ces personnes n'ont pas reçu le lien." });
  return list;
}

function Figure({ label, value, note }: { label: string; value: React.ReactNode; note: string }) {
  return (
    <div className="grid gap-x-6 gap-y-0.5 border-b border-border-soft py-3 sm:grid-cols-[13rem_7rem_1fr] sm:items-baseline">
      <dt className="text-sm text-fg-muted">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums tracking-tight text-fg">{value}</dd>
      <dd className="text-sm text-fg-subtle">{note}</dd>
    </div>
  );
}

export default async function OverviewPage() {
  const op = await requireAdmin();
  const [overview, system] = await Promise.all([getOverview(op), getSystem(op)]);
  if (!overview.ok) {
    return (
      <>
        <PageTitle title="Vue d'ensemble" />
        <ReadError what="Les chiffres de la console" error={overview.error} />
      </>
    );
  }
  const o = overview.value;
  const list = todos(o, system.ok ? system.value.cronLate : null);
  return (
    <>
      <PageTitle title="Vue d'ensemble" lead="Ce qui demande une action d'abord, les chiffres ensuite." />

      <Section title="À traiter" id="todo">
        {!system.ok && (
          <div className="mb-3">
            <ReadError what="L'état du cron et des contrôles" error={system.error} />
          </div>
        )}
        {list.length > 0 ? (
          <ul className="divide-y divide-border-soft overflow-hidden rounded-lg border border-border">
            {list.map((t) => (
              <li key={t.title}>
                <Link
                  href={t.href}
                  className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-molten"
                >
                  <span aria-hidden className={`size-2 shrink-0 rounded-full ${t.urgent ? "bg-danger" : "bg-amber"}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-fg">{t.title}</span>
                    <span className="block text-sm text-fg-muted">{t.hint}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-fg-subtle transition-colors group-hover:text-fg" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          system.ok && (
            <p className="flex items-center gap-2 rounded-lg border border-border px-4 py-3 text-sm text-fg-muted">
              <CheckCircle2 className="size-4 text-signal" aria-hidden />
              Rien en attente : pas de paiement en échec, le cron est à jour, aucune demande ouverte, aucun contrôle en erreur.
            </p>
          )
        )}
      </Section>

      <Section title="Argent" id="argent">
        <dl>
          <Figure
            label="Revenu mensuel estimé"
            value={`~${fmtEuro(o.mrrEstimate)}`}
            note={
              o.billingOpen
                ? "Estimation : prix catalogue × comptes payants, sans remises ni taxes. Stripe a le chiffre réel."
                : "Estimation au prix catalogue. Les paiements sont fermés : ce chiffre reste à zéro tant que personne ne paie."
            }
          />
          <Figure label="Pro payants" value={fmtNumber(o.paying_pro)} note={`${s(o.cancelling, "abonnement s'arrête", "abonnements s'arrêtent")} à la fin de la période.`} />
          <Figure label="Studio payants" value={fmtNumber(o.paying_studio)} note={`${s(o.granted, "compte a", "comptes ont")} une offre accordée, hors de ce calcul.`} />
        </dl>
      </Section>

      <Section title="Comptes et usage" id="usage">
        <dl>
          <Figure label="Comptes" value={fmtNumber(o.users)} note={`${fmtNumber(o.active_30d)} connectés depuis 30 jours${o.suspended > 0 ? `, ${fmtNumber(o.suspended)} suspendus` : ""}.`} />
          <Figure label="Nouveaux sur 7 jours" value={`+${fmtNumber(o.users_7d)}`} note={`${fmtNumber(o.users_30d)} sur 30 jours.`} />
          <Figure label="Sites surveillés" value={fmtNumber(o.monitors)} note={`Sur ${fmtNumber(o.sites)} sites connectés. ${o.monitors_late > 0 ? `${fmtNumber(o.monitors_late)} en retard.` : "Aucun en retard."}`} />
          <Figure label="Audits sur 7 jours" value={fmtNumber(o.audits_7d)} note={`${fmtNumber(o.alerts_7d)} alertes envoyées sur la même période.`} />
        </dl>
      </Section>

      <Section title="Inscriptions sur 30 jours" id="inscriptions" lead="Un trait par jour. Le tableau complet est lisible au lecteur d'écran.">
        <div className="rounded-lg border border-border bg-surface/40 p-4">
          <SignupsChart data={o.signups_by_day} />
        </div>
      </Section>
    </>
  );
}
