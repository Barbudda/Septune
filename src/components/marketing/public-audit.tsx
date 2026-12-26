"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ToolError, ToolLoading } from "@/components/marketing/tool-states";
import { WATCH_URL } from "@/lib/config";

/**
 * The free, no-signup audit form + its report. Posts to /api/public-audit
 * (bounded: 3 pages) and renders a scored, evidenced report inline, then
 * hands off to the three deeper paths: la surveillance programmée, la CLI, l'éditeur
 * agent. Every number shown is measured by the deterministic engine.
 */

type Issue = {
  ruleId: string;
  category: string;
  impact: "critical" | "high" | "medium" | "low";
  title: string;
  evidence: string;
  affectedCount: number;
  affectedUrls: string[];
  fixTemplate: boolean;
};

type Report = {
  url: string;
  pagesCrawled: number;
  elapsedMs: number;
  overall: number;
  categoryScores: { category: string; score: number }[];
  issues: Issue[];
  signals: { orphanPages: number; maxDepth: number; brokenInternalLinks: number; linkSuggestions: number };
  geo?: {
    score: number;
    checks: { id: string; title: string; status: "pass" | "warn" | "fail"; detail: string }[];
    blockedBots: { bot: string; purpose: string }[];
  };
};

const CATEGORY_LABEL: Record<string, string> = {
  metadata: "Metadata",
  indexing: "Indexing",
  structure: "Page structure",
  images: "Images",
  schema: "Structured data",
  "internal-linking": "Internal linking",
  performance: "Performance",
  framework: "Framework",
};

const IMPACT_CLASS: Record<Issue["impact"], string> = {
  critical: "bg-danger/15 text-danger",
  high: "bg-danger/10 text-danger",
  medium: "impact-medium",
  low: "impact-low",
};

function scoreTone(score: number) {
  if (score >= 80) return "text-fg";
  if (score >= 50) return "text-amber";
  return "text-danger";
}
function barTone(score: number) {
  if (score >= 80) return "bg-ultramarine";
  if (score >= 50) return "bg-amber";
  return "bg-danger";
}

function CopyCmd({ cmd }: { cmd: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(cmd);
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        } catch {
          /* clipboard blocked */
        }
      }}
      className="flex w-full items-center gap-2 rounded-xl border border-border bg-code px-4 py-3 text-left font-mono text-[13px] text-fg transition-colors duration-200 hover:border-ultramarine"
      aria-label="Copy command"
    >
      <span className="truncate">{cmd}</span>
      <span className="ml-auto shrink-0 text-fg-subtle">
        {ok ? <Check className="size-4 text-signal" /> : <Copy className="size-4" />}
      </span>
    </button>
  );
}

