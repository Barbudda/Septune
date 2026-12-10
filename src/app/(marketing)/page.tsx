import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ForgeField } from "@/components/marketing/forge/forge-field";
import { Letters, plain } from "@/components/marketing/forge/letters";
import { Reveal } from "@/components/marketing/forge/reveal";
import { InlineView, StoryPanel } from "@/components/marketing/product-views";
import { VIEW_LABELS, type View } from "@/components/marketing/views";
import { OwnReport } from "@/components/marketing/own-report";
import { CONTACT_EMAIL } from "@/components/marketing/site-footer";
import { TourVideo } from "@/components/marketing/tour-video";
import { FAQS } from "@/components/marketing/faq";
import { JsonLd } from "@/components/seo/json-ld";
import { faqPageSchema } from "@/lib/seo/schema";
import { RULE_CATALOG } from "@/lib/audit/catalog";
import { BILLING_NOTE, PRICING_TIERS } from "@/lib/pricing";
import { FRAMEWORK_PAGES } from "@/lib/seo/content";
import { CHECKPOINTS, CHECKPOINT_LABELS, CHECKPOINT_SHORT, REGRESSIONS } from "@/lib/seo/regressions";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const CHECKS = RULE_CATALOG.length;
const PRO_PRICE = PRICING_TIERS.find((t) => t.id === "pro")?.priceMonthly;

/*
 * One blue stage, one figure at a time. The hero is the first stage; below
 * it the panel stays beside the text (a card above each step on small
 * screens) and the figure turns into the next one in place, on a clock
 * (forge/forge-field.tsx). Text never sits on a figure: the canvas is masked
 * to the [data-forge-region] stages.
 */

// Families of checks, counted from the catalog so the page never drifts from it.
const FAMILY_NAMES: Record<string, string> = {
  indexing: "indexing",
  performance: "performance",
  metadata: "metadata",
  structure: "structure",
  "internal-linking": "internal linking",
  images: "images",
  framework: "framework",
  schema: "structured data",
};
const FAMILIES = Object.entries(
  RULE_CATALOG.reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.category]: (acc[r.category] ?? 0) + 1 }), {}),
).sort((a, b) => b[1] - a[1]);

const HERO = [{ text: "Ship fast." }, { text: "Stay indexed.", em: true, br: true }];

const TEXT_LINK =
  "font-mono text-[13px] text-fg underline decoration-ultramarine/40 underline-offset-[6px] transition-colors duration-200 hover:text-ultramarine hover:decoration-ultramarine";

/*
 * Le problème, dit par des incidents (audit du 2026-11-17) : l'ancienne zone
 * d'impact répétait mot pour mot les cinq étapes qui la suivent. Ici chaque
 * ligne est une régression que le moteur détecte vraiment, posée sur le trajet
 * d'un déploiement (éditeur, pull request, production) au point qui la voit
 * en premier. Le visiteur comprend d'un coup d'œil le différenciateur : un
 * moniteur de production ne voit que la dernière colonne.
 */
const IMPACT_TITLE = [{ text: "Every deploy can cost you traffic." }, { text: "Septune catches it first.", em: true }];

/*
 * Face aux alternatives (recherche concurrentielle du 2026-11-17, sources
 * vendeurs : seoradar.com/pricing, littlewarden.com/pricing, lumar.io/platform/protect,
 * screamingfrog.co.uk). On décrit ce que chaque famille fait, jamais un défaut
 * qu'on ne peut pas sourcer, et chaque ligne renvoie à la comparaison détaillée
 * quand elle existe. Ligne « Pull-request checkers » ajoutée le 2026-12-10 après
 * lecture des README de sitemend et relay-seo-check (GitHub) : ils font échouer une
 * PR, aucun ne documente de surveillance de production. Pas de page /vs pour eux.
 */
