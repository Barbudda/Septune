import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProsePage, ProseBlock, CodeBlock as Code, LinkRows } from "@/components/marketing/prose-page";
import { FinalCta } from "@/components/marketing/final-cta";
import { JsonLd } from "@/components/seo/json-ld";
import { formatDay } from "@/lib/utils";
import { breadcrumbSchema, techArticleSchema } from "@/lib/seo/schema";
import { guidesForRule, nearestTo, type RelatedLink } from "@/lib/seo/related";
import {
  DOC_FRAMEWORKS,
  LEGACY_DOC_SLUGS,
  RULE_PAGES,
  fixTemplateFor,
  getRulePage,
  pageTitle,
  patchBody,
} from "@/lib/audit/rule-docs";

export function generateStaticParams() {
  return RULE_PAGES.map((r) => ({ slug: r.id }));
}

const CATEGORY_LABEL: Record<string, string> = {
  metadata: "Metadata",
  indexing: "Indexing",
  structure: "Page structure",
  images: "Images",
  schema: "Structured data",
  "internal-linking": "Internal linking",
  performance: "Performance",
  framework: "Framework files",
};

const IMPACT_LABEL: Record<string, string> = {
  critical: "Critical impact",
  high: "High impact",
  medium: "Medium impact",
  low: "Low impact",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const rule = getRulePage(slug);
  if (!rule) return {};
  return {
    title: pageTitle(rule),
    description: rule.summary.length > 158 ? `${rule.summary.slice(0, 155).replace(/\s+\S*$/, "")}…` : rule.summary,
    alternates: { canonical: `/docs/issues/${rule.id}` },
  };
}

export default async function IssueDocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const legacy = LEGACY_DOC_SLUGS[slug];
  if (legacy) permanentRedirect(`/docs/issues/${legacy}`);
  if (slug === "framework-metadata-api") permanentRedirect("/docs");
  const rule = getRulePage(slug);
  if (!rule) notFound();

  // Frameworks that get the very same diff (a static robots.txt, say) share one block.
  const patches: { names: string[]; files: string; diff: string }[] = [];
  for (const fw of DOC_FRAMEWORKS) {
    const fix = fixTemplateFor(rule.id, fw.id);
    if (!fix) continue;
    const same = patches.find((p) => p.diff === fix.diff);
    if (same) same.names.push(fw.name);
    else patches.push({ names: [fw.name], files: fix.filesChanged.join(", "), diff: fix.diff });
  }
  // The checks chosen by hand, then the pages nearest in topic and the
  // guides for this check: each page links to what it is closest to.
  const chosen = rule.related.map((id) => getRulePage(id)).filter((r) => r !== undefined);
  const related: RelatedLink[] = [];
  for (const link of [
    ...chosen.map((r) => ({ path: `/docs/issues/${r.id}`, title: r.title })),
    ...nearestTo(rule.id),
    ...guidesForRule(rule.id),
  ]) {
    if (!related.some((r) => r.path === link.path)) related.push(link);
  }
  const path = `/docs/issues/${rule.id}`;

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Docs", path: "/docs" },
          { name: rule.title, path },
        ])}
      />
      <JsonLd
        data={techArticleSchema({
          headline: rule.title,
          description: rule.summary,
          path,
          datePublished: rule.published,
          dateModified: rule.updated,
        })}
      />
      <ProsePage
        label={<Link href="/docs">Docs</Link>}
        title={rule.title}
        intro={rule.summary}
        meta={
          <>
            <span className="chip">{CATEGORY_LABEL[rule.category] ?? rule.category}</span>
            <span className="chip">{IMPACT_LABEL[rule.impact] ?? rule.impact}</span>
            {patches.length > 0 && <span className="chip chip-ok">Ready patch</span>}
            <span>
              ruleId: <span className="code-chip">{rule.id}</span>
            </span>
            <span>
              · Published <time dateTime={rule.published}>{formatDay(rule.published)}</time>
              {rule.updated !== rule.published && (
                <>
                  {" "}
                  · updated <time dateTime={rule.updated}>{formatDay(rule.updated)}</time>
                </>
              )}
            </span>
          </>
        }
      >
        <ProseBlock heading="What fails">
          <Code label={rule.failing.label}>{rule.failing.code}</Code>
        </ProseBlock>

        <ProseBlock heading="What Septune measures">
          <p>{rule.measured}</p>
        </ProseBlock>

        <ProseBlock heading="If you leave it">
          <p>{rule.consequence}</p>
        </ProseBlock>

        <ProseBlock heading="How to fix it">
          <p>{rule.fix}</p>
          {rule.frameworks && (
            <ul className="dot-list">
              {DOC_FRAMEWORKS.filter((fw) => rule.frameworks?.[fw.id]).map((fw) => (
                <li key={fw.id}>
                  <Link
                    href={`/frameworks/${fw.id}`}
                    className="font-semibold text-ultramarine underline decoration-ultramarine/40 underline-offset-[5px] transition-colors hover:decoration-ultramarine"
                  >
                    {fw.name}
                  </Link>
                  : {rule.frameworks![fw.id]}
                </li>
              ))}
            </ul>
          )}
          {patches.length > 0 && (
            <div className="space-y-4">
              <p>
                Septune generates this patch for you. Here is what it writes for each framework, on a site served from
                example.com:
              </p>
              {patches.map(({ names, files, diff }) => (
                <details key={files + names[0]} className="panel px-6 py-4">
                  <summary className="cursor-pointer text-[15px] font-semibold text-fg">
                    {names.join(", ")}: {files}
                  </summary>
                  <Code>{patchBody(diff)}</Code>
                </details>
              ))}
            </div>
          )}
        </ProseBlock>

        <ProseBlock heading="Check it's fixed">
          <p>{rule.verify}</p>
        </ProseBlock>

        {related.length > 0 && (
          <ProseBlock heading="Related checks and guides">
            <LinkRows items={related.map((r) => ({ href: r.path, title: r.title }))} />
          </ProseBlock>
        )}

        <Link href="/docs" className="inline-flex items-center gap-2 text-[15px] text-ultramarine underline decoration-ultramarine/40 underline-offset-[5px] transition-colors hover:decoration-ultramarine">
          <ArrowLeft className="size-4" />
          All {RULE_PAGES.length} checks
        </Link>
      </ProsePage>
      <FinalCta />
    </>
  );
}