export function PublicAudit() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);

  const audit = async (target: string) => {
    if (!target.trim() || loading) return;
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch("/api/public-audit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: target.trim() }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "Audit failed.");
      else setReport(data as Report);
    } catch {
      setError("Couldn't reach the audit service. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const run = (e: React.FormEvent) => {
    e.preventDefault();
    void audit(url);
  };

  // The homepage form sends ?url=…: start that audit straight away. Read
  // client-side so /audit stays a static page. The deferred start is
  // cancelled by the cleanup, so it runs once even when React mounts twice.
  useEffect(() => {
    const given = new URLSearchParams(window.location.search).get("url");
    if (!given?.trim()) return;
    const t = window.setTimeout(() => {
      setUrl(given.trim());
      void audit(given);
    }, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on arrival
  }, []);

  const cliCmd = `npx https://github.com/Barbudda/septune/releases/latest/download/septune.tgz audit ${report?.url ?? (url.trim() || "https://your-site.com")}`;

  return (
    <div>
      {/* Le formulaire : l'état vide, c'est lui */}
      <div className="panel p-5 md:p-8">
        <form onSubmit={run}>
          <label htmlFor="audit-url" className="sr-only">
            Site URL
          </label>
          <div className="url-field max-w-2xl border border-border max-sm:h-auto max-sm:flex-col max-sm:items-stretch max-sm:gap-2 max-sm:rounded-3xl max-sm:p-2">
            <input
              id="audit-url"
              type="text"
              inputMode="url"
              autoComplete="url"
              spellCheck={false}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://your-site.com"
              required
              className="min-w-0 flex-1 bg-transparent max-sm:h-11 max-sm:flex-none max-sm:px-3 font-mono text-[15px] text-navy placeholder:text-navy/70 focus:outline-none"
            />
            <button type="submit" disabled={loading} className="btn-lime h-11 shrink-0 px-5 disabled:opacity-60 sm:px-6 max-sm:w-full">
              {loading ? "Auditing…" : "Audit for free"}
            </button>
          </div>
        </form>
        <p className="mt-4 text-[14px] text-fg-muted">
          No signup. Crawls 3 pages, measures everything, keeps nothing. Full crawls with the free CLI.
        </p>
      </div>

      <div className="mt-6 space-y-6 empty:hidden">
        {loading && (
          <ToolLoading ring>
            Crawling the rendered pages, measuring images and links, building the internal link graph…
          </ToolLoading>
        )}
        {error && <ToolError title="The audit didn't run">{error}</ToolError>}

        {report && (
          <>
            {/* Le rapport : la note, les familles, puis chaque constat avec sa preuve */}
            <div className="panel overflow-hidden">
              <div className="grid gap-8 border-b border-border p-6 md:grid-cols-[auto_1fr] md:items-center md:gap-10 md:p-8">
                <div className="flex min-w-0 items-center gap-5">
                  <div className="report-score" style={{ "--score": report.overall } as React.CSSProperties}>
                    <span className="font-display text-4xl leading-none text-fg">{report.overall}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] text-fg-subtle">Technical SEO score</p>
                    <p className="mt-1 truncate text-lg font-medium text-fg">{report.url}</p>
                    <p className="mt-1 text-[14px] text-fg-muted">
                      {report.pagesCrawled} page{report.pagesCrawled > 1 ? "s" : ""} read in{" "}
                      {(report.elapsedMs / 1000).toFixed(1)} s
                    </p>
                  </div>
                </div>
                <ul className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2" aria-label="Score by family">
                  {report.categoryScores.map((c) => (
                    <li key={c.category}>
                      <div className="flex items-baseline justify-between gap-2 text-[14px]">
                        <span className="text-fg-muted">{CATEGORY_LABEL[c.category] ?? c.category}</span>
                        <span className={cn("tabular-nums", scoreTone(c.score))}>{c.score}</span>
                      </div>
                      <div className="mt-1.5 h-1 rounded-full bg-paper-deep" aria-hidden>
                        <div className={cn("h-full rounded-full", barTone(c.score))} style={{ width: `${c.score}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-border px-6 py-5 md:px-8">
                <h2 className="text-2xl leading-tight text-fg [--title-tracking:-0.015em]">
                  {report.issues.length === 0
                    ? "No issues detected"
                    : `${report.issues.length} issue${report.issues.length > 1 ? "s" : ""} found`}
                </h2>
                <p className="text-[14px] text-fg-muted">Every one measured, with evidence.</p>
              </div>
              {report.issues.length > 0 && (
                <ol className="divide-y divide-border" aria-label="Findings">
                  {report.issues.map((i) => (
                    <li key={i.ruleId} className="grid gap-2 px-6 py-5 md:grid-cols-[7rem_1fr] md:gap-8 md:px-8">
                      <p className="flex flex-wrap items-start gap-2 text-[12.5px]">
                        <span className={cn("impact", IMPACT_CLASS[i.impact])}>{i.impact}</span>
                      </p>
                      <div className="min-w-0">
                        <p className="text-[15px] font-medium text-fg">
                          {i.title}{" "}
                          <span className="text-[13px] font-normal text-fg-subtle">
                            {CATEGORY_LABEL[i.category] ?? i.category}, {i.affectedCount} affected
                          </span>
                        </p>
                        {i.evidence && <p className="mt-1 text-sm leading-relaxed text-fg-muted">{i.evidence}</p>}
                        {i.affectedUrls.length > 0 && (
                          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[12.5px] text-fg-subtle">
                            {i.affectedUrls.map((u) => (
                              <li key={u} className="max-w-full truncate">
                                {u}
                              </li>
                            ))}
                            {i.affectedCount > i.affectedUrls.length && (
                              <li>+{i.affectedCount - i.affectedUrls.length} more</li>
                            )}
                          </ul>
                        )}
                        {i.fixTemplate && (
                          <p className="mt-2.5">
                            <span className="impact bg-ultramarine/10 text-[12.5px] text-ultramarine">ready patch</span>
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
              <p className="border-t border-border px-6 py-4 text-[14px] leading-relaxed text-fg-muted md:px-8">
                Site signals: {report.signals.orphanPages} orphan page{report.signals.orphanPages === 1 ? "" : "s"}, max
                click depth {report.signals.maxDepth}, {report.signals.brokenInternalLinks} broken internal links,{" "}
                {report.signals.linkSuggestions} internal-link suggestions.
              </p>
            </div>

            {report.geo && (
              <div className="panel overflow-hidden">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-border px-6 py-5 md:px-8">
                  <h2 className="text-2xl leading-tight text-fg [--title-tracking:-0.015em]">
                    AI search readiness{" "}
                    <span className={cn("tabular-nums", scoreTone(report.geo.score))}>{report.geo.score}/100</span>
                  </h2>
                  <p className="text-[14px] text-fg-muted">
                    Can ChatGPT, Claude, Perplexity &amp; Gemini reach, read and cite you?
                  </p>
                </div>
                <ul className="divide-y divide-border">
                  {report.geo.checks.map((g) => (
                    <li key={g.id} className="flex gap-3 px-6 py-4 md:px-8">
                      <span className="mt-0.5">
                        {g.status === "pass" ? (
                          <Check aria-label="Pass" className="size-4 text-signal" />
                        ) : g.status === "warn" ? (
                          <TriangleAlert aria-label="Warning" className="size-4 text-amber" />
                        ) : (
                          <X aria-label="Fail" className="size-4 text-danger" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[15px] font-medium text-fg">{g.title}</p>
                        <p className="mt-0.5 text-sm leading-relaxed text-fg-muted">{g.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Les trois suites : la surveillance (action principale), le terminal, l'éditeur */}
            <div className="panel grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
              <div className="flex flex-col items-start p-7 md:p-8">
                <h3 className="text-[17px] font-semibold text-fg">Watch production, free</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">
                  A scheduled GitHub Action audits your site every week and fails when it regresses.
                </p>
                <a href={WATCH_URL} className="btn-lime mt-6">
                  Set up the weekly check
                </a>
              </div>
              <div className="flex flex-col items-stretch p-7 md:p-8">
                <h3 className="text-[17px] font-semibold text-fg">Unlimited, in your terminal</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">
                  The same engine as an open-source CLI. Audits localhost too.
                </p>
                <div className="mt-6">
                  <CopyCmd cmd={cliCmd} />
                </div>
              </div>
              <div className="flex flex-col items-start p-7 md:p-8">
                <h3 className="text-[17px] font-semibold text-fg">Fixed by your editor</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">
                  Connect the agent to Claude Code or Cursor and it audits and patches your repo.
                </p>
                <Link href="/docs/agent" className="btn-ghost mt-6">
                  Set up the agent
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
