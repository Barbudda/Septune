import type { Metadata } from "next";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/og";
import Link from "next/link";
import { LlmsTxtGenerator } from "@/components/marketing/tools/llms-txt-generator";
import { SectionHead } from "@/components/marketing/section-head";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { config } from "@/lib/config";

export const metadata: Metadata = {
  title: "Free llms.txt generator and checker",
  description:
    "Generate an llms.txt from your real pages in seconds, and check the one you already have. Free, no signup, robots.txt honoured, nothing stored.",
  alternates: { canonical: "/tools/llms-txt-generator" },
  openGraph: {
    title: "Free llms.txt generator and checker",
    description: "Crawls your site, writes an llms.txt from its pages, checks your current one. Free, no signup.",
    url: "/tools/llms-txt-generator",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
};

const TEXT_LINK =
  "text-fg underline decoration-ultramarine/40 underline-offset-[6px] transition-colors duration-200 hover:text-ultramarine hover:decoration-ultramarine";

export default function LlmsTxtGeneratorPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "llms.txt generator", path: "/tools/llms-txt-generator" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Septune llms.txt generator",
            url: `${config.appUrl}/tools/llms-txt-generator`,
            applicationCategory: "DeveloperApplication",
            operatingSystem: "Web",
            offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
            description: "Free generator that crawls a site and writes an llms.txt from its pages, and checks an existing llms.txt's format.",
          },
        ]}
      />

      <section aria-labelledby="llms-title" className="sec pb-0 pt-36 md:pb-0 md:pt-44">
        <div className="container-rf">
          <div className="max-w-3xl">
            <p className="sec-label">/ Free tool</p>
            <h1 id="llms-title" className="sec-title">
              llms.txt<span className="soft"> generator</span>
            </h1>
            <p className="sec-body">
              Paste your site&apos;s URL. Septune crawls up to 15 pages, writes an llms.txt from their real titles and
              descriptions, and checks the one you already have.
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Generate an llms.txt" className="sec pb-0 pt-12 md:pb-0 md:pt-14">
        <div className="container-rf">
          <LlmsTxtGenerator />
        </div>
      </section>

      <section aria-labelledby="about-title" className="sec">
        <div className="container-rf">
          <SectionHead id="about-title" label="About" title="What llms.txt" soft="is." />
          <div className="panel mt-14 p-7 md:p-12">
            <p className="max-w-3xl text-[17px] leading-relaxed text-fg-muted">
              A Markdown file at <span className="font-mono text-[15px] text-fg">/llms.txt</span>, proposed at{" "}
              <a className={TEXT_LINK} href="https://llmstxt.org">
                llmstxt.org
              </a>
              : the site&apos;s name as a heading, a one-line summary, then links to the pages that matter, each with a
              short description. It gives AI tools a clean map of the site instead of navigation and markup. Real files
              from Svelte, Cloudflare and Stripe are in the{" "}
              <Link href="/guides/llms-txt-examples" className={TEXT_LINK}>
                llms.txt examples guide
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Limits and upkeep" className="sec pt-0 md:pt-0">
        <div className="container-rf">
          <div className="panel grid divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0">
            <div className="p-7 md:p-10">
              <h2 className="text-2xl leading-tight text-fg [--title-tracking:-0.015em]">Does it help?</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-fg-muted">
                Honestly: it&apos;s a proposal, not a standard. Google Search doesn&apos;t use it, some AI tools and
                agents read it, and Lighthouse now checks for it. It costs one file and a minute, which is why
                Septune&apos;s AI-search audit reports it as a suggestion, never as an error. What decides whether
                answer engines can cite you is still access (robots.txt), text in the server HTML, and clear answers.
              </p>
            </div>
            <div className="p-7 md:p-10">
              <h2 className="text-2xl leading-tight text-fg [--title-tracking:-0.015em]">Keep it current</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-fg-muted">
                Pages change; a stale llms.txt points at pages that moved. The open-source CLI regenerates it from the
                whole site in your build or CI:{" "}
                <span className="break-words font-mono text-[14px] text-fg">
                  npx septune llms https://your-site.com --out public/llms.txt
                </span>
                . To see everything AI search engines need from your site, run the{" "}
                <Link href="/audit" className={TEXT_LINK}>
                  free audit
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
