import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/admin/guard";
import { getUserDetail } from "@/lib/admin/data";
import { resyncBilling, sendPasswordReset, setSuspended } from "@/lib/admin/actions";
import { Empty, PageTitle, Pill, ReadError, Section, TableWrap, linkCls, td, th } from "@/components/admin/ui";
import { RunButton } from "@/components/admin/run-button";
import { EraseZone, GrantForm, NoteForm } from "@/components/admin/account-forms";
import { describeEvent } from "@/components/admin/log-labels";
import { fmtAgo, fmtDate, fmtDateTime, planLabel } from "@/components/admin/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Fiche compte", robots: { index: false, follow: false } };

const STATUS_FR: Record<string, string> = {
  active: "Actif",
  trialing: "Essai",
  past_due: "Paiement en échec",
  canceled: "Annulé",
  unpaid: "Impayé",
  incomplete: "Incomplet",
  incomplete_expired: "Expiré",
  paused: "En pause",
};
const LEVEL_FR: Record<string, string> = { none: "Rien à signaler", info: "Information", warning: "Avertissement", critical: "Critique" };
const TICKET_FR = { open: "Ouverte", answered: "Répondue", closed: "Fermée" } as const;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 border-b border-border-soft py-2 sm:grid-cols-[12rem_1fr]">
      <dt className="text-sm text-fg-muted">{label}</dt>
      <dd className="min-w-0 break-words text-sm text-fg">{children}</dd>
    </div>
  );
}

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const op = await requireAdmin();
  const { id } = await params;
  const u = await getUserDetail(op, id);
  if (!u) notFound();
  const b = u.billing;
  const granted = Boolean(u.grant.plan);

  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/admin/users" className={linkCls}>
          Comptes
        </Link>
      </p>
      <PageTitle
        title={u.email || u.id}
        lead={u.name ? `${u.name}${u.workspace ? `, espace « ${u.workspace} »` : ""}` : (u.workspace ?? undefined)}
        actions={
          <>
            <Pill tone="accent">{planLabel(u.effective)}</Pill>
            {u.suspendedAt && <Pill tone="bad">Suspendu</Pill>}
            {u.isOperator && <Pill>Opérateur</Pill>}
          </>
        }
      />

      {u.incomplete && <ReadError what="Une partie de la fiche" error="Les zones vides ci-dessous ne veulent pas dire zéro. Recharge la page ; si ça dure, une migration manque peut-être (0010 à 0012)." />}

      <Section title="Identité" id="identite">
        <dl>
          <Row label="Adresse">
            {u.email} {u.confirmed ? <Pill tone="ok">Confirmée</Pill> : <Pill tone="warn">Non confirmée</Pill>}
          </Row>
          <Row label="Inscrit le">{fmtDateTime(u.createdAt)}</Row>
          <Row label="Dernière connexion">{u.lastSignInAt ? `${fmtDateTime(u.lastSignInAt)} (${fmtAgo(u.lastSignInAt)})` : "Jamais"}</Row>
          <Row label="Identifiant">
            <code className="text-xs text-fg-muted">{u.id}</code>
          </Row>
        </dl>
      </Section>

      <Section title="Facturation" id="facturation" lead="Ce que dit Stripe, séparé de ce que le compte reçoit vraiment.">
        <dl>
          <Row label="Offre chez Stripe">{planLabel(b.plan)}</Row>
          <Row label="Statut">{b.status ? (STATUS_FR[b.status] ?? b.status) : "Pas d'abonnement"}</Row>
          <Row label="Période en cours jusqu'au">{b.periodEnd ? fmtDate(b.periodEnd) : "Sans objet"}</Row>
          {b.cancelAt && <Row label="Fin programmée le">{fmtDate(b.cancelAt)}</Row>}
          <Row label="Client Stripe">
            {b.url ? (
              <a href={b.url} target="_blank" rel="noopener noreferrer" className={`${linkCls} inline-flex items-center gap-1`}>
                Ouvrir dans Stripe <ExternalLink className="size-3.5" aria-hidden />
                <span className="sr-only">(nouvel onglet)</span>
              </a>
            ) : (
              "Aucun client Stripe"
            )}
          </Row>
          <Row label="Offre accordée">
            {granted ? `${planLabel(u.grant.plan)} ${u.grant.until ? `jusqu'au ${fmtDate(u.grant.until)}` : "sans fin"}` : "Aucune"}
          </Row>
        </dl>
        <div className="mt-4 max-w-xl rounded-lg border border-border p-4">
          <GrantForm userId={u.id} current={granted} />
          <p className="mt-3 text-xs text-fg-subtle">L&apos;offre accordée ne touche jamais à Stripe : elle s&apos;ajoute à ce que le client paie.</p>
        </div>
        <div className="mt-4">
          <RunButton
            action={resyncBilling.bind(null, u.id)}
            label="Resynchroniser avec Stripe"
            pendingLabel="Synchronisation..."
            disabled={!b.customerId}
            disabledReason="Ce compte n'a pas de client Stripe."
          />
        </div>
      </Section>

      <Section title="Sites et surveillance" id="sites">
        {u.sites.length === 0 ? (
          <Empty>Aucun site connecté.</Empty>
        ) : (
          <TableWrap label="Sites du compte">
            <thead>
              <tr>
                <th className={th} scope="col">Site</th>
                <th className={th} scope="col">Score</th>
                <th className={th} scope="col">Dernier audit</th>
                <th className={th} scope="col">Surveillance</th>
              </tr>
            </thead>
            <tbody>
              {u.sites.map((s) => (
                <tr key={s.id}>
                  <td className={td}>
                    {s.full_name}
                    <span className="block text-xs text-fg-subtle">{s.production_url}</span>
                  </td>
                  <td className={`${td} tabular-nums`}>{s.score}</td>
                  <td className={`${td} whitespace-nowrap`}>{fmtAgo(s.last_audit_at)}</td>
                  <td className={td}>
                    {s.monitor?.enabled ? (
                      <>
                        {s.monitor.frequency === "daily" ? "Chaque jour" : "Chaque semaine"}, dernier contrôle {fmtAgo(s.monitor.last_check_at)}
                        {s.monitor.last_level && <span className="block text-xs text-fg-subtle">{LEVEL_FR[s.monitor.last_level] ?? s.monitor.last_level}</span>}
                      </>
                    ) : (
                      <span className="text-fg-subtle">Désactivée</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>

      <Section title="Demandes de support" id="demandes">
        {u.tickets.length === 0 ? (
          <Empty>Ce compte n&apos;a écrit à personne.</Empty>
        ) : (
          <ul className="divide-y divide-border-soft rounded-lg border border-border">
            {u.tickets.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <Link href={`/admin/support/${t.id}`} className={linkCls}>
                  {t.subject}
                </Link>
                <span className="flex items-center gap-2 text-fg-muted">
                  {fmtDate(t.updatedAt)} <Pill tone={t.status === "open" ? "warn" : "neutral"}>{TICKET_FR[t.status]}</Pill>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Note privée" id="note">
        <div className="max-w-xl">
          <NoteForm userId={u.id} note={u.note} />
        </div>
      </Section>

      <Section title="Actions sur le compte" id="actions">
        <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
          <RunButton action={sendPasswordReset.bind(null, u.id)} label="Réinitialiser le mot de passe" pendingLabel="Envoi..." />
          {u.suspendedAt ? (
            <RunButton
              action={setSuspended.bind(null, u.id, false)}
              label="Rétablir le compte"
              pendingLabel="Rétablissement..."
              confirm="Le client pourra se reconnecter."
            />
          ) : (
            <RunButton
              action={setSuspended.bind(null, u.id, true)}
              label="Suspendre le compte"
              pendingLabel="Suspension..."
              confirm="Connexion refusée et sites plus surveillés."
              tone="danger"
              disabled={u.isOperator}
              disabledReason="Un compte opérateur ne se suspend pas depuis la console."
            />
          )}
        </div>
      </Section>

      <Section title="Historique des actions" id="historique" lead="Ce que tu as fait sur ce compte.">
        {u.events.length === 0 ? (
          <Empty>Aucune action enregistrée.</Empty>
        ) : (
          <ul className="divide-y divide-border-soft rounded-lg border border-border">
            {u.events.map((e) => (
              <li key={e.id} className="flex flex-wrap justify-between gap-x-4 px-4 py-2 text-sm">
                <span className="text-fg">{describeEvent(e)}</span>
                <time dateTime={e.created_at} className="text-fg-subtle">
                  {fmtDateTime(e.created_at)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {!u.isOperator && (
        <Section title="Zone dangereuse" id="danger" className="mt-12">
          <div className="max-w-xl rounded-lg border border-danger/40 p-4">
            <p className="mb-3 text-sm text-fg-muted">Pour une demande d&apos;effacement RGPD. L&apos;abonnement est annulé d&apos;abord ; s&apos;il résiste, rien n&apos;est supprimé.</p>
            <EraseZone userId={u.id} email={u.email} />
          </div>
        </Section>
      )}
    </>
  );
}
