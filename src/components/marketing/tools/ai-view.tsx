"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Link2, TriangleAlert, X } from "lucide-react";
import type { AiViewReport, CrawlerView, TextBlock } from "@/lib/audit/ai-view";
import { cn } from "@/lib/utils";
import { ToolError, ToolLoading } from "@/components/marketing/tool-states";
import { CLI_INSTALL } from "@/lib/config";

const TEXT_LINK =
  "text-fg underline decoration-ultramarine/40 underline-offset-4 transition-colors duration-200 hover:text-ultramarine hover:decoration-ultramarine";

function verdictText(r: AiViewReport): { title: string; body: string; tone: string } {
  const words = `${r.words.toLocaleString("en-US")} ${r.words === 1 ? "word" : "words"}`;
  switch (r.verdict) {
    case "refused":
      return {
        title: `The page answered HTTP ${r.statusCode}`,
        body: "Septune's crawler got an error instead of the page. If the page opens in your browser, a firewall or bot protection may be turning crawlers away, AI ones included.",
        tone: "text-danger",
      };
    case "empty":
      return {
        title: "Without JavaScript, this page is empty",
        body: `The server sent ${words} of text. Everything else you see in your browser is written by scripts that most AI crawlers don't run.`,
        tone: "text-danger",
      };
    case "thin":
      return {
        title: "Very little text arrives",
        body: `The server sent ${words}. If the page shows more than that in your browser, the rest is written by scripts that most AI crawlers don't run.`,
        tone: "text-amber",
      };
    case "readable":
      return {
        title: "This page is readable without JavaScript",
        body: `The server sent ${words} of text. Compare them with your screen: whatever is missing below only exists once scripts have run.`,
        tone: "text-signal",
      };
  }
}

/** Les titres du visiteur sont rendus en <p> : ses h1 et h2 ne doivent pas entrer dans le plan de cette page-ci. */
function Block({ block }: { block: TextBlock }) {
  if (block.kind === "li") {
    return (
      <p className="flex gap-2.5 text-[15px] leading-relaxed text-fg-muted">
        <span aria-hidden className="mt-[0.7em] h-px w-2.5 shrink-0 bg-fg-subtle" />
        <span className="min-w-0 break-words">{block.text}</span>
      </p>
    );
  }
  if (block.kind === "p") return <p className="break-words text-[15px] leading-relaxed text-fg-muted">{block.text}</p>;
  return (
    <p
      className={cn(
        "break-words pt-3 font-semibold leading-snug text-fg first:pt-0",
        block.kind === 1 ? "text-[26px] tracking-tight" : block.kind === 2 ? "text-[20px]" : "text-[16px]",
      )}
    >
      {block.text}
    </p>
  );
}

function access(c: CrawlerView, refused: boolean): { text: string; Icon: typeof Check; tone: string } {
  if (c.allowed === false) return { text: "Blocked by robots.txt", Icon: X, tone: "text-danger" };
  if (c.allowed === null) return { text: "robots.txt didn't answer", Icon: TriangleAlert, tone: "text-amber" };
  if (refused) return { text: "Allowed by robots.txt", Icon: Check, tone: "text-fg-subtle" };
  if (c.runsJs === "yes") return { text: "Allowed, runs JavaScript", Icon: Check, tone: "text-signal" };
  if (c.runsJs === "no") return { text: "Allowed, gets the text shown here", Icon: Check, tone: "text-signal" };
  return { text: "Allowed, JavaScript support not documented", Icon: Check, tone: "text-signal" };
}

