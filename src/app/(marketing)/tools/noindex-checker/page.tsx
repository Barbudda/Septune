import type { Metadata } from "next";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/og";
import Link from "next/link";
import { NoindexChecker } from "@/components/marketing/tools/noindex-checker";
import { SectionHead } from "@/components/marketing/section-head";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { config } from "@/lib/config";
import { REPO_URL } from "@/lib/config";

export const metadata: Metadata = {
  title: "Noindex checker: can Google index this page?",
  description:
    "Free noindex checker: one URL, every place Google reads an indexing directive. Status code, X-Robots-Tag, robots and googlebot meta, robots.txt, canonical.",
  alternates: { canonical: "/tools/noindex-checker" },
  openGraph: {
    title: "Noindex checker: can Google index this page?",
    description: "Paste a URL and see what keeps it out of Google, if anything. Free, no signup.",
    url: "/tools/noindex-checker",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
};

const TEXT_LINK =
  "text-fg underline decoration-ultramarine/40 underline-offset-[6px] transition-colors duration-200 hover:text-ultramarine hover:decoration-ultramarine";

const WHERE = [
  ["The X-Robots-Tag header", "Sent by the server, invisible in the HTML. A CDN rule, a staging setting or a framework's preview mode can add it to every page."],
  ["The robots and googlebot meta tags", "In the page's head. One line in a shared layout noindexes every page built on it."],
  ["robots.txt", "It doesn't remove a page from Google, it stops Google from reading it, including any noindex on it. Blocking a page you want gone keeps it listed."],
  ["The canonical", "Not a directive, a hint: a canonical pointing elsewhere tells Google to index the other URL instead."],
] as const;

export default function NoindexCheckerPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Noindex checker", path: "/tools/noindex-checker" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Septune noindex checker",
            url: `${config.appUrl}/tools/noindex-checker`,
            applicationCategory: "DeveloperApplication",
            operatingSystem: "Web",
            offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
            description: "Free check of whether Google can index a URL: HTTP status, X-Robots-Tag, robots and googlebot meta tags, robots.txt and canonical.",
          },
        ]}
      />

      <section aria-labelledby="noindex-title" className="sec pb-0 pt-36 md:pb-0 md:pt-44">
        <div className="container-rf">
          <div className="max-w-3xl">
            <h1 id="noindex-title" className="sec-title">
              Noindex<span className="soft"> checker</span>
            </h1>
            <p className="sec-body">
              Paste a URL. Septune checks every place Google reads an indexing directive and tells you which one, if
              any, keeps the page out of search.
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Check a page" className="sec pb-0 pt-12 md:pb-0 md:pt-14">
        <div className="container-rf">
          <NoindexChecker />
        </div>
      </section>

      <section aria-labelledby="where-title" className="sec">
        <div className="container-rf">
          <SectionHead id="where-title" title="Where a" soft="noindex hides.">
            Most accidental noindexes don&apos;t come from someone typing one. They come with a deploy. The{" "}
            <Link href="/docs/issues/indexing-noindex" className={TEXT_LINK}>
              noindex check page
            </Link>{" "}
            shows exactly what Septune reads and how to fix each source.
          </SectionHead>
          <dl className="panel mt-14 grid gap-px overflow-hidden bg-border sm:grid-cols-2">
            {WHERE.map(([t, d]) => (
              <div key={t} className="bg-surface p-7 md:p-9">
                <dt className="text-[17px] font-semibold text-fg">{t}</dt>
                <dd className="mt-2.5 text-[15px] leading-relaxed text-fg-muted">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="before-title" className="sec pt-0 md:pt-0">
        <div className="container-rf">
          <SectionHead id="before-title" title="Catch it before" soft="Google does." />
          <div className="panel mt-14 p-7 md:p-12">
            <p className="max-w-3xl text-[17px] leading-relaxed text-fg-muted">
              This checker looks at one page, once. Septune checks every page of a pull request&apos;s preview against
              production and fails the check when a page would turn noindex. A scheduled GitHub Action can then keep watching the live site. To
              build the same gate yourself, see{" "}
              <Link href="/guides/seo-checks-in-ci" className={TEXT_LINK}>
                SEO checks in CI
              </Link>{" "}
              and{" "}
              <Link href="/guides/seo-regression-testing" className={TEXT_LINK}>
                SEO regression testing
              </Link>
              . Start with the{" "}
              <Link href="/audit" className={TEXT_LINK}>
                free audit
              </Link>
              , or run <span className="font-mono text-[15px] text-fg">septune audit your-site.com</span> with the{" "}
              <a href={REPO_URL} className={TEXT_LINK}>
                free CLI
              </a>{" "}
              on any
              site, localhost included.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