const ALTERNATIVES: { kind: string; examples: string; when: string; gap: string; href?: string }[] = [
  {
    kind: "Pull-request checkers",
    examples: "sitemend, Relay",
    when: "on the pull request",
    gap: "Free GitHub Actions that fail a pull request on a stray noindex or a lost canonical. None of the ones we read says it watches production after the merge.",
  },
  {
    kind: "Production monitors",
    examples: "Little Warden, Ahrefs Always-on Audit",
    when: "after the deploy",
    gap: "They watch the live site on a schedule. The regression is already in production when the alert arrives.",
    href: "/vs/little-warden",
  },
  {
    kind: "Desktop crawlers",
    examples: "Screaming Frog, Sitebulb",
    when: "when someone runs one",
    gap: "Deep audits you start by hand. A regression that ships stays live until someone runs the next one.",
    href: "/vs/screaming-frog",
  },
  {
    kind: "Enterprise SEO QA",
    examples: "Lumar Protect, SEORadar",
    when: "before the deploy",
    gap: "They do test staging, on top plans or through a sales call, sized for large SEO teams.",
    href: "/vs/seo-radar",
  },
];

const AUDIENCES = [
  {
    who: "Developer teams that ship daily",
    body: "Next.js, Nuxt, Astro, SvelteKit or Vite sites with preview deploys. The pull-request check, the CLI and the editor tools are free. You pay for Septune watching production.",
    plan: "Free, then Pro",
  },
  {
    who: "Freelancers and small agencies",
    body: "Studio watches up to 25 client sites, each with its own alert address and webhook, and the CLI writes white-label HTML reports. Not there yet: client dashboards, shared report links, team seats.",
    plan: "Studio",
  },
];

const WORKS_WITH = ["Next.js", "Nuxt", "Astro", "SvelteKit", "Vite + React", "GitHub Actions", "Claude Code", "Cursor", "VS Code", "Windsurf", "Slack", "Discord"];

type StepCopy = { view: View; n: string; title: { text: string; em?: boolean }[] };

/**
 * One feature per step: its name, a line that says why it matters, then its
 * own content. Beside it on large screens the panel shows the feature in use
 * (product-views.tsx); on small screens that window sits under the text.
 */
function StepBlock({ copy, children }: { copy: StepCopy; children: React.ReactNode }) {
  const id = `${copy.view}-title`;
  return (
    <article id={copy.view} data-story-step={copy.view} aria-labelledby={id} className="step-block container-rf">
      <div className="step-text">
        <p className="step-label" data-reveal>
          <span className="step-num">{copy.n}</span>
          {VIEW_LABELS[copy.view]}
        </p>
        <h2 id={id} aria-label={plain(copy.title)} data-reveal className="step-title [--d:60]">
          <Letters parts={copy.title} />
        </h2>
        {children}
        <InlineView view={copy.view} />
      </div>
    </article>
  );
}

/* Headlines are the sentence a founder would repeat; the body says how. */
const STEPS: Record<View, StepCopy> = {
  crawl: { view: "crawl", n: "01", title: [{ text: "If Googlebot can't reach it," }, { text: "it doesn't exist.", em: true }] },
  pr: { view: "pr", n: "02", title: [{ text: "The merge that drops pages" }, { text: "never ships.", em: true }] },
  fix: { view: "fix", n: "03", title: [{ text: "Your AI editor gets the proof." }, { text: "You get the fix.", em: true }] },
  monitor: { view: "monitor", n: "04", title: [{ text: "Rankings fade slowly." }, { text: "Pages vanish overnight.", em: true }] },
  ai: { view: "ai", n: "05", title: [{ text: "ChatGPT can't cite" }, { text: "what it can't read.", em: true }] },
};

