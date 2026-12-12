import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/guard";
import { getSupportTicket } from "@/lib/admin/data";
import { setTicket } from "@/lib/admin/actions";
import { PageTitle, Pill, Section, linkCls } from "@/components/admin/ui";
import { RunButton } from "@/components/admin/run-button";
import { StaffReply } from "@/components/admin/support-reply";
import { CATEGORY_FR, STATUS_FR, STATUS_TONE } from "@/components/admin/support-labels";
import { fmtDateTime } from "@/components/admin/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Demande de support", robots: { index: false, follow: false } };

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const op = await requireAdmin();
  const { id } = await params;
  const t = await getSupportTicket(op, id);
  if (!t) notFound();
  const closed = t.status === "closed";
  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/admin/support" className={linkCls}>
          Support
        </Link>
      </p>
      <PageTitle
        title={t.subject}
        lead={`${CATEGORY_FR[t.category]}, ouverte le ${fmtDateTime(t.createdAt)}`}
        actions={<Pill tone={STATUS_TONE[t.status]}>{STATUS_FR[t.status]}</Pill>}
      />
      <p className="mb-6 text-sm text-fg-muted">
        Compte :{" "}
        <Link href={`/admin/users/${t.userId}`} className={linkCls}>
          {t.email || t.userId}
        </Link>
      </p>

      <Section title="Conversation" id="fil">
        <ol className="space-y-3">
          {t.messages.map((m) => (
            <li
              key={m.id}
              className={cn(
                "max-w-2xl rounded-lg border p-4",
                m.author === "staff" ? "border-molten/30 bg-molten/5 sm:ml-auto" : "border-border bg-surface/60",
              )}
            >
              <p className="mb-1.5 flex flex-wrap justify-between gap-x-3 text-xs text-fg-subtle">
                <span className="font-medium text-fg-muted">{m.author === "staff" ? "Toi" : t.email || "Client"}</span>
                <time dateTime={m.createdAt}>{fmtDateTime(m.createdAt)}</time>
              </p>
              <p className="whitespace-pre-wrap break-words text-sm text-fg">{m.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title={closed ? "Demande fermée" : "Répondre"} id="reponse">
        <div className="max-w-2xl space-y-5">
          {closed ? (
            <p className="text-sm text-fg-muted">Rouvre la demande pour répondre.</p>
          ) : (
            <StaffReply ticketId={t.id} />
          )}
          <RunButton
            action={setTicket.bind(null, t.id, closed ? "open" : "closed")}
            label={closed ? "Rouvrir la demande" : "Fermer la demande"}
            pendingLabel={closed ? "Réouverture..." : "Fermeture..."}
          />
        </div>
      </Section>
    </>
  );
}
