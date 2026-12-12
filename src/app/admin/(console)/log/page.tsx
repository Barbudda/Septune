import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/guard";
import { listEvents } from "@/lib/admin/data";
import { Empty, Pager, PageTitle, ReadError, TableWrap, linkCls, td, th } from "@/components/admin/ui";
import { describeEvent } from "@/components/admin/log-labels";
import { fmtDateTime, fmtNumber, pageParam } from "@/components/admin/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Journal", robots: { index: false, follow: false } };

export default async function LogPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const op = await requireAdmin();
  const page = pageParam((await searchParams).page);
  const res = await listEvents(op, page);
  return (
    <>
      <PageTitle title="Journal" lead="Tout ce qui s'est fait dans la console, les plus récents en premier. Il ne s'efface pas." />
      {!res.ok ? (
        <ReadError what="Le journal" error={res.error} />
      ) : res.value.events.length === 0 ? (
        <Empty>Le journal est vide.</Empty>
      ) : (
        <>
          <p className="mb-2 text-sm text-fg-muted">{fmtNumber(res.value.total)} entrées</p>
          <TableWrap label="Journal de la console">
            <thead>
              <tr>
                <th className={th} scope="col">Quand</th>
                <th className={th} scope="col">Action</th>
                <th className={th} scope="col">Cible</th>
                <th className={th} scope="col">Par</th>
                <th className={th} scope="col">Adresse IP</th>
              </tr>
            </thead>
            <tbody>
              {res.value.events.map((e) => (
                <tr key={e.id}>
                  <td className={`${td} whitespace-nowrap`}>{fmtDateTime(e.created_at)}</td>
                  <td className={td}>{describeEvent(e)}</td>
                  <td className={td}>
                    {e.target && res.value.emails.has(e.target) ? (
                      <Link href={`/admin/users/${e.target}`} className={linkCls}>
                        {res.value.emails.get(e.target) || "Fiche compte"}
                      </Link>
                    ) : (
                      <span className="text-fg-subtle">{e.target ? "Compte supprimé" : "Aucune"}</span>
                    )}
                  </td>
                  <td className={td}>{e.actor_email}</td>
                  <td className={`${td} font-mono text-xs text-fg-muted`}>{e.ip ?? "Inconnue"}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pager page={page} pages={res.value.pages} href={(p) => (p > 1 ? `/admin/log?page=${p}` : "/admin/log")} />
        </>
      )}
    </>
  );
}
