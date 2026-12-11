import type { Metadata } from "next";
import Link from "next/link";
import { ForgeField } from "@/components/marketing/forge/forge-field";
import { Letters, plain } from "@/components/marketing/forge/letters";
import { DeployStory } from "@/components/marketing/deploy-story";
import { OwnReport } from "@/components/marketing/own-report";
import { CONTACT_EMAIL } from "@/components/marketing/site-footer";
import { TourVideo } from "@/components/marketing/tour-video";
import { FAQS } from "@/components/marketing/faq";
import { JsonLd } from "@/components/seo/json-ld";
import { faqPageSchema } from "@/lib/seo/schema";
import { RULE_CATALOG } from "@/lib/audit/catalog";
import { PRICING_TIERS } from "@/lib/pricing";
import { CHECKPOINT_LABELS, REGRESSIONS } from "@/lib/seo/regressions";
import { SectionHead } from "@/components/marketing/section-head";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const CHECKS = RULE_CATALOG.length;

/*
 * La ligne de prix du dernier appel (audit anti-slop du 2026-12-10, § 4.1) :
 * l'accueil n'a plus de section tarifs, tout vient de PRICING_TIERS pour que
 * la page ne dérive jamais de /pricing.
 */
const FREE_TIER = PRICING_TIERS.find((t) => t.priceMonthly === 0);
const FROM_PRICE = Math.min(...PRICING_TIERS.filter((t) => t.priceMonthly > 0).map((t) => t.priceMonthly));

/*
 * Une seule scène, le hero : la galaxie sur son horizon, les mots dessous
 * (forge/forge-field.tsx, canevas masqué à [data-forge-region]). Sous le hero
 * le texte est sur papier et déjà là : ni lettres qui tombent, ni blocs qui
 * entrent un par un (audit du 2026-12-10, § 2.9).
 */
const HERO = [{ text: "Ship fast." }, { text: "Stay indexed.", em: true, br: true }];

/*
 * Les trois engagements sous la phrase d'ouverture : un fait, puis la phrase
 * qui le prouve (pas de chiffre nu). Les limites viennent de PRICING_TIERS.
 */
const PROMISES = [
  { title: "Read-only", body: "Septune never writes to your repository and never sees your source code." },
  {
    title: "Free to start",
    body: FREE_TIER
      ? `Audit 3 pages without signing up. The free plan watches ${FREE_TIER.limits.sites} site, checked ${FREE_TIER.limits.frequency}.`
      : "Audit 3 pages without signing up.",
  },
  { title: "One engine everywhere", body: `The CLI, the GitHub Action, the MCP server and the monitor run the same ${CHECKS} checks.` },
];

/*
 * « Ne nous croyez pas sur parole » : la question posée telle quelle aux
 * assistants, qui lisent le site eux-mêmes. Aucune réponse n'est écrite ici.
 */
const AI_QUESTION = encodeURIComponent(
  "What is Septune (septune.dev)? Is it a good tool to catch SEO regressions before a deploy?"
);
const ASK_AI = [
  { name: "ChatGPT", href: `https://chatgpt.com/?q=${AI_QUESTION}` },
  { name: "Claude", href: `https://claude.ai/new?q=${AI_QUESTION}` },
  { name: "Perplexity", href: `https://www.perplexity.ai/search?q=${AI_QUESTION}` },
];

const TEXT_LINK =
  "text-[15px] text-fg underline decoration-ultramarine/40 underline-offset-[6px] transition-colors duration-200 hover:text-ultramarine hover:decoration-ultramarine";

