import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProsePage, ProseBlock, LinkRows } from "@/components/marketing/prose-page";
import { FinalCta } from "@/components/marketing/final-cta";
import { GuideBlocks, PROSE_LINK } from "@/components/marketing/guide-blocks";
import { JsonLd } from "@/components/seo/json-ld";
import { formatDay } from "@/lib/utils";
import { breadcrumbSchema, techArticleSchema } from "@/lib/seo/schema";
import { FIXABLE_RULE_IDS } from "@/lib/audit/deterministic-fix";
import { firstSentence, getRulePage } from "@/lib/audit/rule-docs";
import { getFramework } from "@/lib/seo/content";
import { GUIDES, getGuide, guidesFor } from "@/lib/seo/guides";
import { nearestTo } from "@/lib/seo/related";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.framework, guide: g.slug }));
}

type Params = Promise<{ slug: string; guide: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, guide: name } = await params;
  const guide = getGuide(slug, name);
  if (!guide) return {};
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `/frameworks/${guide.framework}/${guide.slug}` },
  };
}

export default async function GuidePage({ params }: { params: Params }) {
  const { slug, guide: name } = await params;
  const guide = getGuide(slug, name);
  const fw = getFramework(slug);
  if (!guide || !fw) notFound();

  const path = `/frameworks/${guide.framework}/${guide.slug}`;
  const rules = guide.rules.map((id) => getRulePage(id)!);
  const others = guidesFor(guide.framework).filter((g) => g.slug !== guide.slug);
  // The nearest pages elsewhere on the site, minus those already listed.
  const listed = new Set([...guide.rules.map((id) => `/docs/issues/${id}`), ...others.map((g) => `/frameworks/${g.framework}/${g.slug}`)]);
  const related = nearestTo(`${guide.framework}/${guide.slug}`).filter((r) => !listed.has(r.path));

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: fw.name, path: `/frameworks/${fw.slug}` },
          { name: guide.h1, path },
        ])}
      />
      <JsonLd
        data={techArticleSchema({
          headline: guide.h1,
          description: guide.description,
          path,
          datePublished: guide.published,
          dateModified: guide.updated,
        })}
      />
      <ProsePage
        label={<Link href={`/frameworks/${fw.slug}`}>{fw.name}</Link>}
        title={guide.h1}
        intro={guide.answer.replace(/`/g, "")}
        meta={
          <>
            <span>
              Published <time dateTime={guide.published}>{formatDay(guide.published)}</time>
            </span>
            {guide.updated !== guide.published && (
              <span>
                · updated <time dateTime={guide.updated}>{formatDay(guide.updated)}</time>
              </span>
            )}
          </>
        }
      >

        {guide.sections.map((section) => (
          <ProseBlock key={section.heading} heading={section.heading}>
            <GuideBlocks blocks={section.blocks} />
          </ProseBlock>
        ))}

        <ProseBlock heading="Septune checks">
          <LinkRows
            items={rules.map((rule) => ({
              href: `/docs/issues/${rule.id}`,
              title: (
                <>
                  {rule.title}
                  {FIXABLE_RULE_IDS.includes(rule.id) && <span className="chip chip-ok ml-3 align-middle">with a patch</span>}
                </>
              ),
              note: firstSentence(rule.summary),
            }))}
          />
        </ProseBlock>

        <ProseBlock heading="Sources">
          <LinkRows
            items={guide.sources.map((s) => ({
              href: s.url,
              title: s.label,
              note: `Read ${formatDay(s.read)}`,
              external: true,
            }))}
          />
        </ProseBlock>

        {others.length > 0 && (
          <ProseBlock heading={`More ${fw.name} guides`}>
            <LinkRows items={others.map((g) => ({ href: `/frameworks/${g.framework}/${g.slug}`, title: g.h1 }))} />
          </ProseBlock>
        )}

        {related.length > 0 && (
          <ProseBlock heading="Related pages">
            <LinkRows items={related.map((r) => ({ href: r.path, title: r.title }))} />
          </ProseBlock>
        )}

      </ProsePage>
      <FinalCta />
    </>
  );
}
