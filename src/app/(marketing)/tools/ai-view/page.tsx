import type { Metadata } from "next";
import Link from "next/link";
import { AiView } from "@/components/marketing/tools/ai-view";
import { SectionHead } from "@/components/marketing/section-head";
import { JsonLd } from "@/components/seo/json-ld";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/og";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { config } from "@/lib/config";

const PATH = "/tools/ai-view";
const TITLE = "What does ChatGPT see on your site?";

export const metadata: Metadata = {
  title: TITLE,
  description:
    "Paste a URL and read the page the way AI crawlers get it, without JavaScript. See the text that arrives and which bots robots.txt lets in. Free, no signup.",
  alternates: { canonical: PATH },
  openGraph: {
    title: TITLE,
    description: "Paste a URL and read the page the way AI crawlers get it. Free, no signup.",
    url: PATH,
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
};

const TEXT_LINK =
  "text-fg underline decoration-ultramarine/40 underline-offset-[6px] transition-colors duration-200 hover:text-ultramarine hover:decoration-ultramarine";

const LIMITS = [
  [
    "Your server may answer other bots differently",
    "Septune asks for the page under its own name, SeptuneBot. A firewall can block GPTBot and let Septune in, and some hosts prerender pages for a list of known crawlers only.",
  ],
  [
    "Your browser is the other half",
    "Septune doesn't open the page in a browser here, so it can't tell you what's missing. It shows what arrived, and you compare it with your screen.",
  ],
  [
    "Being readable doesn't get you cited",
    "A crawler that gets the text can use it. Whether an assistant quotes your page depends on the question and on everything else it found.",
  ],
] as const;

/** Une page fictive, et elle le dit : le même exemple vu des deux côtés. */
function Example() {
  return (
    <div className="mt-14 grid gap-6 md:grid-cols-2">
      <figure className="panel flex flex-col overflow-hidden">
        <div className="flex-1 bg-white p-7 md:p-9">
          <p className="text-[26px] font-semibold leading-tight tracking-tight text-fg">Bread, delivered before eight</p>
          <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">
            Order by nine in the evening. We bake overnight and leave the bag at your door.
          </p>
          <ul className="mt-6 divide-y divide-border border-y border-border text-[15px] text-fg">
            <li className="py-2.5">Country loaf</li>
            <li className="py-2.5">Rye with caraway</li>
            <li className="py-2.5">Six morning rolls</li>
          </ul>
        </div>
        <figcaption className="border-t border-border px-7 py-4 text-[14px] text-fg-muted md:px-9">
          An example bakery site, in a browser.
        </figcaption>
      </figure>
      <figure className="panel flex flex-col overflow-hidden">
        <div className="grid min-h-56 flex-1 items-end bg-white p-7 md:p-9">
          <code className="overflow-x-auto font-mono text-[13.5px] leading-relaxed text-fg-subtle">
            {'<div id="root"></div>'}
            <br />
            {'<script src="/app.js"></script>'}
          </code>
        </div>
        <figcaption className="border-t border-border px-7 py-4 text-[14px] text-fg-muted md:px-9">
          The same page, as the server sends it.
        </figcaption>
      </figure>
    </div>
  );
}

export default function AiViewPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "AI view", path: PATH },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Septune AI view",
            url: `${config.appUrl}${PATH}`,
            applicationCategory: "DeveloperApplication",
            operatingSystem: "Web",
            offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
            description: "Shows the text of a page as a crawler that doesn't run JavaScript receives it, and which AI crawlers robots.txt allows.",
          },
        ]}
      />

      <section aria-labelledby="ai-view-title" className="sec pb-0 pt-36 md:pb-0 md:pt-44">
        <div className="container-rf">
          <div className="max-w-3xl">
            <h1 id="ai-view-title" className="sec-title">
              What does ChatGPT see<span className="soft"> on your site?</span>
            </h1>
            <p className="sec-body">
              Its crawlers read the HTML your server sends and don&apos;t run your JavaScript. Paste a URL to read the
              page they get.
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Read a page" className="sec pb-0 pt-12 md:pb-0 md:pt-14">
        <div className="container-rf">
          <AiView />
        </div>
      </section>

      <section aria-labelledby="why-title" className="sec">
        <div className="container-rf">
          <SectionHead id="why-title" title="One page," soft="two versions.">
            Many React and Vue sites send an almost empty file, then build the page in the browser. In the{" "}
            <a href="https://vercel.com/blog/the-rise-of-the-ai-crawler" className={TEXT_LINK}>
              measurement Vercel and MERJ published in December 2024
            </a>
            , the crawlers of OpenAI, Anthropic and Perplexity downloaded scripts without running them. Googlebot does run
            them, so a page can rank on Google and still be blank for the others.
          </SectionHead>
          <Example />
          <p className="mt-10 max-w-3xl text-[17px] leading-relaxed text-fg-muted">
            The fix is to send the text from the server, by prerendering or server rendering the public pages. See{" "}
            <Link href="/docs/issues/framework-js-only-content" className={TEXT_LINK}>
              content that needs JavaScript
            </Link>
            , or go straight to{" "}
            <Link href="/frameworks/vite-react" className={TEXT_LINK}>
              Vite and React
            </Link>
            .
          </p>
        </div>
      </section>

      <section aria-labelledby="limits-title" className="sec pt-0 md:pt-0">
        <div className="container-rf">
          <SectionHead id="limits-title" title="What this view" soft="can't tell you." />
          <dl className="mt-12 border-t border-border">
            {LIMITS.map(([t, d]) => (
              <div key={t} className="grid gap-2 border-b border-border py-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-10">
                <dt className="text-[17px] font-semibold leading-snug text-fg">{t}</dt>
                <dd className="text-[16px] leading-relaxed text-fg-muted">{d}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-10 max-w-3xl text-[17px] leading-relaxed text-fg-muted">
            For each crawler&apos;s own rules, read the{" "}
            <Link href="/ai-crawlers" className={TEXT_LINK}>
              AI crawler guides
            </Link>
            . If a page has to stay out of search instead, the{" "}
            <Link href="/tools/noindex-checker" className={TEXT_LINK}>
              noindex checker
            </Link>{" "}
            tells you whether it does.
          </p>
        </div>
      </section>
    </>
  );
}
