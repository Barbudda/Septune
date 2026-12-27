import { config } from "@/lib/config";
import { FRAMEWORK_PAGES } from "@/lib/seo/content";
import { HUBS, topicPath, topicsIn, type TopicHub } from "@/lib/seo/topics";
import { VS_PAGES, vsPath } from "@/lib/seo/vs";

/**
 * Septune's own /llms.txt (llmstxt.org): the product checks other sites
 * for one, so it ships one. Built from the same sources as the pages and the
 * sitemap, so it can't drift from them.
 */

export const dynamic = "force-static";

export function GET() {
  const u = (path: string) => `${config.appUrl}${path}`;
  const lines = [
    "# Septune",
    "",
    "> Technical SEO checks for every deploy. Septune reads a site the way Googlebot does and checks it where SEO breaks: in the editor (open-source CLI and Claude Code plugin), on every pull request (a GitHub Action that compares the preview with production and comments the result) and in production (a scheduled GitHub Action that compares each run with a saved baseline). Free and open source under the MIT license, no account. Deterministic measurements, no ranking promises.",
    "",
    "## Product",
    "",
    `- [Home](${u("/")}): what Septune checks, at which checkpoint, and how fixes reach your code.`,
    `- [Free SEO audit](${u("/audit")}): audit a few pages of any public site, no signup.`,
    `- [AI view](${u("/tools/ai-view")}): the text of a page as a crawler that doesn't run JavaScript gets it, and which AI crawlers robots.txt allows.`,
    `- [Noindex checker](${u("/tools/noindex-checker")}): whether Google can index one URL, and what blocks it.`,
    `- [llms.txt generator](${u("/tools/llms-txt-generator")}): an llms.txt built from a site's real pages, and a check of the current one.`,
    "",
    "## Docs",
    "",
    `- [Docs](${u("/docs")}): every technical-SEO issue Septune detects and how to fix it.`,
    `- [Agent in your editor](${u("/docs/agent")}): the MCP server and the Claude Code plugin.`,
    `- [SEO tests](${u("/docs/tests")}): contracts per URL pattern in septune.yml, tested on every deploy.`,
    ...FRAMEWORK_PAGES.map((f) => `- [Technical SEO for ${f.name}](${u(`/frameworks/${f.slug}`)}): ${f.metaApi}, sitemaps, robots.txt and canonicals.`),
    `- [Changelog](${u("/changelog")}): what changed, release by release.`,
    "",
    ...(Object.keys(HUBS) as TopicHub[])
      .filter((h) => topicsIn(h).length > 0)
      .flatMap((h) => [
        `## ${HUBS[h].name}`,
        "",
        `- [${HUBS[h].title}](${u(`/${h}`)}): ${HUBS[h].description}`,
        ...topicsIn(h).map((t) => `- [${t.h1}](${u(topicPath(t))}): ${t.description}`),
        "",
      ]),
    "## Comparisons",
    "",
    `- [Compare](${u("/vs")}): Septune next to other SEO tools, with dated sources.`,
    ...VS_PAGES.map((v) => `- [Septune vs ${v.name}](${u(vsPath(v))}): ${v.teaser}`),
    "",
    "## Open source",
    "",
    "- [septune on GitHub](https://github.com/Barbudda/septune): the CLI, the GitHub Action, the MCP server and the Claude Code plugin, MIT-licensed.",
    "- [Install the CLI](https://github.com/Barbudda/septune/releases/latest/download/septune.tgz): `npm install -g https://github.com/Barbudda/septune/releases/latest/download/septune.tgz`, then `septune audit <url>`.",
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