export default function LandingPage() {
  return (
    <>
      <JsonLd data={faqPageSchema(FAQS)} />
      <ForgeField />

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
          <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-end lg:gap-14">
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

      {/* ── Ce que fait Septune, en une phrase lue comme un manifeste ── */}
      <section id="what-it-does" aria-labelledby="statement-title" className="sec">
        <div className="container-rf">
          <p className="sec-label">/ What Septune does</p>
          <h2 id="statement-title" className="sec-statement mt-6">
            You ship.<span className="soft"> Septune reads every page the way Google does, before the merge and after it.</span>
          </h2>
          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <p className="max-w-[54ch] text-lg leading-relaxed text-fg-muted">
              It runs {CHECKS} checks on each page: indexing, canonicals, redirects, sitemap, structured data, speed.
              When a change would drop pages from Google, the pull request fails and you get the line to fix.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/audit" className="btn-lime">
                Check my site
              </Link>
              <Link href="#how-it-works" className="btn-ghost">
                See how it works
              </Link>
            </div>
          </div>
          <ul id="security" className="panel mt-14 grid scroll-mt-32 divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
            {PROMISES.map((p) => (
              <li key={p.title} className="p-6 md:p-8">
                <p className="text-[17px] font-semibold text-fg">{p.title}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Une page cassée, vue trois fois : PR, éditeur, production ── */}
      <section id="how-it-works" aria-labelledby="deploy-story-title" className="sec pt-0 md:pt-0">
        <DeployStory />
      </section>

      {/* ── Ce qu'il attrape : la bande navy, seul moment sombre sous le hero ── */}
      <section id="what-it-catches" aria-labelledby="catch-title" className="sec band-navy">
        <div className="container-rf">
          <SectionHead id="catch-title" label="What it catches" title="Eight ways a deploy drops pages." soft="Each caught where it starts.">
            Monitors only see production. Pull-request checkers only see the pull request. Septune runs the same checks
            in your editor, your pull requests and production.
          </SectionHead>
          <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {REGRESSIONS.map((r) => (
              <li key={r.what} className="catch-card">
                <p className="text-[17px] leading-snug text-fg">{r.what}</p>
                <p className="catch-where" data-at={r.caught}>
                  {CHECKPOINT_LABELS[r.caught]}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-10">
            <Link href="/vs" className="btn-ghost">
              Compare with other tools
            </Link>
          </p>
        </div>
      </section>

      {/* ── La preuve : le rapport de Septune sur ce site, tel qu'il est sorti ── */}
      <section id="report" aria-labelledby="report-title" className="sec">
        <div className="container-rf">
          <SectionHead id="report-title" label="A real run" title="We ran Septune on this site." soft="Here is what came out.">
            On 2 November 2026 it read the 94 pages of septune.dev in 9 seconds. The report is shown as it came out,
            including its one note.
          </SectionHead>
          <div className="mt-14">
            <OwnReport />
          </div>
        </div>
      </section>

      {/* ── Questions : une liste ouverte dans un panneau ── */}
      <section id="faq" aria-labelledby="faq-title" className="sec pt-0 md:pt-0">
        <div className="container-rf grid gap-12 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHead id="faq-title" label="Before you start" title="Questions," soft="answered.">
              Something missing? Write to{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className={TEXT_LINK}>
                {CONTACT_EMAIL}
              </a>
              .
            </SectionHead>
            <p className="mt-8 text-[15px] text-fg-muted">Or ask an AI what it thinks of Septune:</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {ASK_AI.map((a) => (
                <li key={a.name}>
                  <a href={a.href} target="_blank" rel="noopener noreferrer" className="btn-ghost h-10 px-4 text-[14px]">
                    {a.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="panel divide-y divide-border px-6 md:px-8">
            {FAQS.map((item) => (
              <details key={item.q} className="faq-item group">
                <summary className="flex cursor-pointer items-center justify-between gap-6 py-5 text-left text-[17px] font-medium text-fg transition-colors duration-200 hover:text-ultramarine">
                  {item.q}
                  <span aria-hidden className="faq-plus text-lg leading-none">
                    +
                  </span>
                </summary>
                <p className="max-w-2xl pb-6 text-[15px] leading-relaxed text-fg-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Dernier appel : le ciel du hero, cadré, pour fermer la page ── */}
      <section aria-labelledby="cta-title" className="relative z-10 pb-16 md:pb-24">
        <div className="container-rf">
          <div className="cta-panel on-blue">
            <div aria-hidden className="sky-field" />
            <div className="relative grid gap-10 px-6 py-14 md:px-14 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-end lg:gap-16">
              <h2 id="cta-title" className="cta-title">
                Know what Google sees <span className="text-on-blue-muted">before your next deploy.</span>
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
                    Check my site
                  </button>
                </div>
                <p className="mt-4 text-[15px] text-on-blue">
                  3 pages, no signup.
                  {FREE_TIER && (
                    <>
                      {" "}
                      Paid plans from €{FROM_PRICE}/month,{" "}
                      <Link href="/pricing" className="underline decoration-white/50 underline-offset-4 hover:decoration-white">
                        see pricing
                      </Link>
                      .
                    </>
                  )}
                </p>
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
