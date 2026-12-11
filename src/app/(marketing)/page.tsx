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
import { CHECKPOINTS, CHECKPOINT_LABELS, CHECKPOINT_SHORT, REGRESSIONS } from "@/lib/seo/regressions";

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

      {/* ── Où ça casse : chaque régression posée au premier moment qui la voit ── */}
      <section id="what-it-does" aria-labelledby="impact-title" className="relative z-10 py-24 md:py-32">
        <div className="container-rf grid gap-12 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 id="impact-title" className="step-title">
              What breaks, and where it gets caught.
            </h2>
            <p className="step-body">
              SEO breaks in a template, a config file or a CDN rule, and each regression here sits at the first moment
              that can see it.
            </p>
          </div>
          <div>
            {/* Nomme les trois colonnes sur grand écran, où les arrêts ne sont plus que des points. */}
            <p aria-hidden className="caught-head">
              <span />
              <span className="caught-head-stops">
                {CHECKPOINTS.map((c) => (
                  <span key={c}>{CHECKPOINT_SHORT[c]}</span>
                ))}
              </span>
            </p>
            <ol className="caught-list">
              {REGRESSIONS.map((r) => (
                <li key={r.what}>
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
            <p className="mt-6 max-w-xl text-sm leading-relaxed text-fg-muted">
              A production monitor sees the last column, a pull-request checker the middle one. Septune runs in all
              three, with the same engine and the same {CHECKS} checks.{" "}
              <Link href="/vs" className={TEXT_LINK}>
                compare tools
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* ── Une pull request, suivie : la même que le hero, de la PR à la production ── */}
      <section id="how-it-works" aria-labelledby="deploy-story-title" className="relative z-10 border-t border-border py-24 md:py-32">
        <DeployStory />
      </section>

      {/* ── La preuve : le rapport de Septune sur ce site, tel qu'il est sorti ── */}
      <section id="report" aria-labelledby="report-title" className="relative z-10 border-t border-border py-24 md:py-32">
        <div className="container-rf">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,30rem)_1fr] lg:items-end lg:gap-16">
            <h2 id="report-title" className="step-title">
              We ran Septune on this site.
            </h2>
            <div className="lg:pb-2">
              <p className="step-body">
                Septune reads a site the way Google does: it follows your links, your sitemap and your robots.txt, then
                runs {CHECKS} checks on every page it reaches. On 2 November 2026 it read the 94 pages of septune.dev in
                9 seconds; the run is shown as it came out, including its one note.
              </p>
              <p className="mt-4">
                <Link href="/docs" className={TEXT_LINK}>
                  read every check
                </Link>
              </p>
            </div>
          </div>
          <div className="mt-12">
            <OwnReport />
          </div>
        </div>
      </section>

      {/* ── Questions : du texte simple, rien n'attend ── */}
      <section id="faq" aria-labelledby="faq-title" className="relative z-10 border-t border-border py-24 md:py-32">
        <div className="container-rf grid gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 id="faq-title" className="step-title">
              Questions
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
                  <span aria-hidden className="text-xl leading-none text-ultramarine transition-transform duration-200 group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="max-w-2xl pb-6 text-sm leading-relaxed text-fg-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Dernier appel : la même action qu'en haut, sur papier, sous un filet navy ── */}
      <section aria-labelledby="cta-title" className="relative z-10 border-t border-navy">
        <div className="container-rf grid grid-cols-[minmax(0,1fr)] gap-8 py-20 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-end lg:gap-16">
          <h2 id="cta-title" className="cta-title">
            Know what Google sees before your next deploy.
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
            <p className="mt-4 font-mono text-[13px] text-fg-muted">3 pages, no signup</p>
            <p className="mt-2 text-sm text-fg-muted">
              {FREE_TIER && (
                <>
                  Free watches {FREE_TIER.limits.sites} site, checked {FREE_TIER.limits.frequency}. Paid plans start at
                  €{FROM_PRICE}/month.{" "}
                </>
              )}
              <Link href="/pricing" className={TEXT_LINK}>
                pricing
              </Link>
            </p>
          </form>
        </div>
      </section>
    </>
  );
}