export default function LandingPage() {
  return (
    <>
      <JsonLd data={faqPageSchema(FAQS)} />
      <ForgeField />
      <Reveal />

      {/* ── Hero: the first stage. The galaxy on its horizon, the words below it ── */}
      <section data-forge-step="hero" data-forge-region data-nav-hero aria-labelledby="hero-title" className="hero relative overflow-hidden">
        {/* The sky: one gradient field, also behind the steps' panel and the last call. */}
        <div aria-hidden className="sky-field" />
        {/* The galaxy's box: centred on the horizon, wider than the screen. The
            words stand in clearings (data-forge-hole) where it is dimmed. */}
        <div aria-hidden data-forge-stage="hero" className="hero-stage" />
        {/* Proof before atmosphere: the real report, one click away. */}
        <Link href="#report" data-forge-hole className="hero-proof">
          <span className="report-score report-score-sm" style={{ "--score": 100 } as React.CSSProperties}>
            <span className="text-[15px] font-semibold text-navy">100</span>
          </span>
          <span>
            <span className="block text-[14px] font-medium text-navy">septune.dev, audited by Septune</span>
            <span className="mt-0.5 block font-mono text-[12px] text-navy/70">94 pages in 9 s · see the report</span>
          </span>
        </Link>
        <div className="hero-words container-rf relative z-10 flex min-h-[100svh] flex-col justify-end pt-[76px] pb-10 lg:pb-14">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-end lg:gap-14">
            <div data-forge-hole>
              <h1 id="hero-title" aria-label={plain(HERO)} className="hero-title">
                <Letters parts={HERO} />
              </h1>
            </div>
            <div data-forge-hole className="lg:pb-2">
              <p className="text-lg leading-relaxed text-on-blue md:text-xl">
                One template change can put noindex on your pricing page. Septune fails that pull request, then keeps
                checking production after the merge.
              </p>
              <form action="/audit" method="get" className="mt-7">
                <label htmlFor="hero-url" className="sr-only">
                  Your site&apos;s URL
                </label>
                <div className="url-field">
                  <input
                    id="hero-url"
                    name="url"
                    type="text"
                    inputMode="url"
                    autoComplete="url"
                    spellCheck={false}
                    required
                    placeholder="your-site.com"
                    className="min-w-0 flex-1 bg-transparent font-mono text-[15px] text-navy placeholder:text-navy/70 focus:outline-none"
                  />
                  <button type="submit" className="btn-lime h-11 shrink-0 px-6">
                    Check my site
                  </button>
                </div>
              </form>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                <p className="font-mono text-[13px] text-on-blue-muted">
                  3 pages, no signup
                </p>
                <TourVideo className="tour-on-blue" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── What it does for the project: outcomes first, the tool second ── */}
      <section id="what-it-does" aria-labelledby="impact-title" className="relative z-10 py-24 md:py-32">
        <div className="container-rf grid gap-12 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="step-label" data-reveal>
              The problem
            </p>
            <h2 id="impact-title" aria-label={plain(IMPACT_TITLE)} data-reveal className="step-title [--d:60]">
              <Letters parts={IMPACT_TITLE} />
            </h2>
            <p data-reveal className="step-body [--d:140]">
              SEO rarely breaks on purpose. It breaks in a template, a config file or a CDN rule, and nobody notices
              until traffic drops. Septune reads your site the way Google does at the three moments it can break, and
              stops each regression at the first one that sees it.
            </p>
            <ul data-reveal className="mt-7 flex flex-wrap gap-1.5 [--d:220]" aria-label="Where it runs">
              {WORKS_WITH.map((t) => (
                <li key={t} className="chip">
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p aria-hidden className="caught-head">
              <span>what happened</span>
              <span className="caught-head-stops">
                {CHECKPOINTS.map((c) => (
                  <span key={c}>{CHECKPOINT_SHORT[c]}</span>
                ))}
              </span>
            </p>
            <ol className="caught-list">
              {REGRESSIONS.map((r, i) => (
                <li key={r.what} data-reveal style={{ "--d": 80 + i * 50 } as React.CSSProperties}>
                  <p className="caught-what">
                    {r.what}
                    <span className="sr-only">: caught {CHECKPOINT_LABELS[r.caught].toLowerCase()}.</span>
                  </p>
                  <span aria-hidden className="caught-track">
                    {CHECKPOINTS.map((c) => (
                      <span key={c} className="caught-stop" data-on={c === r.caught || undefined}>
                        <i />
                        <span className="caught-stop-label">{CHECKPOINT_SHORT[c]}</span>
                      </span>
                    ))}
                  </span>
                  {r.note && <p className="caught-note">{r.note}</p>}
                </li>
              ))}
            </ol>
            <p data-reveal className="mt-6 max-w-xl text-sm leading-relaxed text-fg-muted">
              A tool that only reads production sees the last column. Septune runs in all three, with the same engine
              and the same {CHECKS} checks.
            </p>
          </div>
        </div>
      </section>

      {/* ── Five features: the text on paper, the feature in use in the panel beside it ── */}
      <section id="how-it-works" aria-label="What Septune does" className="story relative">
        <div className="story-stage max-lg:hidden">
          <div className="story-stage-grid container-rf">
            <div className="stage-spacer" />
            <StoryPanel />
          </div>
        </div>

        <div className="story-steps">
          <StepBlock copy={STEPS.crawl}>
            <p data-reveal className="step-body [--d:160]">
              Septune follows your links, your sitemap and your robots.txt by Google&apos;s rules, then runs {CHECKS}{" "}
              checks on every page it reaches. Each finding comes with its proof.
            </p>
            <ul id="features" data-reveal className="mt-7 flex flex-wrap gap-1.5 [--d:260]" aria-label="What the checks cover">
              {FAMILIES.map(([cat, n]) => (
                <li key={cat} className="chip">
                  {FAMILY_NAMES[cat] ?? cat} <span className="text-fg-subtle tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
            <p data-reveal className="mt-6 [--d:340]">
              <Link href="/docs" className={TEXT_LINK}>
                read every check
              </Link>
            </p>
          </StepBlock>

          <StepBlock copy={STEPS.pr}>
            <p data-reveal className="step-body [--d:160]">
              On every pull request, the GitHub Action audits the preview against production, page by page. A page
              that would leave Google fails the check, before anyone merges.
            </p>
            <ol data-reveal className="points mt-7 [--d:260]">
              <li>
                <span>before the push</span>The CLI or the Claude Code plugin audits localhost.
              </li>
              <li>
                <span>in the pull request</span>Preview against production, one comment, one check.
              </li>
              <li>
                <span>after the merge</span>Production, on a schedule.
              </li>
            </ol>
          </StepBlock>

          <StepBlock copy={STEPS.fix}>
            <p data-reveal className="step-body [--d:160]">
              Findings reach Claude Code, Cursor, VS Code or Windsurf over MCP, with the URLs, the evidence and the file
              to change. Mechanical fixes come as a ready patch for your framework.
            </p>
            <ul data-reveal className="mt-7 flex flex-wrap gap-x-5 gap-y-2 [--d:260]" aria-label="Framework guides">
              {FRAMEWORK_PAGES.map((fw) => (
                <li key={fw.slug}>
                  <Link href={`/frameworks/${fw.slug}`} className={TEXT_LINK}>
                    {fw.name}
                  </Link>
                </li>
              ))}
            </ul>
            <p id="security" data-reveal className="mt-6 text-sm leading-relaxed text-fg-muted [--d:340]">
              Septune reads your pages like any crawler. It never writes to your repository and never sees your source
              code or secrets.{" "}
              <Link href="/docs/agent" className={TEXT_LINK}>
                connect your editor
              </Link>
            </p>
          </StepBlock>

          <StepBlock copy={STEPS.monitor}>
            <p data-reveal className="step-body [--d:160]">
              Septune re-reads production on a schedule and tells you the day something breaks, by email, Slack,
              Discord or webhook. One site is free, no card.
            </p>
            <ul className="mt-7 space-y-2.5">
              {PRICING_TIERS.map((tier, i) => (
                <li
                  key={tier.id}
                  data-reveal
                  data-tier={i}
                  className="ui-card plan"
                  style={{ "--d": 240 + i * 80 } as React.CSSProperties}
                >
                  <div>
                    <p className="flex items-baseline gap-2">
                      <span className="font-display text-2xl text-fg">{tier.name}</span>
                      <span className="font-mono text-[13px] text-fg-muted">€{tier.priceMonthly}/month</span>
                    </p>
                    <p className="mt-0.5 font-mono text-[12.5px] text-fg-subtle">
                      {tier.limits.sites} {tier.limits.sites === 1 ? "site" : "sites"}, checked {tier.limits.frequency}
                    </p>
                  </div>
                  <Link href={tier.ctaHref} className={TEXT_LINK}>
                    {tier.cta.toLowerCase()}
                  </Link>
                </li>
              ))}
            </ul>
            <p data-reveal className="mt-4 text-sm leading-relaxed text-fg-subtle [--d:500]">
              {BILLING_NOTE}
            </p>
          </StepBlock>

          <StepBlock copy={STEPS.ai}>
            <p data-reveal className="step-body [--d:160]">
              Most AI crawlers don&apos;t run JavaScript. Septune checks which of 21 crawlers your robots.txt lets in,
              from Googlebot to OAI-SearchBot, and how much of each page they can actually read.
            </p>
            <p data-reveal className="mt-6 [--d:260]">
              <Link href="/ai-crawlers" className={TEXT_LINK}>
                the crawlers behind AI answers
              </Link>
            </p>
          </StepBlock>
        </div>
      </section>

      {/* ── Pourquoi Septune plutôt qu'un autre outil, et pour qui ── */}
      <section id="why" aria-labelledby="why-title" className="relative z-10 border-t border-border py-24 md:py-32">
        <div className="container-rf">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,30rem)_1fr] lg:items-end lg:gap-16">
            <div>
              <p className="step-label" data-reveal>
                Why Septune
              </p>
              <h2
                id="why-title"
                aria-label="Most SEO tools look after the deploy. Septune looks before it."
                data-reveal
                className="step-title [--d:60]"
              >
                <Letters parts={[{ text: "Most SEO tools look after the deploy." }, { text: "Septune looks before it.", em: true }]} />
              </h2>
            </div>
            <p data-reveal className="step-body lg:pb-2 [--d:140]">
              Then it keeps watching after the merge. Here is where each kind of tool steps in, and where Septune fits.
            </p>
          </div>

          <div className="alt-table mt-12" role="table" aria-label="How Septune compares with other kinds of SEO tools">
            <div role="row" className="alt-row alt-row--head">
              <span role="columnheader">Kind of tool</span>
              <span role="columnheader">When it looks</span>
              <span role="columnheader">What that means</span>
            </div>
            {ALTERNATIVES.map((a, i) => (
              <div key={a.kind} role="row" data-reveal className="alt-row" style={{ "--d": 80 + i * 60 } as React.CSSProperties}>
                <span role="cell">
                  <span className="alt-kind">{a.kind}</span>
                  <span className="alt-examples">{a.examples}</span>
                </span>
                <span role="cell" className="alt-when">
                  {a.when}
                </span>
                <span role="cell" className="alt-gap">
                  {a.gap}
                  {a.href && (
                    <>
                      {" "}
                      <Link href={a.href} className={TEXT_LINK}>
                        compare
                      </Link>
                    </>
                  )}
                </span>
              </div>
            ))}
            <div role="row" data-reveal className="alt-row alt-row--us [--d:280]">
              <span role="cell">
                <span className="alt-kind">Septune</span>
                <span className="alt-examples">CLI, GitHub Action, MCP, hosted monitoring</span>
              </span>
              <span role="cell" className="alt-when">
                before the merge, and after it
              </span>
              <span role="cell" className="alt-gap">
                The pull request that would drop pages fails, then production is read on a schedule. The CLI and the
                Action are free and open source; monitoring starts at €{PRO_PRICE}/month.
              </span>
            </div>
          </div>

          <div className="mt-20 grid gap-6 md:grid-cols-2">
            {AUDIENCES.map((a, i) => (
              <article
                key={a.who}
                data-reveal
                className="audience"
                style={{ "--d": 80 + i * 80 } as React.CSSProperties}
                aria-labelledby={`aud-${i}`}
              >
                <p className="font-mono text-[12.5px] text-ultramarine">{i === 0 ? "built for" : "also for"}</p>
                <h3 id={`aud-${i}`} className="impact-outcome mt-2">
                  {a.who}
                </h3>
                <p className="mt-4 text-base leading-relaxed text-fg-muted">{a.body}</p>
                <p className="mt-6 font-mono text-[12.5px] text-fg-subtle">plan · {a.plan}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── The product, with real output: Septune's report on this site ── */}
      <section id="report" aria-labelledby="report-title" className="relative z-10 py-24 md:py-32">
        <div className="container-rf">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,30rem)_1fr] lg:items-end lg:gap-16">
            <div>
              <p className="step-label" data-reveal>
                A real report
              </p>
              <h2 id="report-title" aria-label="We ran Septune on this site." data-reveal className="step-title [--d:60]">
                <Letters parts={[{ text: "We ran Septune" }, { text: "on this site.", em: true }]} />
              </h2>
            </div>
            <p data-reveal className="step-body lg:pb-2 [--d:140]">
              94 pages in 9 seconds, on 2 November 2026. The run is shown as it came out, including its one note.
            </p>
          </div>
          <div data-reveal className="mt-12 [--d:220]">
            <OwnReport />
          </div>
        </div>
      </section>

      {/* ── Questions: plain text, nothing waits ── */}
      <section id="faq" aria-labelledby="faq-title" className="relative z-10 border-t border-border py-24 md:py-32">
        <div className="container-rf grid gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="step-label">Questions</p>
            <h2 id="faq-title" className="step-title">
              What people ask <em>before they try it.</em>
            </h2>
            <p className="mt-6 text-base leading-relaxed text-fg-muted">
              Something not covered here? Write to{" "}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-fg underline decoration-fg/30 underline-offset-4 transition-colors duration-200 hover:decoration-ultramarine"
              >
                {CONTACT_EMAIL}
              </a>
              , or audit your own site and read what Septune reports.
            </p>
          </div>
          <div className="border-t border-border">
            {FAQS.map((item) => (
              <details key={item.q} className="group border-b border-border">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 text-left text-base text-fg transition-colors duration-200 hover:text-ultramarine [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <Plus aria-hidden className="mt-1 size-4 shrink-0 text-ultramarine transition-transform duration-200 group-open:rotate-45" />
                </summary>
                <p className="max-w-2xl pb-6 text-sm leading-relaxed text-fg-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Last call, on the blue again ── */}
      <section aria-labelledby="cta-title" className="cta-band relative z-10 overflow-hidden">
        <div aria-hidden className="sky-field sky-field--dawn" />
        <div className="container-rf relative grid gap-8 py-20 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-end lg:gap-16">
          <h2 id="cta-title" className="cta-title">
            Know what Google sees <em>before your next deploy.</em>
          </h2>
          <form action="/audit" method="get">
            <label htmlFor="cta-url" className="sr-only">
              Your site&apos;s URL
            </label>
            <div className="url-field">
              <input
                id="cta-url"
                name="url"
                type="text"
                inputMode="url"
                autoComplete="url"
                spellCheck={false}
                required
                placeholder="your-site.com"
                className="min-w-0 flex-1 bg-transparent font-mono text-[15px] text-navy placeholder:text-navy/70 focus:outline-none"
              />
              <button type="submit" className="btn-lime h-11 shrink-0 px-6">
                Audit free
              </button>
            </div>
            <p className="mt-4 font-mono text-[13px] text-on-blue-muted">no signup · 3 pages free</p>
          </form>
        </div>
      </section>
    </>
  );
}
