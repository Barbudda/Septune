import type { Metadata } from "next";
import Link from "next/link";
import { PricingSection } from "@/components/marketing/pricing";
import { ComparisonSection } from "@/components/marketing/sections";
import { FaqSection } from "@/components/marketing/faq";
import { FinalCta } from "@/components/marketing/final-cta";
import { SectionHead } from "@/components/marketing/section-head";
import { JsonLd } from "@/components/seo/json-ld";
import { faqPageSchema, breadcrumbSchema } from "@/lib/seo/schema";
import { PRICING_FAQS } from "@/lib/seo/content";
import { AUDIENCES, LIMIT_TABLE } from "@/lib/pricing";

const TITLE = "Pricing: Free, Pro and Studio plans";
const DESCRIPTION =
  "Septune pricing: free audits, CLI and CI gate; paid plans for daily SEO monitoring with alerts when a deploy breaks something.";

const TEXT_LINK =
  "text-fg underline decoration-ultramarine/40 underline-offset-[6px] transition-colors duration-200 hover:text-ultramarine hover:decoration-ultramarine";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: `${TITLE} · Septune`,
    description: DESCRIPTION,
    url: "/pricing",
    siteName: "Septune",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} · Septune`,
    description: DESCRIPTION,
  },
};

export default function PricingPage() {
  return (
    <>
      <JsonLd data={faqPageSchema(PRICING_FAQS)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Pricing", path: "/pricing" },
        ])}
      />
      {/* ── Tête : le repère, le h1 en deux voix, un paragraphe ── */}
      <section aria-labelledby="pricing-title" className="sec pb-0 pt-36 md:pb-0 md:pt-44">
        <div className="container-rf">
          <div className="max-w-3xl">
            <p className="sec-label">/ Pricing</p>
            <h1 id="pricing-title" className="sec-title">
              Free to audit.<span className="soft"> Paid to keep watch.</span>
            </h1>
            <p className="sec-body">
              Audit up to 500 pages free from your machine, and Free watches one live site each week. Paid plans watch
              your live sites every day and alert you when a deploy breaks SEO.
            </p>
          </div>
        </div>
      </section>

      <PricingSection standalone>
        <p>
          What the pull-request gate compares, page by page:{" "}
          <Link href="/guides/seo-regression-testing" className={TEXT_LINK}>
            SEO regression testing, preview against production
          </Link>
          .
        </p>
      </PricingSection>

      {/* ── Pour qui : deux colonnes dans un panneau ── */}
      <section aria-labelledby="audiences-title" className="sec pt-0 md:pt-0">
        <div className="container-rf">
          <SectionHead id="audiences-title" label="Audience" title="Who the plans" soft="are for." />
          <ul className="panel mt-14 grid divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0">
            {AUDIENCES.map((a) => (
              <li key={a.who} className="p-7 md:p-10">
                <h3 className="text-[17px] font-semibold text-fg">{a.who}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">{a.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Limites : le tableau dans un panneau, empilé sur mobile ── */}
      <section id="limits" aria-labelledby="limits-title" className="sec scroll-mt-24 pt-0 md:pt-0">
        <div className="container-rf">
          <SectionHead id="limits-title" label="Limits" title="Where each limit" soft="applies.">
            The page limits differ because the places differ: a free audit on this site, an audit in the app, and a
            crawl that runs on your own machine.
          </SectionHead>
          <div className="panel mt-14 px-6 py-2 md:px-8">
            <table className="block w-full text-left text-[15px] md:table">
              <thead className="hidden md:table-header-group">
                <tr>
                  <th className="py-4 pr-6 font-medium text-fg-muted">Where</th>
                  <th className="py-4 pr-6 font-medium text-fg-muted">Limit</th>
                  <th className="py-4 font-medium text-fg-muted">Note</th>
                </tr>
              </thead>
              <tbody className="block divide-y divide-border md:table-row-group md:divide-y-0">
                {LIMIT_TABLE.map((r) => (
                  <tr key={r.where} className="block py-5 md:table-row md:border-t md:border-border md:py-0">
                    <th scope="row" className="block text-[17px] font-medium text-fg md:table-cell md:py-5 md:pr-6 md:text-[15px]">
                      {r.where}
                    </th>
                    <td className="mt-1 block font-medium tabular-nums text-fg md:mt-0 md:table-cell md:py-5 md:pr-6">
                      {r.limit}
                    </td>
                    <td className="mt-1 block text-fg-muted md:mt-0 md:table-cell md:py-5">{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <ComparisonSection />
      <FaqSection items={PRICING_FAQS} title="Pricing questions," soft="answered." />
      <FinalCta />
    </>
  );
}
