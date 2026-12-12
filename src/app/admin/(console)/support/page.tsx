import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/guard";
import { listSupport } from "@/lib/admin/data";
import type { TicketStatus } from "@/lib/support/tickets";
import { Empty, PageTitle, Pill, ReadError, TableWrap, linkCls, td, th } from "@/components/admin/ui";
import { CATEGORY_FR, STATUS_FR, STATUS_TONE } from "@/components/admin/support-labels";
import { fmtAgo, first } from "@/components/admin/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Support", robots: { index: false, follow: false } };

const TABS: { id: TicketStatus | "all"; label: string }[] = [
  { id: "open", label: "Ouvertes" },
  { id: "answered", label: "Répondues" },
  { id: "closed", label: "Fermées" },
  { id: "all", label: "Toutes" },
];

export default async function SupportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const op = await requireAdmin();
  const raw = first((await searchParams).status);
  const tab = TABS.find((t) => t.id === raw)?.id ?? "open";
  const res = await listSupport(op, tab === "all" ? undefined : tab);
  return (
    <>
      <PageTitle title="Support" lead="Les demandes des clients, les plus récemment touchées en premier." />
      <nav aria-label="Filtrer par statut" className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.id === "open" ? "/admin/support" : `/admin/support?status=${t.id}`}
            aria-current={t.id === tab ? "page" : undefined}
            className={cn(
              "h-9 rounded-md border px-3 text-sm leading-8 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-molten",
              t.id === tab ? "border-molten/60 bg-elevated font-medium text-fg" : "border-border text-fg-muted hover:bg-surface hover:text-fg",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {!res.ok ? (
        <ReadError what="Les demandes de support" error={res.error} />
      ) : res.value.length === 0 ? (
        <Empty>{tab === "open" ? "Aucune demande ouverte. Personne n'attend de réponse." : "Aucune demande dans cette catégorie."}</Empty>
      ) : (
        <TableWrap label="Demandes de support">
          <thead>
            <tr>
              <th className={th} scope="col">Sujet</th>
              <th className={th} scope="col">Compte</th>
              <th className={th} scope="col">Catégorie</th>
              <th className={th} scope="col">Statut</th>
              <th className={th} scope="col">Dernier échange</th>
            </tr>
          </thead>
          <tbody>
            {res.value.map((t) => (
              <tr key={t.id} className="hover:bg-surface/60">
                <td className={`${td} max-w-xs`}>
                  <Link href={`/admin/support/${t.id}`} className={linkCls}>
                    {t.subject}
                  </Link>
                </td>
                <td className={td}>
                  <Link href={`/admin/users/${t.userId}`} className={linkCls}>
                    {t.email || t.userId}
                  </Link>
                </td>
                <td className={td}>{CATEGORY_FR[t.category]}</td>
                <td className={td}>
                  <Pill tone={STATUS_TONE[t.status]}>{STATUS_FR[t.status]}</Pill>
                </td>
                <td className={`${td} whitespace-nowrap`}>{fmtAgo(t.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
