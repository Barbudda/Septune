import type { Metadata } from "next";
import { LifeBuoy } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { NewTicketForm, ReplyForm } from "@/components/app/support-forms";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/misc";
import { CONTACT_EMAIL } from "@/lib/contact";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { CATEGORY_LABEL, listTickets, type TicketStatus } from "@/lib/support/tickets";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Support" };
export const dynamic = "force-dynamic";

const STATUS: Record<TicketStatus, { label: string; tone: "amber" | "signal" | "neutral" }> = {
  open: { label: "Waiting for us", tone: "amber" },
  answered: { label: "Answered", tone: "signal" },
  closed: { label: "Closed", tone: "neutral" },
};

export default async function SupportPage() {
  const supabase = isSupabaseConfigured ? await createClient() : null;
  const result = supabase ? await listTickets(supabase) : null;

  return (
    <>
      <PageHeader
        title="Support"
        description="Ask a question or report a problem. A person reads every request, and the answer lands here and in your inbox."
      />

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>New request</CardTitle>
          <CardDescription>
            Prefer email? Write to <a className="underline hover:text-fg" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </CardDescription>
        </CardHeader>
        {supabase && result?.ok !== false ? (
          <NewTicketForm />
        ) : (
          <p className="px-5 pb-5 text-sm text-fg-muted">
            The request form isn&apos;t available right now. Write to {CONTACT_EMAIL} and we&apos;ll answer from there.
          </p>
        )}
      </Card>

      <h2 className="mb-4 text-lg font-semibold text-fg">Your requests</h2>
      {!result ? null : !result.ok ? (
        <EmptyState
          icon={<LifeBuoy className="size-7" />}
          title="Your requests can't be loaded"
          description={
            result.missingTable
              ? "Support isn't switched on for this workspace yet."
              : "Something went wrong while loading them. Please refresh in a minute."
          }
        />
      ) : result.value.length === 0 ? (
        <EmptyState
          icon={<LifeBuoy className="size-7" />}
          title="No requests yet"
          description="When you write to us, the conversation shows up here."
        />
      ) : (
        <div className="space-y-3">
          {result.value.map((t, i) => (
            <details key={t.id} open={i === 0 && t.status !== "closed"} className="group rounded-lg border border-border bg-surface/40">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-5 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-fg">{t.subject}</span>
                <span className="text-xs text-fg-subtle">
                  {CATEGORY_LABEL[t.category]} · {timeAgo(t.updatedAt)}
                </span>
                <Badge tone={STATUS[t.status].tone}>{STATUS[t.status].label}</Badge>
              </summary>
              <div className="space-y-4 px-5 pb-5">
                <ol className="space-y-3">
                  {t.messages.map((m) => (
                    <li
                      key={m.id}
                      className={`rounded-lg border px-4 py-3 ${m.author === "staff" ? "border-molten/30 bg-molten/5" : "border-border bg-surface/60"}`}
                    >
                      <div className="mb-1 text-xs text-fg-subtle">
                        {m.author === "staff" ? "Septune" : "You"} · {timeAgo(m.createdAt)}
                      </div>
                      <p className="whitespace-pre-wrap text-sm text-fg">{m.body}</p>
                    </li>
                  ))}
                </ol>
                {t.status === "closed" ? (
                  <p className="text-sm text-fg-muted">This request is closed. Open a new one if you need more help.</p>
                ) : (
                  <ReplyForm ticketId={t.id} />
                )}
              </div>
            </details>
          ))}
        </div>
      )}
    </>
  );
}
