import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseBlock, LinkRows } from "@/components/marketing/prose-page";
import { JsonLd } from "@/components/seo/json-ld";
import { formatDay } from "@/lib/utils";
import { breadcrumbSchema, techArticleSchema } from "@/lib/seo/schema";
import { RULE_PAGES, firstSentence, type RulePage } from "@/lib/audit/rule-docs";
import { FIXABLE_RULE_IDS } from "@/lib/audit/deterministic-fix";
import { CLI_INSTALL } from "@/lib/config";

export const metadata: Metadata = {
  title: "Docs: every check Septune runs on your pages",
  description: `The ${RULE_PAGES.length} technical SEO checks Septune runs on a site: what fails, what is measured, and how to fix it in Next.js, Nuxt, Astro or SvelteKit.`,
  alternates: { canonical: "/docs" },
};

// Order of the sections: what can take a site out of search first.
const CATEGORIES: { id: RulePage["category"]; label: string }[] = [
  { id: "indexing", label: "Indexing" },
  { id: "metadata", label: "Metadata" },
  { id: "structure", label: "Page structure" },
  { id: "performance", label: "Performance" },
  { id: "internal-linking", label: "Internal linking" },
  { id: "images", label: "Images" },
  { id: "schema", label: "Structured data" },
  { id: "framework", label: "Framework files" },
];

// The index changes when a rule page does.
const LAST_RULE_CHANGE = RULE_PAGES.map((r) => r.updated).sort().at(-1)!;

const LINK =
  "text-ultramarine underline decoration-ultramarine/40 underline-offset-[5px] transition-colors hover:decoration-ultramarine";

export default function DocsPage() {
  const groups = CATEGORIES.map((c) => ({ ...c, rules: RULE_PAGES.filter((r) => r.category === c.id) })).filter(
    (g) => g.rules.length > 0,
  );

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Docs", path: "/docs" },
        ])}
      />
      <JsonLd
        data={techArticleSchema({
          headline: "Every check Septune runs",
          description: `The ${RULE_PAGES.length} technical SEO checks Septune runs, with what fails, what is measured and the fix.`,
          path: "/docs",
          datePublished: "2026-07-06",
          dateModified: LAST_RULE_CHANGE,
        })}
      />
      <ProsePage
        title="Every check Septune runs"
        intro={`Septune runs ${RULE_PAGES.length} checks in ${groups.length} categories on the rendered pages of a site. Each page below shows the markup that fails, what the crawler measures, the fix, and how to confirm it's gone.`}
        meta={
          <span>
            Updated <time dateTime={LAST_RULE_CHANGE}>{formatDay(LAST_RULE_CHANGE)}</time>
          </span>
        }
      >
        <ProseBlock heading="Getting started">
          <p>
            Install the CLI with <span className="code-chip break-all">{CLI_INSTALL}</span>, then run{" "}
            <span className="code-chip">septune audit &lt;url&gt;</span>, or use the{" "}
            <Link href="/audit" className={LINK}>
              free audit
            </Link>
            , then add the pull-request check and the scheduled production watch. Issues are scored by impact, effort and risk; each one
            lists the affected URLs and the files most likely behind it. For {FIXABLE_RULE_IDS.length} of the checks
            Septune also writes the patch, and the page shows it for each framework. Septune never writes to your
            repository. The CLI audits up to 500 pages; the free web
            audit reads 3. You can also{" "}
            <Link href="/docs/agent" className={LINK}>
              use the Septune agent directly in your editor
            </Link>{" "}
            via MCP, <Link href="/docs/tests" className={LINK}>write SEO tests for your own pages</Link> in
            septune.yml, or read how the checks map to{" "}
            <Link href="/frameworks/nextjs" className={LINK}>
              technical SEO for Next.js
            </Link>
            .
          </p>
        </ProseBlock>
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`cat-${g.id}`}>
            <h2 id={`cat-${g.id}`}>
              {g.label} <span className="text-fg-subtle">({g.rules.length})</span>
            </h2>
            <LinkRows
              items={g.rules.map((r) => ({
                href: `/docs/issues/${r.id}`,
                title: r.title,
                note: firstSentence(r.summary),
              }))}
            />
          </section>
        ))}
      </ProsePage>
    </>
  );
}
