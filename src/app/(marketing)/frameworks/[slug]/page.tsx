import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProsePage, ProseBlock, CodeBlock, LinkRows, TablePanel } from "@/components/marketing/prose-page";
import { FinalCta } from "@/components/marketing/final-cta";
import { GuideBlocks, PROSE_LINK as LINK } from "@/components/marketing/guide-blocks";
import { JsonLd } from "@/components/seo/json-ld";
import { formatDay } from "@/lib/utils";
import { breadcrumbSchema, faqPageSchema, techArticleSchema } from "@/lib/seo/schema";
import { RULE_CATALOG } from "@/lib/audit/catalog";
import { FRAMEWORK_FILES, type FileKind } from "@/lib/audit/engine";
import { FIXABLE_RULE_IDS } from "@/lib/audit/deterministic-fix";
import { RULE_PAGES, fixTemplateFor, getRulePage, patchBody, type DocFramework } from "@/lib/audit/rule-docs";
import { FRAMEWORK_PAGES, getFramework, type FrameworkPage } from "@/lib/seo/content";
import { guidesFor } from "@/lib/seo/guides";

export function generateStaticParams() {
  return FRAMEWORK_PAGES.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const fw = getFramework(slug);
  if (!fw) return {};
  return {
    title: `Technical SEO for ${fw.name}, checked on every deploy`,
    description: `Septune audits ${fw.name} sites like Googlebot, fails the pull request that would drop pages from Google, and gives ready ${fw.name} patches for mechanical fixes.`,
    alternates: { canonical: `/frameworks/${slug}` },
  };
}

const FILE_ROWS: { kind: FileKind; label: string }[] = [
  { kind: "layout", label: "Shared layout (head tags on every page)" },
  { kind: "page", label: "Page templates" },
  { kind: "config", label: "Framework config" },
  { kind: "sitemap", label: "Sitemap" },
  { kind: "robots", label: "robots.txt" },
];

