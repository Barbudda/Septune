import Link from "next/link";
import { ProsePage, ProseBlock, LinkRows, CardGrid } from "@/components/marketing/prose-page";
import { FinalCta } from "@/components/marketing/final-cta";
import { GuideBlocks, PROSE_LINK } from "@/components/marketing/guide-blocks";
import { JsonLd } from "@/components/seo/json-ld";
import { formatDay } from "@/lib/utils";
import { breadcrumbSchema, techArticleSchema } from "@/lib/seo/schema";
import { FIXABLE_RULE_IDS } from "@/lib/audit/deterministic-fix";
import { firstSentence, getRulePage } from "@/lib/audit/rule-docs";
import { nearestTo } from "@/lib/seo/related";
import { GUIDE_GROUPS, HUBS, TOPICS, topicPath, type TopicPage } from "@/lib/seo/topics";

/** A topic page: the answer, the sections, the checks that catch it, its sources and its nearest pages. */
export function TopicArticle({ topic }: { topic: TopicPage }) {
  const hub = HUBS[topic.hub];
  const path = topicPath(topic);
  const rules = topic.rules.map((id) => getRulePage(id)!);
  // The nearest pages Septune's own link check would ask for, minus the
  // check pages already listed above them.
  const ruleLinks = new Set(rules.map((r) => `/docs/issues/${r.id}`));
  const related = nearestTo(path).filter((r) => !ruleLinks.has(r.path));

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: hub.name, path: `/${topic.hub}` },
          { name: topic.h1, path },
        ])}
      />
      <JsonLd
        data={techArticleSchema({
          headline: topic.h1,
          description: topic.description,
          path,
          datePublished: topic.published,
          dateModified: topic.updated,
        })}
      />
      <ProsePage
        label={<Link href={`/${topic.hub}`}>{hub.name}</Link>}
        title={topic.h1}
        intro={topic.answer.replace(/`/g, "")}
        meta={
          <>
            <span>
              Published <time dateTime={topic.published}>{formatDay(topic.published)}</time>
            </span>
            {topic.updated !== topic.published && (
              <span>
                · updated <time dateTime={topic.updated}>{formatDay(topic.updated)}</time>
              </span>
            )}
          </>
        }
      >

        {topic.sections.map((section) => (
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
            items={topic.sources.map((s) => ({
              href: s.url,
              title: s.label,
              note: `Read ${formatDay(s.read)}`,
              external: true,
            }))}
          />
        </ProseBlock>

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

function TopicList({ topics }: { topics: TopicPage[] }) {
  return <CardGrid items={topics.map((t) => ({ href: topicPath(t), title: t.h1, note: t.description }))} />;
}

/** A section's index: what it covers and every page in it, with its one-line answer. */
export function TopicHubIndex({ hub: id, topics }: { hub: TopicPage["hub"]; topics: TopicPage[] }) {
  const hub = HUBS[id];
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: hub.name, path: `/${id}` },
        ])}
      />
      <ProsePage label={hub.name} title={hub.title} intro={hub.intro}>
        {id === "guides" ? (
          GUIDE_GROUPS.map((g) => (
            <ProseBlock key={g.heading} heading={g.heading}>
              <TopicList topics={g.pages} />
            </ProseBlock>
          ))
        ) : (
          <ProseBlock heading={hub.list}>
            <TopicList topics={topics} />
          </ProseBlock>
        )}
        {hub.see && (
          <ProseBlock heading="Related guides">
            <TopicList topics={hub.see.map((path) => TOPICS.find((t) => topicPath(t) === path)!)} />
          </ProseBlock>
        )}
        <div className="article-prose">
          <p>
            Every page names the{" "}
            <Link href="/docs" className={PROSE_LINK}>
              Septune checks
            </Link>{" "}
            that catch the problem, and the sources each fact comes from.
          </p>
        </div>
      </ProsePage>
    </>
  );
}
