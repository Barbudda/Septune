import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/guard";
import { USER_FILTERS, listUsers, type UserFilter } from "@/lib/admin/data";
import { Empty, Pager, PageTitle, Pill, ReadError, TableWrap, linkCls, td, th } from "@/components/admin/ui";
import { fmtAgo, fmtDate, fmtNumber, first, pageParam, planLabel } from "@/components/admin/format";
import { SelectField, Field } from "@/components/app/form-bits";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Comptes", robots: { index: false, follow: false } };

const FILTER_LABEL: Record<UserFilter, string> = {
  all: "Tous les comptes",
  paying: "Payants",
  past_due: "Paiement en échec",
  granted: "Offre accordée",
  suspended: "Suspendus",
};

export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const op = await requireAdmin();
  const sp = await searchParams;
  const search = first(sp.q)?.trim().slice(0, 200) ?? "";
  const rawFilter = first(sp.filter);
  const filter = (USER_FILTERS as readonly string[]).includes(rawFilter ?? "") ? (rawFilter as UserFilter) : "all";
  const page = pageParam(sp.page);
  const res = await listUsers(op, { search, filter, page });
  const href = (p: number) => {
    const qs = new URLSearchParams();
    if (search) qs.set("q", search);
    if (filter !== "all") qs.set("filter", filter);
    if (p > 1) qs.set("page", String(p));
    const q = qs.toString();
    return q ? `/admin/users?${q}` : "/admin/users";
  };
  const filtered = Boolean(search) || filter !== "all";

  return (
    <>
      <PageTitle title="Comptes" lead="Recherche par adresse ou par nom. Un clic ouvre la fiche." />
      {first(sp.erased) === "1" && (
        <p role="status" className="mb-4 rounded-lg border border-signal/30 bg-signal/10 px-4 py-3 text-sm text-fg">
          Compte supprimé définitivement. S&apos;il avait un abonnement, il a été annulé chez Stripe avant.
        </p>
      )}
      <form method="get" action="/admin/users" className="mb-5 grid gap-3 sm:grid-cols-[1fr_14rem_auto] sm:items-end">
        <Field label="Adresse ou nom" name="q" type="search" defaultValue={search} maxLength={200} autoComplete="off" />
        <SelectField label="Filtre" name="filter" defaultValue={filter}>
          {USER_FILTERS.map((f) => (
            <option key={f} value={f}>
              {FILTER_LABEL[f]}
            </option>
          ))}
        </SelectField>
        <div className="flex gap-2">
          <button
            type="submit"
            className="h-10 rounded-md bg-molten px-4 text-sm font-medium text-ink transition-colors hover:bg-molten-bright focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-molten"
          >
            Chercher
          </button>
          {filtered && (
            <Link href="/admin/users" className={`${linkCls} inline-flex h-10 items-center px-2 text-sm`}>
              Effacer
            </Link>
          )}
        </div>
      </form>

      {!res.ok ? (
        <ReadError what="La liste des comptes" error={res.error} />
      ) : res.value.users.length === 0 ? (
        <Empty>{filtered ? "Aucun compte ne correspond à cette recherche." : "Aucun compte pour l'instant."}</Empty>
      ) : (
        <>
          <p className="mb-2 text-sm text-fg-muted" aria-live="polite">
            {fmtNumber(res.value.total)} compte{res.value.total > 1 ? "s" : ""}
          </p>
          <TableWrap label="Liste des comptes">
            <thead>
              <tr>
                <th className={th} scope="col">Compte</th>
                <th className={th} scope="col">Offre</th>
                <th className={th} scope="col">Sites</th>
                <th className={th} scope="col">Inscrit</th>
                <th className={th} scope="col">Dernière connexion</th>
              </tr>
            </thead>
            <tbody>
              {res.value.users.map((u) => (
                <tr key={u.id} className="transition-colors hover:bg-surface/60">
                  <td className={td}>
                    <Link href={`/admin/users/${u.id}`} className={linkCls}>
                      {u.email || u.id}
                    </Link>
                    {u.name && <span className="block text-xs text-fg-subtle">{u.name}</span>}
                  </td>
                  <td className={td}>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{planLabel(u.effective)}</span>
                      {u.comp_plan && <Pill tone="accent">Accordée</Pill>}
                      {u.subscription_status === "past_due" && <Pill tone="bad">Paiement en échec</Pill>}
                      {u.suspended_at && <Pill tone="bad">Suspendu</Pill>}
                      {!u.confirmed && <Pill tone="warn">Adresse non confirmée</Pill>}
                    </div>
                  </td>
                  <td className={`${td} tabular-nums`}>
                    {u.sites}
                    <span className="text-fg-subtle"> dont {u.monitors} surveillé{u.monitors > 1 ? "s" : ""}</span>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{fmtDate(u.created_at)}</td>
                  <td className={`${td} whitespace-nowrap`} title={u.last_sign_in_at ?? undefined}>
                    {fmtAgo(u.last_sign_in_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pager page={page} pages={res.value.pages} href={href} />
        </>
      )}
    </>
  );
}
