import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { requireAdmin } from "@/lib/admin/guard";
import { getSystem } from "@/lib/admin/data";
import { isBlocking } from "@/lib/integrations";
import { Empty, PageTitle, Pill, ReadError, Section, TableWrap, linkCls, td, th } from "@/components/admin/ui";
import { fmtAgo, fmtDateTime, fmtNumber } from "@/components/admin/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Système", robots: { index: false, follow: false } };

export default async function SystemPage() {
  const op = await requireAdmin();
  const res = await getSystem(op);
  if (!res.ok) {
    return (
      <>
        <PageTitle title="Système" />
        <ReadError what="L'état du système" error={res.error} />
      </>
    );
  }
  const { checks, runs, cronLate, failures } = res.value;
  const blocking = checks.filter(isBlocking).length;
  return (
    <>
      <PageTitle title="Système" lead="Les branchements, le cron et les contrôles qui échouent." />

      <Section
        title="Branchements"
        id="branchements"
        lead={blocking > 0 ? `${blocking} branchement${blocking > 1 ? "s" : ""} bloquant${blocking > 1 ? "s" : ""} pour l'étape actuelle.` : "Rien ne bloque l'étape actuelle."}
      >
        <TableWrap label="Checklist des branchements">
          <thead>
            <tr>
              <th className={th} scope="col">Branchement</th>
              <th className={th} scope="col">État</th>
              <th className={th} scope="col">Quoi faire</th>
            </tr>
          </thead>
          <tbody>
            {checks.map((c) => (
              <tr key={c.id}>
                <td className={`${td} whitespace-nowrap font-medium`}>{c.label}</td>
                <td className={td}>
                  {c.ok ? (
                    <Pill tone="ok">En place</Pill>
                  ) : isBlocking(c) ? (
                    <Pill tone="bad">Manquant, bloquant</Pill>
                  ) : c.stage === "payments" ? (
                    <Pill tone="warn">Manquant, pour les paiements</Pill>
                  ) : (
                    <Pill tone="warn">Manquant, facultatif</Pill>
                  )}
                </td>
                <td className={`${td} min-w-72 max-w-xl text-fg-muted`}>{c.detail}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Section>

      <Section title="Passages du cron" id="cron" lead="Il tourne une fois par jour. Au-delà de 26 heures, quelque chose l'a arrêté.">
        {cronLate && (
          <p role="alert" className="mb-3 flex items-start gap-2 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-fg">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
            {runs[0] ? `Le dernier passage date de ${fmtAgo(runs[0].started_at)}. Les surveillances ne se déclenchent plus.` : "Aucun passage enregistré. Les surveillances ne se déclenchent pas."}
          </p>
        )}
        {runs.length === 0 ? (
          <Empty>Le cron n&apos;a encore jamais tourné sur cette base.</Empty>
        ) : (
          <TableWrap label="Passages du cron">
            <thead>
              <tr>
                <th className={th} scope="col">Tâche</th>
                <th className={th} scope="col">Début</th>
                <th className={th} scope="col">Résultat</th>
                <th className={th} scope="col">Détail</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id}>
                  <td className={td}>{r.job}</td>
                  <td className={`${td} whitespace-nowrap`}>{fmtDateTime(r.started_at)}</td>
                  <td className={td}>
                    {r.ok === null ? <Pill tone="warn">{r.finished_at ? "Inconnu" : "En cours ou interrompu"}</Pill> : r.ok ? <Pill tone="ok">Réussi</Pill> : <Pill tone="bad">Échec</Pill>}
                  </td>
                  <td className={`${td} text-fg-muted`}>
                    {r.detail?.error
                      ? r.detail.error
                      : [
                          r.detail?.checked !== undefined && `${fmtNumber(r.detail.checked)} contrôlés`,
                          r.detail?.failed ? `${fmtNumber(r.detail.failed)} en échec` : null,
                          r.detail?.alerted ? `${fmtNumber(r.detail.alerted)} alertes` : null,
                          r.detail?.remaining ? `${fmtNumber(r.detail.remaining)} restants` : null,
                        ]
                          .filter(Boolean)
                          .join(", ") || "Rien à signaler"}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>

      <Section title="Derniers contrôles en erreur" id="erreurs" lead="Le site du client n'a pas répondu comme prévu, ou le contrôle a planté.">
        {failures.length === 0 ? (
          <Empty>Aucun contrôle en erreur récent.</Empty>
        ) : (
          <TableWrap label="Contrôles en erreur">
            <thead>
              <tr>
                <th className={th} scope="col">Site</th>
                <th className={th} scope="col">Quand</th>
                <th className={th} scope="col">Erreur</th>
                <th className={th} scope="col">Compte</th>
              </tr>
            </thead>
            <tbody>
              {failures.map((f) => (
                <tr key={f.id}>
                  <td className={td}>{f.site}</td>
                  <td className={`${td} whitespace-nowrap`}>{fmtDateTime(f.created_at)}</td>
                  <td className={`${td} max-w-md break-words text-fg-muted`}>{f.error ?? "Sans message"}</td>
                  <td className={td}>
                    <Link href={`/admin/users/${f.user_id}`} className={linkCls}>
                      Ouvrir la fiche
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>
    </>
  );
}
