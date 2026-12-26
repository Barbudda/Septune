"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, TriangleAlert, X } from "lucide-react";
import type { IndexabilityReport, SignalStatus } from "@/lib/audit/indexability";
import { cn } from "@/lib/utils";
import { ToolError, ToolLoading } from "@/components/marketing/tool-states";
import { WATCH_URL } from "@/lib/config";

const VERDICT = {
  indexable: { label: "Indexable", badge: "bg-signal/10 text-signal", text: "text-signal", Icon: Check },
  caveats: { label: "Indexable, with caveats", badge: "bg-amber/10 text-amber", text: "text-amber", Icon: TriangleAlert },
  blocked: { label: "Not indexable", badge: "bg-danger/10 text-danger", text: "text-danger", Icon: X },
} as const;

function Mark({ status }: { status: SignalStatus }) {
  if (status === "ok") return <Check aria-label="OK" className="size-4 shrink-0 text-signal" />;
  if (status === "warning") return <TriangleAlert aria-label="Warning" className="size-4 shrink-0 text-amber" />;
  return <X aria-label="Blocks indexing" className="size-4 shrink-0 text-danger" />;
}

export function NoindexChecker() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<IndexabilityReport | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch("/api/tools/noindex", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "The check failed.");
      else setReport(data as IndexabilityReport);
    } catch {
      setError("The check failed. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const v = report ? VERDICT[report.verdict] : null;
  return (
    <div>
      {/* Le formulaire : l'état vide, c'est lui */}
      <div className="panel p-5 md:p-8">
        <form onSubmit={run}>
          <label htmlFor="noindex-url" className="sr-only">
            Page URL
          </label>
          <div className="url-field max-w-2xl border border-border max-sm:h-auto max-sm:flex-col max-sm:items-stretch max-sm:gap-2 max-sm:rounded-3xl max-sm:p-2">
            <input
              id="noindex-url"
              type="text"
              inputMode="url"
              autoComplete="url"
              spellCheck={false}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://your-site.com/pricing"
              required
              className="min-w-0 flex-1 bg-transparent max-sm:h-11 max-sm:flex-none max-sm:px-3 font-mono text-[15px] text-navy placeholder:text-navy/70 focus:outline-none"
            />
            <button type="submit" disabled={loading} className="btn-lime h-11 shrink-0 px-5 disabled:opacity-60 sm:px-6 max-sm:w-full">
              {loading ? "Checking…" : "Check this page"}
            </button>
          </div>
        </form>
        <p className="mt-4 text-[14px] text-fg-muted">Free, no signup. One page, fetched once, nothing stored.</p>
      </div>

      <div className="mt-6 space-y-6 empty:hidden">
        {loading && <ToolLoading>Fetching the page and its robots.txt, reading the headers and meta tags…</ToolLoading>}
        {error && <ToolError title="The check didn't run">{error}</ToolError>}

        {report && v && (
          <div className="panel overflow-hidden" aria-live="polite">
            <div className="flex items-start gap-5 border-b border-border p-6 md:p-8">
              <span className={cn("grid size-14 shrink-0 place-items-center rounded-full", v.badge)}>
                <v.Icon aria-hidden className="size-6" />
              </span>
              <div className="min-w-0">
                <p className={cn("text-[22px] font-medium leading-snug tracking-tight", v.text)}>{v.label}</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-fg">{report.summary}</p>
                {report.finalUrl !== report.url && (
                  <p className="mt-2 break-all font-mono text-[12.5px] text-fg-subtle">Checked: {report.finalUrl}</p>
                )}
              </div>
            </div>
            <ul className="divide-y divide-border" aria-label="What was read">
              {report.signals.map((s) => (
                <li key={s.id} className="flex gap-3 px-6 py-4 md:px-8">
                  <span className="mt-0.5">
                    <Mark status={s.status} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-fg">{s.label}</p>
                    <p className="mt-0.5 break-words text-sm leading-relaxed text-fg-muted">{s.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-4 border-t border-border px-6 py-5 sm:flex-row sm:items-center sm:justify-between md:px-8">
              <p className="max-w-xl text-[14px] leading-relaxed text-fg-muted">
                A noindex usually arrives with a deploy. A scheduled GitHub Action can run Septune every week and fail
                the morning it happens.
              </p>
              <a href={WATCH_URL} className="btn-lime shrink-0 self-start sm:self-auto">
                Watch this site free
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
