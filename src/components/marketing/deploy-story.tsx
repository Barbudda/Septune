import type { ReactNode } from "react";
import { CommentBody } from "./deploy-story/markdown";
import { prComment, productionAlert } from "./deploy-story/fixture";

/*
 * « Une pull request, suivie » (audit accueil 2026-12-10, § 4.3) : l'incident
 * du hero suivi d'un bout à l'autre, puis celui que seule la surveillance voit.
 * Trois arrêts, les mêmes que le tableau « où ça casse » (CHECKPOINTS), reliés
 * par un trait : la frise porte l'ordre, d'où ni numéros ni sur-titres.
 *
 * Composant serveur, sans état : tout le texte, artefacts compris, est dans le
 * HTML. Les messages montrés sortent du vrai code (voir deploy-story/fixture.ts).
 * Le scénario reprend your-site.com et la PR #128 de l'ancienne vue PR.
 */

const STOPS = [
  {
    id: "pr",
    title: "The pull request fails before anyone merges.",
    body: "The GitHub Action audits the preview deployment against production, page by page, and posts one comment on the pull request.",
    artifact: <PullRequest />,
  },
  {
    id: "editor",
    title: "Your editor gets the file and the line.",
    body: "The finding reaches Claude Code, Cursor or VS Code over MCP, with its proof. The fix is a patch for your framework.",
    artifact: <EditorFix />,
  },
  {
    id: "production",
    title: "A week later, a CDN rule the pull request never saw.",
    body: "Septune rereads production on your plan's schedule and warns you by email, Slack, Discord or webhook.",
    artifact: <ProductionAlert />,
  },
] as const;

function Dot({ tone }: { tone: "ok" | "bad" }) {
  return <span aria-hidden className={`inline-block size-[7px] shrink-0 rounded-full ${tone === "ok" ? "bg-signal" : "bg-danger"}`} />;
}

/** Surface commune des artefacts : la carte claire sur le papier, un filet, pas d'ombre. */
function Card({ children, label }: { children: ReactNode; label: string }) {
  return (
    <figure className="relative">
      <div className="overflow-hidden rounded-xl border border-border bg-surface text-fg">{children}</div>
      <figcaption className="mt-2.5 font-mono text-[11.5px] text-fg-subtle">{label}</figcaption>
    </figure>
  );
}

function PullRequest() {
  const comment = prComment();
  return (
    <Card label="github.com/your-org/your-site/pull/128">
      <div className="border-b border-border px-4 py-3.5 sm:px-5">
        <p className="text-[15px] font-semibold text-fg">
          Redesign the pricing page <span className="font-normal text-fg-subtle">#128</span>
        </p>
        <p className="mt-1 font-mono text-[11.5px] text-fg-muted">feat/pricing-v2 into main</p>
      </div>
      <ul className="border-b border-border font-mono text-[12px]">
        <li className="flex items-center gap-2.5 border-b border-border-soft px-4 py-2.5 sm:px-5">
          <Dot tone="ok" />
          <span className="text-fg">Preview deployment</span>
          <span className="ml-auto text-fg-subtle">ready</span>
        </li>
        <li className="flex items-center gap-2.5 px-4 py-2.5 sm:px-5">
          <Dot tone="bad" />
          <span className="font-semibold text-fg">Septune SEO check</span>
          <span className="ml-auto font-semibold text-danger">failing</span>
        </li>
      </ul>
      <div className="px-4 py-4 sm:px-5">
        <p className="mb-3 font-mono text-[11.5px] text-fg-subtle">github-actions commented</p>
        <CommentBody {...comment} />
      </div>
      <div className="flex items-center gap-3 border-t border-border bg-bg-soft px-4 py-3 sm:px-5">
        <span className="inline-flex h-7.5 shrink-0 items-center rounded-md bg-navy/10 px-3 text-[12.5px] font-semibold whitespace-nowrap text-fg-subtle">
          Merge pull request
        </span>
        <span className="font-mono text-[11.5px] text-fg-muted">a required check failed</span>
      </div>
    </Card>
  );
}

function EditorFix() {
  return (
    <div className="space-y-4">
      <figure className="relative">
        <pre className="overflow-x-auto rounded-xl border border-border bg-bg-soft px-4 py-4 font-mono text-[12.5px] leading-[1.75] text-fg sm:px-5">
          <code>
            {"export const metadata = {\n  title: \"Pricing\",\n"}
            <span className="relative -mx-4 block bg-danger/10 px-4 text-danger line-through decoration-danger/60 sm:-mx-5 sm:px-5">
              <span aria-hidden className="absolute left-1.5 no-underline sm:left-2">
                -
              </span>
              <span className="sr-only">Removed line: </span>
              {"  robots: { index: false },"}
            </span>
            {"};"}
          </code>
        </pre>
        <figcaption className="mt-2.5 font-mono text-[11.5px] text-fg-subtle">app/pricing/page.tsx</figcaption>
      </figure>
      <p className="flex items-center gap-2.5 rounded-xl border border-border bg-surface px-4 py-3 font-mono text-[12px] sm:px-5">
        <Dot tone="ok" />
        <span className="font-semibold text-fg">Septune SEO check</span>
        <span className="ml-auto font-semibold text-signal">passing</span>
      </p>
    </div>
  );
}

function ProductionAlert() {
  const { subject, text } = productionAlert();
  return (
    <Card label="Alert, as Septune sends it to a Slack webhook">
      <div className="px-4 py-4 sm:px-5">
        <p className="text-[13.5px] font-semibold leading-snug text-fg [overflow-wrap:anywhere]">{subject}</p>
        <p className="mt-2 font-mono text-[12px] leading-relaxed whitespace-pre-wrap text-fg-muted [overflow-wrap:anywhere]">{text}</p>
      </div>
    </Card>
  );
}

export function DeployStory() {
  return (
    <div className="container-rf">
      <h2 id="deploy-story-title" className="step-title max-w-[18ch]">
        One pull request, followed.
      </h2>
      <ol className="mt-14 lg:mt-20" aria-labelledby="deploy-story-title">
        {STOPS.map((s, i) => (
          <li key={s.id} className="relative pb-20 pl-9 last:pb-0 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:pb-28 lg:pl-12">
            {/* Le trait : un segment par arrêt, du repère jusqu'au suivant. */}
            {i < STOPS.length - 1 && <span aria-hidden className="absolute top-3 bottom-0 left-[6px] w-px bg-ultramarine/35" />}
            <span aria-hidden className="absolute top-[0.55rem] left-0 size-[13px] rounded-full border-2 border-ultramarine bg-bg" />
            <div className="lg:pt-0.5">
              <h3 className="font-display text-[clamp(1.6rem,2.4vw,2.25rem)] leading-[1.1] font-medium tracking-[-0.015em] text-balance text-fg">
                {s.title}
              </h3>
              <p className="mt-4 max-w-[46ch] text-[1.0625rem] leading-[1.65] text-fg-muted">{s.body}</p>
            </div>
            <div className="relative mt-8 max-lg:-ml-9 lg:mt-0">{s.artifact}</div>
          </li>
        ))}
      </ol>
      <p id="security" className="mt-16 max-w-[60ch] border-t border-border pt-6 text-[1.0625rem] leading-relaxed text-fg">
        Septune never writes to your repository and never sees your source code.
      </p>
    </div>
  );
}
