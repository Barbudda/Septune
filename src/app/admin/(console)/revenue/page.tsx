import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/guard";
import { getRevenue } from "@/lib/admin/data";
import { emailPreorders } from "@/lib/admin/actions";
import { Empty, PageTitle, Pill, ReadError, Section, TableWrap, td, th } from "@/components/admin/ui";
import { RunButton } from "@/components/admin/run-button";
import { fmtDateTime, fmtNumber, planLabel } from "@/components/admin/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Revenus", robots: { index: false, follow: false } };

export default async function RevenuePage() {
  const op = await requireAdmin();
  const res = await getRevenue(op);
  if (!res.ok) {
    return (
      <>
        <PageTitle title="Revenus" />
        <ReadError what="Les réservations et les événements Stripe" error={res.error} />
      </>
    );
  }
  const { preorders, preordersTotal, events, billingOpen } = res.value;
  const waiting = preorders.filter((p) => !p.notified_at).length;
  return (
    <>
      <PageTitle title="Revenus" lead="Réservations avant l'ouverture des paiements, et ce que Stripe a envoyé." />

      <Section
        title="Réservations"
        id="reservations"
        lead={`${fmtNumber(preordersTotal)} au total${preordersTotal > preorders.length ? `, les ${preorders.length} plus récentes ci-dessous` : ""}. ${fmtNumber(waiting)} pas encore prévenue${waiting > 1 ? "s" : ""}.`}
      >
        <div className="mb-4 max-w-xl">
          <RunButton
            action={emailPreorders}
            label={`Prévenir les réservations en attente`}
            pendingLabel="Envoi en cours..."
            confirm={`Un e-mail part à chaque réservation en attente (${fmtNumber(waiting)} visibles ici). Impossible à rappeler.`}
            disabled={!billingOpen || waiting === 0}
            disabledReason={
              !billingOpen ? "Les paiements sont fermés : le lien de l'e-mail ne mènerait nulle part." : waiting === 0 ? "Tout le monde a déjà été prévenu." : undefined
            }
          />
        </div>
        {preorders.length === 0 ? (
          <Empty>Aucune réservation pour l&apos;instant.</Empty>
        ) : (
          <TableWrap label="Réservations">
            <thead>
              <tr>
                <th className={th} scope="col">Adresse</th>
                <th className={th} scope="col">Offre</th>
                <th className={th} scope="col">Source</th>
                <th className={th} scope="col">Réservée le</th>
                <th className={th} scope="col">Prévenue</th>
              </tr>
            </thead>
            <tbody>
              {preorders.map((p) => (
                <tr key={p.id}>
                  <td className={td}>{p.email}</td>
                  <td className={td}>{planLabel(p.plan)}</td>
                  <td className={td}>{p.source ?? <span className="text-fg-subtle">Inconnue</span>}</td>
                  <td className={`${td} whitespace-nowrap`}>{fmtDateTime(p.created_at)}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    {p.notified_at ? fmtDateTime(p.notified_at) : <Pill tone="warn">En attente</Pill>}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>

      <Section title="Derniers événements Stripe" id="stripe" lead="Les 50 derniers reçus par le webhook.">
        {events.length === 0 ? (
          <Empty>{billingOpen ? "Stripe n'a encore rien envoyé." : "Aucun événement : les paiements sont fermés."}</Empty>
        ) : (
          <TableWrap label="Événements Stripe">
            <thead>
              <tr>
                <th className={th} scope="col">Type</th>
                <th className={th} scope="col">Reçu le</th>
                <th className={th} scope="col">Identifiant</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td className={td}>{e.type}</td>
                  <td className={`${td} whitespace-nowrap`}>{fmtDateTime(e.created_at)}</td>
                  <td className={`${td} font-mono text-xs text-fg-muted`}>{e.id}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>
    </>
  );
}