export function AiView() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AiViewReport | null>(null);
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);

  const check = useCallback(async (target: string) => {
    setLoading(true);
    setError(null);
    setReport(null);
    setCopied(null);
    try {
      const res = await fetch("/api/tools/ai-view", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: target }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "The check failed.");
      else {
        setReport(data as AiViewReport);
        // Dans le fragment et pas dans la requête : l'adresse saisie ne part
        // ainsi ni dans les journaux du serveur ni dans la mesure d'audience.
        window.history.replaceState(null, "", `#url=${encodeURIComponent(target)}`);
      }
    } catch {
      setError("The check failed. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Un lien partagé (#url=…) remplit le champ et relance la vérification.
  useEffect(() => {
    const shared = new URLSearchParams(window.location.hash.slice(1)).get("url");
    if (!shared) return;
    const t = setTimeout(() => {
      setUrl(shared);
      void check(shared);
    }, 0);
    return () => clearTimeout(t);
  }, [check]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  }

  const v = report ? verdictText(report) : null;
  const refused = report?.verdict === "refused";
  const bare = report?.verdict === "empty" || report?.verdict === "thin";

  return (
    <div>
      <div className="panel p-5 md:p-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void check(url.trim());
          }}
        >
          <label htmlFor="ai-view-url" className="sr-only">
            Page URL
          </label>
          <div className="url-field max-w-2xl border border-border max-sm:h-auto max-sm:flex-col max-sm:items-stretch max-sm:gap-2 max-sm:rounded-3xl max-sm:p-2">
            <input
              id="ai-view-url"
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
              {loading ? "Reading…" : "Show me"}
            </button>
          </div>
        </form>
        <p className="mt-4 text-[14px] text-fg-muted">Free, no signup. One page, fetched once, nothing stored.</p>
      </div>

      <div className="mt-6 space-y-6 empty:hidden">
        {loading && <ToolLoading>Fetching the page without running its JavaScript, and reading robots.txt…</ToolLoading>}
        {error && <ToolError title="The check didn't run">{error}</ToolError>}

        {report && v && (
          <div className="panel overflow-hidden">
            <div className="flex flex-col gap-5 border-b border-border p-6 md:flex-row md:items-start md:justify-between md:p-8">
              <div className="min-w-0 max-w-2xl" role="status">
                <p className={cn("text-[24px] font-medium leading-snug tracking-tight", v.tone)}>{v.title}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-fg">{v.body}</p>
                {report.finalUrl !== report.url && (
                  <p className="mt-2 break-all font-mono text-[12.5px] text-fg-subtle">Read: {report.finalUrl}</p>
                )}
              </div>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex h-11 shrink-0 items-center gap-2 self-start rounded-full border border-border px-5 text-[15px] font-medium text-fg transition-colors duration-200 hover:border-ultramarine hover:text-ultramarine"
              >
                <Link2 aria-hidden className="size-4" />
                <span aria-live="polite">
                  {copied === "yes" ? "Link copied" : copied === "failed" ? "Copy it from the address bar" : "Copy link"}
                </span>
              </button>
            </div>

            <div className="grid lg:grid-cols-[minmax(0,1fr)_21rem]">
              <div className="flex min-w-0 flex-col border-b border-border lg:border-r lg:border-b-0">
                <p className="border-b border-border px-6 py-3.5 text-[14px] font-medium text-fg md:px-8">The text that arrived</p>
                {report.blocks.length > 0 ? (
                  <div
                    role="region"
                    aria-label="The text that arrived"
                    tabIndex={0}
                    className={cn("max-h-[34rem] grow space-y-3 overflow-y-auto bg-white p-6 md:p-8", bare && "min-h-72")}
                  >
                    {report.blocks.map((b, i) => (
                      <Block key={i} block={b} />
                    ))}
                    {report.truncated && (
                      <p className="border-t border-border pt-4 text-[14px] text-fg-subtle">
                        The page continues. This preview stops here to stay quick to read.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="grid min-h-72 grow place-items-end bg-white p-6 md:min-h-96 md:p-8">
                    <p className="text-[14px] text-fg-subtle">
                      {refused ? "No page text: the server answered with an error." : "No text. This blank sheet is the page."}
                    </p>
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <p className="border-b border-border px-6 py-3.5 text-[14px] font-medium text-fg md:max-lg:px-8">Who gets in</p>
                <ul className="divide-y divide-border">
                  {report.crawlers.map((c) => {
                    const a = access(c, refused);
                    return (
                      <li key={c.bot} className="flex gap-3 px-6 py-3 md:max-lg:px-8">
                        <a.Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", a.tone)} />
                        <div className="min-w-0">
                          <p className="text-[14.5px] leading-snug text-fg">
                            <span className="font-medium">{c.bot}</span> <span className="text-fg-muted">for {c.feeds}</span>
                          </p>
                          <p className="mt-0.5 text-[13.5px] leading-snug text-fg-muted">{a.text}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            {!refused && (
              <dl className="grid gap-px border-t border-border bg-border sm:grid-cols-2">
                {[
                  ["Title", report.title ?? "None in the HTML"],
                  ["Description", report.description ?? "None in the HTML"],
                  ["Links it can follow", report.links > 0 ? `${report.links}${report.links >= 300 ? " or more" : ""}` : "None: the crawler stops on this page"],
                  ["Structured data", report.schemaTypes.length ? report.schemaTypes.join(", ") : "None in the HTML"],
                ].map(([t, d]) => (
                  <div key={t} className="min-w-0 bg-surface px-6 py-4 md:px-8">
                    <dt className="text-[13.5px] text-fg-muted">{t}</dt>
                    <dd className="mt-0.5 break-words text-[15px] leading-relaxed text-fg">{d}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="border-t border-border px-6 py-5 md:px-8">
              <p className="max-w-3xl text-[15px] leading-relaxed text-fg-muted">
                {bare ? (
                  <>
                    To fix it, send the text from the server:{" "}
                    <Link href="/docs/issues/framework-js-only-content" className={TEXT_LINK}>
                      prerender or server-render the page
                    </Link>
                    . If your host already prerenders for a list of known crawlers, Septune may not be on it: check with
                    your host before changing anything.
                  </>
                ) : (
                  <>
                    This was one page. The{" "}
                    <Link href="/audit" className={TEXT_LINK}>
                      free audit
                    </Link>{" "}
                    reads several, and the CLI reads the whole site, localhost included.
                  </>
                )}
              </p>
              {!bare && <code className="mt-3 block overflow-x-auto font-mono text-[13px] text-fg">{CLI_INSTALL}</code>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
