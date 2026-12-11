import type { ReactNode } from "react";
import { productionAlert, productionSummary, prSummary } from "./deploy-story/fixture";
import { SectionHead } from "./section-head";

/*
 * « Une pull request, suivie » (refonte du 2026-12-11, ADR 0012). La même page
 * cassée vue trois fois : dans la PR, dans l'éditeur, en production. Chaque
 * arrêt est une ligne d'un seul grand panneau : un titre, une phrase, et
 * l'interface que l'on recevrait. Plus de Markdown brut ni de bloc de texte
 * mono : les données sortent toujours du moteur (deploy-story/fixture.ts),
 * seule leur mise en forme change.
 *
 * Composant serveur, sans état : tout le texte est dans le HTML.
 */

function Dot({ tone }: { tone: "ok" | "bad" }) {
  return <span aria-hidden className={`inline-block size-2 shrink-0 rounded-full ${tone === "ok" ? "bg-signal" : "bg-danger"}`} />;
}

function Critical() {
  return <span className="shrink-0 rounded-full bg-danger/10 px-2 py-0.5 text-[12px] font-semibold text-danger">critical</span>;
}

function PullRequest() {
  const pr = prSummary();
  const critical = pr.changes.filter((c) => c.level === "critical");
  return (
    <div className="mock">
      <div className="border-b border-border px-5 py-4">
        <p className="text-[16px] font-semibold">
          Redesign the pricing page <span className="font-normal text-fg-subtle">#128</span>
        </p>
        <p className="mt-1 text-[13px] text-fg-muted">feat/pricing-v2 into main</p>
      </div>
      <ul className="border-b border-border text-[14px]">
        <li className="flex items-center gap-3 border-b border-border-soft px-5 py-3">
          <Dot tone="ok" />
          Preview deployment
          <span className="ml-auto text-fg-subtle">ready</span>
        </li>
        <li className="flex items-center gap-3 px-5 py-3">
          <Dot tone="bad" />
          <span className="font-semibold">Septune SEO check</span>
          <span className="ml-auto font-semibold text-danger">failing</span>
        </li>
      </ul>
      <div className="space-y-3 px-5 py-4">
        <p className="text-[14px] text-fg-muted">
          Score <span className="font-semibold text-fg tabular-nums">{pr.from}</span> to{" "}
          <span className="font-semibold text-danger tabular-nums">{pr.to}</span> against production
        </p>
        {critical.map((c) => (
          <p key={c.title} className="flex items-start gap-3 text-[14px] leading-snug">
            <Critical />
            <span>{c.title}</span>
          </p>
        ))}
      </div>
      <div className="flex items-center gap-3 border-t border-border bg-paper px-5 py-3">
        <span className="inline-flex h-8 shrink-0 items-center rounded-lg bg-navy/10 px-3 text-[13px] font-semibold text-fg-subtle">
          Merge pull request
        </span>
        <span className="text-[13px] text-fg-muted">blocked by a required check</span>
      </div>
    </div>
  );
}

function EditorFix() {
  return (
    <div className="mock">
      <div className="flex items-center gap-2 border-b border-border bg-paper px-5 py-2.5">
        <span className="font-mono text-[12.5px] text-fg-muted">app/pricing/page.tsx</span>
      </div>
      <pre className="overflow-x-auto px-5 py-4 font-mono text-[13px] leading-[1.8]">
        <code>
          {"export const metadata = {\n  title: \"Pricing\",\n"}
          <span className="-mx-5 block bg-danger/10 px-5 text-danger line-through decoration-danger/60">
            <span className="sr-only">Removed line: </span>
            {"  robots: { index: false },"}
          </span>
          {"};"}
        </code>
      </pre>
      <p className="flex items-center gap-3 border-t border-border px-5 py-3 text-[14px]">
        <Dot tone="ok" />
        <span className="font-semibold">Septune SEO check</span>
        <span className="ml-auto font-semibold text-signal">passing</span>
      </p>
    </div>
  );
}

function ProductionAlert() {
  const { subject } = productionAlert();
  const d = productionSummary();
  return (
    <div className="mock px-5 py-5">
      <div className="flex gap-3">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-navy text-[15px] font-semibold text-white">
          S
        </span>
        <div className="min-w-0">
          <p className="text-[14px]">
            <span className="font-semibold">Septune</span>{" "}
            <span className="rounded bg-paper px-1 text-[11px] font-semibold text-fg-muted">APP</span>{" "}
            <span className="text-[12.5px] text-fg-subtle">#seo-alerts</span>
          </p>
          <p className="mt-1.5 text-[14px] font-semibold leading-snug [overflow-wrap:anywhere]">{subject}</p>
          <ul className="mt-3 space-y-2">
            {d.changes.map((c) => (
              <li key={c.title} className="flex items-start gap-3 text-[14px] leading-snug">
                {c.level === "critical" ? <Critical /> : null}
                <span className="[overflow-wrap:anywhere]">{c.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

const STOPS: { id: string; title: string; body: string; artifact: ReactNode }[] = [
  {
    id: "pr",
    title: "The pull request fails before anyone merges.",
    body: "The GitHub Action reads the preview deployment, compares it with production page by page, and blocks the merge.",
    artifact: <PullRequest />,
  },
  {
    id: "editor",
    title: "Your editor gets the file and the line.",
    body: "Claude Code, Cursor or VS Code receive the finding over MCP. You fix one line, the check turns green.",
    artifact: <EditorFix />,
  },
  {
    id: "production",
    title: "A week later, a CDN rule breaks it again.",
    body: "No pull request saw that one. Septune rereads production on a schedule and tells you on Slack, Discord, email or webhook.",
    artifact: <ProductionAlert />,
  },
];

export function DeployStory() {
  return (
    <div className="container-rf">
      <SectionHead id="deploy-story-title" label="How it works" title="One broken page," soft="caught three times.">
        A pricing redesign ships with a noindex tag. Here is what you would see, at each step, from the same engine.
      </SectionHead>
      <ol className="panel mt-14 overflow-hidden md:mt-16" aria-labelledby="deploy-story-title">
        {STOPS.map((s, i) => (
          <li
            key={s.id}
            className="grid gap-8 border-border p-6 not-first:border-t md:p-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-16 lg:p-14"
          >
            <div>
              <span aria-hidden className="step-dot">
                {i + 1}
              </span>
              <h3 className="mt-5 text-[1.625rem] leading-[1.15] font-semibold tracking-[-0.015em] text-balance text-fg md:text-[1.875rem]">
                {s.title}
              </h3>
              <p className="mt-3 max-w-[42ch] text-[1.0625rem] leading-[1.6] text-fg-muted">{s.body}</p>
            </div>
            <div className="min-w-0">{s.artifact}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}
