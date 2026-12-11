import type { Metadata } from "next";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/og";
import Link from "next/link";
import { PublicAudit } from "@/components/marketing/public-audit";
import { SectionHead } from "@/components/marketing/section-head";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { config } from "@/lib/config";
import { RULE_CATALOG } from "@/lib/audit/catalog";

export const metadata: Metadata = {
  title: "Free technical SEO audit: measured, no signup",
  description:
    "Free technical SEO audit of any site, no account needed. Measures metadata, indexing, images, structured data, links and speed, with evidence. No AI guessing.",
  alternates: { canonical: "/audit" },
  openGraph: {
    title: "Free technical SEO audit: measured, no signup",
    description:
      "Enter a URL, get a scored technical-SEO report with evidence for every issue. Free, no account, no AI guessing.",
    url: "/audit",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
};

const TEXT_LINK =
  "text-fg underline decoration-ultramarine/40 underline-offset-[6px] transition-colors duration-200 hover:text-ultramarine hover:decoration-ultramarine";

const CHECKS = [
  ["Metadata", "Missing or duplicate titles and descriptions, length, OpenGraph and Twitter cards."],
  ["Indexing", "Canonicals, accidental noindex, html lang, redirect chains, near-duplicate pages."],
  ["Structure", "H1s, skipped heading levels, thin pages, readability, title vs. content alignment."],
  ["Images", "Missing alt text and dimensions, lazy-loading, real byte weights and legacy formats."],
  ["Structured data", "Missing JSON-LD and schema.org blocks missing required properties."],
  ["Internal linking", "Orphan pages, click depth, broken links (real HTTP status), semantic link gaps."],
  ["Performance", "Server response time, render-blocking resources, oversized HTML, mixed content."],
  ["Framework", "robots.txt and sitemap presence and conventions for Next.js, Nuxt, Astro, SvelteKit…"],
] as const;

const STEPS = [
  ["Crawl", "It fetches your pages the way a search engine does: the rendered HTML, following internal links breadth-first."],
  ["Measure", "A rule engine checks each page, builds the internal link graph, and probes images and links for their real weight and status."],
  ["Report", "You get a score per category and an issue list ranked by impact, each with its evidence and the pages it affects."],
] as const;

export default function FreeAuditPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Free SEO audit", path: "/audit" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Septune free technical SEO audit",
            url: `${config.appUrl}/audit`,
            applicationCategory: "DeveloperApplication",
            operatingSystem: "Web",
            offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
            description:
              "Free, no-signup technical SEO audit that measures a site's metadata, indexing, images, structured data, internal links and performance.",
          },
        ]}
      />

      {/* Tête : le repère, le h1 en deux voix, un paragraphe */}
      <section aria-labelledby="audit-title" className="sec pb-0 pt-36 md:pb-0 md:pt-44">
        <div className="container-rf">
          <div className="max-w-3xl">
            <p className="sec-label">/ Free audit</p>
            <h1 id="audit-title" className="sec-title">
              Free technical SEO audit.<span className="soft"> Measured, not guessed.</span>
            </h1>
            <p className="sec-body">
              Enter a URL. Septune crawls the rendered pages and reports every technical-SEO issue it can actually
              evidence, with the affected URLs and a ready patch where one exists. No account, no AI, no data kept.
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Audit a site" className="sec pb-0 pt-12 md:pb-0 md:pt-14">
        <div className="container-rf">
          <PublicAudit />
        </div>
      </section>

      {/* Ce qu'il mesure : huit familles dans un panneau */}
      <section aria-labelledby="measures-title" className="sec">
        <div className="container-rf">
          <SectionHead id="measures-title" label="Coverage" title="What it" soft="measures.">
            Eight categories, {RULE_CATALOG.length} checks, all deterministic. Green in a Septune report always means
            measured. A finding is never reported without evidence from the page.
          </SectionHead>
          <dl className="panel mt-14 grid gap-px overflow-hidden bg-border sm:grid-cols-2 lg:grid-cols-4">
            {CHECKS.map(([name, desc]) => (
              <div key={name} className="bg-surface p-6 md:p-7">
                <dt className="text-[17px] font-semibold text-fg">{name}</dt>
                <dd className="mt-2 text-[15px] leading-relaxed text-fg-muted">{desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="how-title" className="sec pt-0 md:pt-0">
        <div className="container-rf">
          <SectionHead id="how-title" label="Method" title="How it" soft="works." />
          <ol className="panel mt-14 grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="p-7 md:p-10">
                <span className="step-dot" aria-hidden>
                  {i + 1}
                </span>
                <h3 className="mt-5 text-[17px] font-semibold text-fg">{t}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* La bande navy de la page : les limites, dites sans détour */}
      <section aria-labelledby="limits-title" className="sec band-navy">
        <div className="container-rf">
          <SectionHead id="limits-title" label="Limits" title="The honest" soft="limits." />
          <div className="band-panel mt-14 grid gap-8 p-7 text-[15px] leading-relaxed text-fg-muted md:grid-cols-[1.3fr_1fr_1fr] md:gap-12 md:p-10">
            <p>
              The free audit crawls <strong className="font-semibold text-fg">3 pages</strong> so it stays instant and
              free for everyone. The full crawl (up to 24 pages), audit history and fixes grouped by file are in the{" "}
              <Link href="/signup" className={TEXT_LINK}>
                free app
              </Link>
              ; unlimited audits (including <span className="font-mono text-[14px]">localhost</span>) are one command
              away with the open-source CLI:{" "}
              <span className="font-mono text-[14px] text-fg">npx septune audit &lt;url&gt;</span>. Every limit, by
              place, is in{" "}
              <Link href="/pricing#limits" className={TEXT_LINK}>
                one table on the pricing page
              </Link>
              .
            </p>
            <p>
              It audits the technical layer your code controls. It can&apos;t see your backlinks, your search volumes or
              your rankings, since no in-browser tool honestly can, and Septune never promises ranking outcomes.
            </p>
            <p>
              It only reads public pages, the same way any crawler does. Private and internal addresses are refused, and
              nothing you audit is stored.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
