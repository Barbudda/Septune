"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Download, TriangleAlert } from "lucide-react";
import { ToolError, ToolLoading } from "@/components/marketing/tool-states";

interface Result {
  url: string;
  pages: number;
  llmsTxt: string;
  existing: { problems: string[] } | null;
}

export function LlmsTxtGenerator() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    setCopied(false);
    try {
      const res = await fetch("/api/tools/llms-txt", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "The crawl failed.");
      else setResult(data as Result);
    } catch {
      setError("The crawl failed. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.llmsTxt);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function download() {
    if (!result) return;
    const href = URL.createObjectURL(new Blob([result.llmsTxt], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = href;
    a.download = "llms.txt";
    a.click();
    URL.revokeObjectURL(href);
  }

  return (
    <div>
      {/* Le formulaire : l'état vide, c'est lui */}
      <div className="panel p-5 md:p-8">
        <form onSubmit={run}>
          <label htmlFor="llms-url" className="sr-only">
            Site URL
          </label>
          <div className="url-field max-w-2xl border border-border max-sm:h-auto max-sm:flex-col max-sm:items-stretch max-sm:gap-2 max-sm:rounded-3xl max-sm:p-2">
            <input
              id="llms-url"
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
              {loading ? "Crawling…" : "Generate llms.txt"}
            </button>
          </div>
        </form>
        <p className="mt-4 text-[14px] text-fg-muted">
          Free, no signup. Crawls up to 15 pages, honours robots.txt, stores nothing.
        </p>
      </div>

      <div className="mt-6 space-y-6 empty:hidden">
        {loading && <ToolLoading>Reading the sitemap, crawling pages, collecting titles and descriptions…</ToolLoading>}
        {error && <ToolError title="The crawl didn't run">{error}</ToolError>}

        {result && (
          <div className="panel overflow-hidden" aria-live="polite">
            {result.existing && (
              <div className="flex items-start gap-4 border-b border-border px-6 py-5 md:px-8">
                {result.existing.problems.length ? (
                  <>
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber/10 text-amber">
                      <TriangleAlert aria-hidden className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-fg">
                        Your current llms.txt has {result.existing.problems.length} problem
                        {result.existing.problems.length > 1 ? "s" : ""}
                      </p>
                      <ul className="dot-list mt-2 space-y-1.5 text-[15px] leading-relaxed text-fg-muted">
                        {result.existing.problems.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-signal/10 text-signal">
                      <Check aria-hidden className="size-5" />
                    </span>
                    <p className="self-center text-[15px] font-semibold text-fg">Your current llms.txt is well formed.</p>
                  </>
                )}
              </div>
            )}
            <div className="p-4 md:p-8">
              <div className="mock">
                <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
                  <span className="text-[14px] text-fg-muted">
                    llms.txt, {result.pages} page{result.pages === 1 ? "" : "s"}
                  </span>
                  <span className="ml-auto flex gap-2">
                    <button type="button" onClick={copy} className="btn-lime h-9 gap-1.5 px-4 text-[14px]">
                      {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                    <button type="button" onClick={download} className="btn-ghost h-9 gap-1.5 px-4 text-[14px]">
                      <Download aria-hidden className="size-4" /> Download
                    </button>
                  </span>
                </div>
                <pre className="max-h-[28rem] overflow-auto bg-code p-5 font-mono text-[13px] leading-relaxed text-navy">
                  <code>{result.llmsTxt}</code>
                </pre>
              </div>
            </div>
            <p className="border-t border-border px-6 py-5 text-[15px] leading-relaxed text-fg-muted md:px-8">
              Save it at the root of your site, as <span className="font-mono text-[14px] text-fg">/llms.txt</span>:{" "}
              <span className="font-mono text-[14px] text-fg">public/</span> in Next.js, Astro, Nuxt and Vite,{" "}
              <span className="font-mono text-[14px] text-fg">static/</span> in SvelteKit. For the whole site and to keep
              it current, run{" "}
              <span className="break-all font-mono text-[14px] text-fg">
                npx septune llms {result.url} --out public/llms.txt
              </span>
              , or check your AI-search readiness with the{" "}
              <Link
                href="/audit"
                className="text-fg underline decoration-ultramarine/40 underline-offset-[6px] transition-colors duration-200 hover:text-ultramarine hover:decoration-ultramarine"
              >
                free audit
              </Link>
              .
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
