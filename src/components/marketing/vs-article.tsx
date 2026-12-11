import Link from "next/link";
import { ProsePage, ProseBlock, LinkRows, CardGrid, TablePanel } from "@/components/marketing/prose-page";
import { GuideBlocks } from "@/components/marketing/guide-blocks";
import { FinalCta } from "@/components/marketing/final-cta";
import { JsonLd } from "@/components/seo/json-ld";
import { formatDay } from "@/lib/utils";
import { breadcrumbSchema, techArticleSchema } from "@/lib/seo/schema";
import { VS_PAGES, vsPath, type VsPage } from "@/lib/seo/vs";

/** Une page de comparaison : qui est fait pour quoi, le tableau, ce qui diffère, quand choisir l'autre, les sources datées. */
export function VsArticle({ page }: { page: VsPage }) {
  const path = vsPath(page);
  const others = VS_PAGES.filter((p) => p.slug !== page.slug);
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/vs" },
          { name: `Septune vs ${page.name}`, path },
        ])}
      />
      <JsonLd
        data={techArticleSchema({
          headline: page.h1,
          description: page.description,
          path,
          datePublished: page.published,
          dateModified: page.updated,
        })}
      />
      <ProsePage
        label={<Link href="/vs">Compare</Link>}
        title={page.h1}
        intro={page.answer}
        meta={
          <span>
            Facts about {page.name} read on <time dateTime={page.updated}>{formatDay(page.updated)}</time>, from its own pages
          </span>
        }
      >
        <div className="grid gap-12 md:grid-cols-2 md:gap-8">
          <ProseBlock heading={`Who ${page.name} is for`} panel>
            <GuideBlocks blocks={[{ kind: "list", items: page.forCompetitor }]} />
          </ProseBlock>
          <ProseBlock heading="Who Septune is for" panel accent>
            <GuideBlocks blocks={[{ kind: "list", items: page.forSeptune }]} />
          </ProseBlock>
        </div>

        <ProseBlock heading="Feature by feature">
          <TablePanel wide>
            <caption className="sr-only">
              Septune and {page.name} compared, as stated on {page.name}&apos;s own pages
            </caption>
            <thead>
              <tr>
                <th scope="col" className="w-1/5">
                  Feature
                </th>
                <th scope="col" className="w-2/5">
                  {page.name}
                </th>
                <th scope="col" className="cell-accent w-2/5">
                  Septune
                </th>
              </tr>
            </thead>
            <tbody>
              {page.rows.map((r) => (
                <tr key={r.feature}>
                  <th scope="row">{r.feature}</th>
                  <td>
                    <GuideBlocks blocks={[{ kind: "p", text: r.competitor }]} />
                  </td>
                  <td className="cell-accent">
                    <GuideBlocks blocks={[{ kind: "p", text: r.septune }]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </TablePanel>
          <p className="mt-4 text-[15px] leading-relaxed text-fg-subtle">
            &quot;Not stated&quot; means the pages we read do not say. It does not mean the feature is missing.
          </p>
        </ProseBlock>

        <ProseBlock heading="Where Septune is different">
          <GuideBlocks blocks={[{ kind: "list", items: page.different }]} />
        </ProseBlock>
        <ProseBlock heading={`When to pick ${page.name} instead`}>
          <GuideBlocks blocks={[{ kind: "list", items: page.pickCompetitor }]} />
        </ProseBlock>
        <ProseBlock heading="Limits of this comparison" panel>
          <GuideBlocks blocks={[{ kind: "list", items: page.caveats }]} />
        </ProseBlock>

        <ProseBlock heading="Sources">
          <LinkRows
            items={page.sources.map((s) => ({
              href: s.url,
              title: s.label,
              note: `Read ${formatDay(s.read)}`,
              external: true,
            }))}
          />
        </ProseBlock>

        <ProseBlock heading="Other comparisons">
          <LinkRows items={others.map((o) => ({ href: vsPath(o), title: `Septune vs ${o.name}` }))} />
        </ProseBlock>
      </ProsePage>
      <FinalCta />
    </>
  );
}

/** L'index /vs. */
export function VsIndex() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/vs" },
        ])}
      />
      <ProsePage
        label="Compare"
        title="Septune compared with other SEO tools"
        intro="Three tools developers ask about next to Septune. Each page says who the other tool is for, puts the features side by side, keeps Septune's gaps as gaps, and dates every source."
      >
        <ProseBlock heading="Comparisons">
          <CardGrid items={VS_PAGES.map((p) => ({ href: vsPath(p), title: `Septune vs ${p.name}`, note: p.teaser }))} />
        </ProseBlock>
        <div className="article-prose">
          <p>
            Facts about other tools come from their own sites on the date shown on each page. If one is out of date, write to us and we will correct it.
          </p>
        </div>
      </ProsePage>
    </>
  );
}
