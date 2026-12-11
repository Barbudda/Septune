import {
  Map,
  Braces,
  Link2,
  Building2,
  GaugeCircle,
  Bot,
  GitPullRequestArrow,
  ScrollText,
} from "lucide-react";
import { Reveal, RevealGroup, RevealItem } from "@/components/animations/reveal";
import { CrawlerSwarm } from "./dots/crawler-swarm";
import { CauseWeb } from "./dots/cause-web";
import { FlowField } from "./dots/flow-field-layer";
import { RULE_CATALOG } from "@/lib/audit/catalog";
import { CHECKPOINT_LABELS, REGRESSIONS } from "@/lib/seo/regressions";
import { SectionHead } from "./section-head";

/** Shared dot-layer mask: fade the top (headings) and bottom (next section). */
const DOTS_MASK =
  "[mask-image:linear-gradient(to_bottom,transparent,#000_15%,#000_90%,transparent)]";

function SectionShell({
  id,
  title,
  description,
  align = "center",
  dots,
  children,
}: {
  id?: string;
  title: React.ReactNode;
  description?: string;
  align?: "center" | "left";
  dots?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="relative overflow-hidden py-24 md:py-28">
      {dots}
      <div className="container-rf relative z-10">
        <Reveal
          className={
            align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"
          }
        >
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
            {title}
          </h2>
          {description && <p className="mt-4 text-fg-muted">{description}</p>}
        </Reveal>
        <div className="mt-14">{children}</div>
      </div>
    </section>
  );
}