export default async function FrameworkPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const fw = getFramework(slug);
  if (!fw) notFound();

  const files = FRAMEWORK_FILES[fw.slug];
  // Everything below comes from the engine for this framework: the files it
  // points findings at, the patches it writes, the framework notes of the docs.
  const patches = FIXABLE_RULE_IDS.map((id) => ({ rule: getRulePage(id)!, fix: fixTemplateFor(id, fw.slug)! }));
  const canonical = patches.find((p) => p.rule.id === "indexing-canonical-missing")!;
  const sitemap = patches.find((p) => p.rule.id === "framework-sitemap-missing")!;
  const robots = patches.find((p) => p.rule.id === "framework-robots-missing")!;
  const notes = RULE_PAGES.filter((r) => r.frameworks?.[fw.slug as DocFramework]).map((r) => ({
    rule: r,
    note: r.frameworks![fw.slug as DocFramework]!,
  }));
  const [near, other] = fw.compare.map((s) => getFramework(s)!) as [FrameworkPage, FrameworkPage];
  const guides = guidesFor(fw.slug);
  const path = `/frameworks/${fw.slug}`;
  const title = `Technical SEO for ${fw.name}, checked on every deploy`;

  const faqs = [
    {
      q: `How does Septune audit a ${fw.name} site?`,
      a: `It fetches the HTML each page sends, without running JavaScript, as a crawler does on its first pass, and runs its ${RULE_CATALOG.length} checks. ${fw.name} metadata comes from ${fw.metaApi}, so a missing tag on every page points at ${files.layout}, and one missing on a single route points at ${files.page}.`,
    },
    {
      q: `Where does the sitemap go in a ${fw.name} project?`,
      a: `Septune looks for it as ${files.sitemap}. When there is none, its patch adds ${sitemap.fix.filesChanged.join(", ")}: ${sitemap.fix.summary}`,
    },
    {
      q: `Which file sets the canonical URL in ${fw.name}?`,
      a: `The canonical patch edits ${canonical.fix.filesChanged.join(", ")}. ${canonical.fix.summary}`,
    },
  ];

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Frameworks", path: "/#frameworks" },
          { name: fw.name, path },
        ])}
      />
      <JsonLd
        data={techArticleSchema({
          headline: title,
          description: fw.blurb,
          path,
          datePublished: fw.published,
          dateModified: fw.updated,
        })}
      />
      <JsonLd data={faqPageSchema(faqs)} />
      <ProsePage
        label="Frameworks"
        title={fw.heading ?? title}
        intro={fw.blurb}
        meta={
          <>
            <span>
              Published <time dateTime={fw.published}>{formatDay(fw.published)}</time>
            </span>
            {fw.updated !== fw.published && (
              <span>
                · updated <time dateTime={fw.updated}>{formatDay(fw.updated)}</time>
              </span>
            )}
          </>
        }
      >

        {fw.sections?.map((section) => (
          <ProseBlock key={section.heading} heading={section.heading}>
            <GuideBlocks blocks={section.blocks} />
          </ProseBlock>
        ))}

        {guides.length > 0 && (
          <ProseBlock heading={`${fw.name} guides`}>
            <LinkRows
            items={guides.map((g) => ({
              href: `/frameworks/${g.framework}/${g.slug}`,
              title: g.h1,
              note: g.description,
            }))}
          />
          </ProseBlock>
        )}

        <ProseBlock heading={`Where findings point in a ${fw.name} project`}>
          <p>
            Septune reads the rendered site, not your repository. When a page fails a check, the finding names the{" "}
            {fw.name} file that usually produces that part of the page:
          </p>
          <TablePanel>
            <thead>
              <tr>
                <th scope="col">What</th>
                <th scope="col">File in {fw.name}</th>
              </tr>
            </thead>
            <tbody>
              {FILE_ROWS.map((row) => (
                <tr key={row.kind}>
                  <td>{row.label}</td>
                  <td className="cell-path">{files[row.kind]}</td>
                </tr>
              ))}
            </tbody>
          </TablePanel>
        </ProseBlock>

        <ProseBlock heading={`Metadata in ${fw.name}`}>
          <p>
            Titles, descriptions, canonicals and social tags come from {fw.metaApi}. {canonical.fix.summary} This is the
            patch Septune writes for a {fw.name} site served from example.com when{" "}
            <Link href={`/docs/issues/${canonical.rule.id}`} className={LINK}>
              the canonical tag is missing
            </Link>
            :
          </p>
          <CodeBlock>{patchBody(canonical.fix.diff)}</CodeBlock>
        </ProseBlock>

        <ProseBlock heading={`The ${patches.length} patches Septune writes for ${fw.name}`}>
          <p>
            For these checks the fix is mechanical, so Septune writes it in {fw.name} terms. The robots patch, for
            instance, adds {robots.fix.filesChanged.join(", ")}. You apply each one on a branch, and the pull-request check
            confirms the issue is gone.
          </p>
          <TablePanel>
            <thead>
              <tr>
                <th scope="col">Check</th>
                <th scope="col">File the patch changes</th>
              </tr>
            </thead>
            <tbody>
              {patches.map(({ rule, fix }) => (
                <tr key={rule.id}>
                  <td>
                    <Link href={`/docs/issues/${rule.id}`} className={LINK}>
                      {rule.title}
                    </Link>
                  </td>
                  <td className="cell-path">{fix.filesChanged.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </TablePanel>
        </ProseBlock>

        {notes.length > 0 && (
          <ProseBlock heading={`Where the fix differs in ${fw.name}`}>
            <LinkRows
              items={notes.map(({ rule, note }) => ({
                href: `/docs/issues/${rule.id}`,
                title: rule.title,
                note,
              }))}
            />
          </ProseBlock>
        )}

        <ProseBlock heading="Same checks, other frameworks">
          <p>
            The {RULE_CATALOG.length} checks are the same on every site; what changes is the file you edit. In{" "}
            <Link href={`/frameworks/${near.slug}`} className={LINK}>
              technical SEO for {near.name}
            </Link>
            , the shared layout is {FRAMEWORK_FILES[near.slug].layout} and robots.txt lives in{" "}
            {FRAMEWORK_FILES[near.slug].robots}. In{" "}
            <Link href={`/frameworks/${other.slug}`} className={LINK}>
              technical SEO for {other.name}
            </Link>
            , the sitemap comes from {FRAMEWORK_FILES[other.slug].sitemap}.
          </p>
        </ProseBlock>

        <ProseBlock heading="Frequently asked">
          <div className="panel divide-y divide-border">
            {faqs.map((f) => (
              <div key={f.q} className="article-panel">
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
          </div>
        </ProseBlock>

      </ProsePage>
      <FinalCta />
    </>
  );
}