// ── How it works ─────────────────────────────────────────────────
export function HowItWorksSection() {
  const rows = [
    {
      n: "01",
      t: "Before you push: your editor",
      d: "The CLI or the Claude Code plugin audits localhost. Your AI assistant fixes what it finds from the evidence, then compares your version with production.",
    },
    {
      n: "02",
      t: "In the pull request",
      d: "The GitHub Action audits the preview deployment against production, page by page, comments the result on the pull request, and fails it when pages would leave search.",
    },
    {
      n: "03",
      t: "After the merge: production",
      d: "Septune checks the live site on a schedule and alerts you by email, Slack or Discord when something critical changes: a noindex, a failing robots.txt, a page that starts returning errors, a certificate about to expire.",
    },
    {
      n: "04",
      t: "Fix from the evidence",
      d: "Every finding comes with the affected URLs and the files to look at. Mechanical ones come with a ready patch for your framework.",
    },
  ];
  return (
    <SectionShell
      id="how-it-works"
      title="Three checkpoints. One engine."
      description="SEO breaks in the same few places: a template change, a config flag, a CDN rule. Septune checks each moment with the same deterministic engine, so the editor, the pull request and production always agree."
      dots={<CrawlerSwarm variant="howitworks" className={DOTS_MASK} />}
    >
      <div className="mx-auto max-w-3xl divide-y divide-border lg rounded-2xl">
        {rows.map((r) => (
          <Reveal key={r.n}>
            <div className="flex items-start gap-5 p-6">
              <span className="font-mono text-sm text-molten-bright">{r.n}</span>
              <div>
                <h3 className="text-base font-semibold text-fg">{r.t}</h3>
                <p className="mt-1 text-sm text-fg-muted">{r.d}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </SectionShell>
  );
}

// ── Features ─────────────────────────────────────────────────────
export function FeaturesSection() {
  const features = [
    { icon: Map, title: "Crawls like Googlebot", body: "Links first, then every URL your sitemap lists. robots.txt is read and honoured the way Google reads it." },
    { icon: Braces, title: "noindex, wherever it hides", body: "Meta tags and X-Robots-Tag headers, so a CDN rule or a staging flag can't slip through." },
    { icon: Link2, title: "Canonicals and hreflang", body: "Canonicals that point at redirects or errors, hreflang codes Google ignores, missing return links." },
    { icon: ScrollText, title: "Structured data that qualifies", body: "Checks the properties Google requires for rich results, not just that JSON-LD exists." },
    { icon: GaugeCircle, title: "Core Web Vitals of real users", body: "LCP, INP and CLS from Chrome UX Report data, watched from one check to the next." },
    { icon: Bot, title: "Ready for AI search", body: "Which of 21 AI crawlers can reach you, a checked llms.txt, and the signals answer engines quote." },
    { icon: GitPullRequestArrow, title: "A check on every pull request", body: "Preview against production on each push, with the result commented where your team reviews." },
    { icon: Building2, title: "Reports in your name", body: "White-label HTML reports for client sites, and one alert address per client on Studio." },
  ];
  return (
    <SectionShell
      id="features"
      align="left"
      title="Technical SEO, without the spreadsheet"
      description={`${RULE_CATALOG.length} checks for what actually breaks: indexing, canonicals, sitemaps, structured data, speed and AI-search access. Every finding cites its evidence.`}
      dots={<CauseWeb variant="features" className={DOTS_MASK} />}
    >
      <RevealGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((f) => (
          <RevealItem
            key={f.title}
            className="group lg rounded-2xl p-5 transition-colors hover:border-molten/40"
          >
            <f.icon className="size-5 text-cyan" />
            <h3 className="mt-3 text-sm font-semibold text-fg">{f.title}</h3>
            <p className="mt-1.5 text-sm text-fg-muted">{f.body}</p>
          </RevealItem>
        ))}
      </RevealGroup>
    </SectionShell>
  );
}

// ── Frameworks ───────────────────────────────────────────────────
export function FrameworksSection() {
  const fw = [
    { name: "Next.js", note: "Deep support", strong: true },
    { name: "Nuxt", note: "Supported", strong: false },
    { name: "Astro", note: "Supported", strong: false },
    { name: "SvelteKit", note: "Supported", strong: false },
    { name: "Remix", note: "Supported", strong: false },
    { name: "Vite + React", note: "Supported", strong: false },
    { name: "MDX", note: "Content-aware", strong: true },
    { name: "Static", note: "Supported", strong: false },
  ];
  return (
    <SectionShell
      id="frameworks"
      title="It reads your framework's conventions"
      description="Septune knows where metadata lives and how routes are generated in each stack, so its Next.js, Nuxt and Astro SEO fixes look like code you'd have written yourself."
      dots={<FlowField variant="frameworks" className={DOTS_MASK} />}
    >
      <RevealGroup className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {fw.map((f) => (
          <RevealItem
            key={f.name}
            className="flex items-center justify-between lg rounded-2xl px-4 py-3.5"
          >
            <span className="font-medium text-fg">{f.name}</span>
            <span
              className={
                f.strong
                  ? "text-xs font-medium text-signal"
                  : "text-xs text-fg-subtle"
              }
            >
              {f.note}
            </span>
          </RevealItem>
        ))}
      </RevealGroup>
    </SectionShell>
  );
}

// ── Comparison ───────────────────────────────────────────────────
/*
 * La bande navy de /pricing (ADR 0012) : la liste des régressions, chacune
 * avec le premier point de contrôle qui la voit. Même liste et même pastille
 * (.catch-where) que sur l'accueil ; rien n'est écrit ici.
 */
export function ComparisonSection() {
  return (
    <section id="where-caught" aria-labelledby="where-caught-title" className="sec band-navy">
      <div className="container-rf">
        <SectionHead
          id="where-caught-title"
          label="Coverage"
          title="How SEO breaks,"
          soft="and where it's caught."
        >
          Site audits find what is already broken in production, weeks later. Septune stops it in the pull request,
          then keeps watching after the merge.
        </SectionHead>
        <ul className="band-panel mt-14 divide-y divide-border px-6 md:px-8">
          {REGRESSIONS.map((r) => (
            <li
              key={r.what}
              className="flex flex-col gap-3 py-5 md:flex-row md:items-center md:justify-between md:gap-8 md:py-6"
            >
              <div>
                <p className="text-[17px] leading-snug text-fg">{r.what}</p>
                {r.note && <p className="mt-1 text-[15px] text-fg-muted">{r.note}</p>}
              </div>
              <p className="catch-where md:shrink-0" data-at={r.caught}>
                {CHECKPOINT_LABELS[r.caught]}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// Security lives in security-traffic.tsx (scroll-driven "traffic" choreography).
