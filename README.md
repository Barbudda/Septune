# Septune

[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE) [![node](https://img.shields.io/badge/node-%E2%89%A518-green)](https://nodejs.org) [![MCP](https://img.shields.io/badge/MCP-server-708cff)](https://www.septune.dev/docs/agent)

> **Free and open source, for good.** No account, no paid plan, no telemetry. This repository holds everything: the audit engine, the CLI, the GitHub Action, the MCP server and the website at [www.septune.dev](https://www.septune.dev). The full CLI guide is in [cli/README.md](cli/README.md).

**Deterministic technical-SEO audit for your site, from the terminal, your CI, or your editor, plus a weekly check of production from a scheduled GitHub Action. No AI required, no API keys, no telemetry in the CLI.**

```bash
npm install -g https://github.com/Barbudda/septune/releases/latest/download/septune.tgz
septune audit https://your-site.com
```

Septune crawls a site the way a search engine sees it, **measures** every technical-SEO issue (it doesn't guess), and prints a scored report with the exact affected URLs, plus ready-to-apply patches for the mechanical ones.

```
Septune audit  https://your-site.com/
25 pages · 6.2s · deterministic, no AI, no external API
every linked page crawled · 31 sitemap URLs

Score  87/100
  metadata          ███████████░   93
  indexing          █████████░░░   76
  structure         ███████████░   95
  images            ████████████  100
  schema            ███████████░   96
  internal-linking  ██████████░░   86
  performance       ████████████   96
  framework         ████████████  100

Issues (8)
  CRITICAL Pages set to noindex (1)
           1 pages carry a noindex directive (robots meta tag or X-Robots-Tag header).
           → /pricing
  MEDIUM   Pages missing a canonical URL (2) · fix template
           2 of 24 indexable pages declare no canonical.
           → /about, /blog
  MEDIUM   Missing internal links between related pages (8)
           8 high-similarity internal-link opportunities (computed from on-site content).
           → /, /pricing, /docs +5 more
  …

Site signals  1 orphan page · max click depth 2 · 8 internal-link suggestions

✚ 2 issues have a ready patch: septune fix <ruleId> --framework <fw>
```

## Why deterministic

Most of technical SEO is something your **code controls** and something a machine can **check by measuring**, so Septune does exactly that. Every finding comes with evidence from the page. Nothing is hallucinated, nothing needs a model, nothing phones home. It runs in seconds, for free, forever.

What it measures on every crawl:

- **Metadata**: missing/duplicate titles and descriptions, length, OpenGraph & Twitter cards
- **Indexing**: canonicals (missing or pointing elsewhere), `noindex`, `<html lang>`, redirect chains, near-duplicate content (shingles)
- **Structure**: H1s, skipped heading levels, thin pages, readability, keyword stuffing, title↔content alignment (TF-IDF)
- **Images**: missing alt, missing dimensions (CLS), lazy-loading, **real byte weights** and legacy formats (measured over HTTP)
- **Structured data**: missing JSON-LD, invalid schema.org (required properties), homepage Organization/WebSite
- **Internal linking**: orphan pages, click depth, **broken links (real HTTP status)**, generic anchors, and semantic link suggestions from an internal link graph + local embeddings
- **Performance**: TTFB, render-blocking resources, oversized HTML, viewport, mixed content
- **Framework**: sitemap/robots presence and conventions for Next.js, Nuxt, Astro, SvelteKit, Remix, Vite, MDX, static

## Install & use

Node 18+, zero dependencies. Septune isn't on npm: each GitHub release carries the package as `septune.tgz`, which npm installs straight from its URL (run it again to update).

```bash
npm install -g https://github.com/Barbudda/septune/releases/latest/download/septune.tgz
septune audit https://your-site.com
septune audit http://localhost:3000        # your dev server, before you deploy
septune audit https://your-site.com --pages 12 --framework astro
septune audit https://your-site.com --json  # machine-readable
septune diff https://your-site.com http://localhost:3000   # what your change breaks
septune watch https://your-site.com         # compare with a saved baseline
```

### Gate your CI

Comment on every pull request with what changed compared with production, and fail it when the preview would drop pages from search (new `noindex`, pages that start failing, robots.txt blocking Google):

```yaml
- uses: Barbudda/septune@v0.3.0
  with:
    url: ${{ steps.deploy.outputs.preview-url }}
    baseline-url: https://your-site.com
```

Or gate on the score alone: `septune audit https://staging.your-site.com --fail-under 80`.

### Ready-to-apply patches

Mechanical issues get a real, framework-idiomatic diff, with no model involved:

```bash
septune fix framework-robots-missing --framework nextjs
septune fix indexing-canonical-missing --framework astro --url https://your-site.com
septune rules   # the full catalog
```

## In your editor (MCP)

Septune also ships as an **MCP server**, so Claude Code, Cursor, VS Code or Windsurf can run the audit, compare your local version with production, get fix templates, then patch the repo they already have open. Septune does the measuring; your assistant does the reasoning.

```bash
# Claude Code plugin (MCP tools + /septune:seo and /septune:check)
/plugin marketplace add Barbudda/septune
/plugin install septune@septune

# or the bare MCP server, in any client
claude mcp add septune -- npx -y https://github.com/Barbudda/septune/releases/latest/download/septune.tgz mcp
```

Then: *"Use septune to audit http://localhost:3000 and fix what you find."*
Setup for every client → [www.septune.dev/docs/agent](https://www.septune.dev/docs/agent)

## Watch production for free

Your next deploy can still break production when nobody runs the CLI. A scheduled GitHub Action in your own repository does the watching: it audits production every week, compares it with a baseline you committed, and fails when something critical changes (pages that start failing, a new `noindex`, robots.txt blocking Google, the sitemap gone). GitHub then sends its usual "workflow failed" notification. Nothing runs on Septune's side, and nothing is paid.

1. Save a baseline once, from your machine (with the CLI installed as above), and commit it:

   ```bash
   septune watch https://your-site.com --baseline .septune/baseline.json
   git add .septune/baseline.json && git commit -m "SEO baseline"
   ```

2. Add the workflow:

   ```yaml
   # .github/workflows/seo-watch.yml
   name: SEO watch
   on:
     schedule:
       - cron: "0 7 * * 1"   # every Monday, 07:00 UTC
     workflow_dispatch:
   permissions:
     contents: read
   jobs:
     watch:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
           with:
             node-version: 20
         - run: npx --yes https://github.com/Barbudda/septune/releases/download/v0.3.0/septune.tgz watch https://your-site.com --baseline .septune/baseline.json --markdown "$GITHUB_STEP_SUMMARY" --no-color
   ```

When a change is intended, refresh the baseline: run the step-1 command again with `--update` and commit the file. `--fail-on new` fails on any new issue above low impact, not only the critical ones. Core Web Vitals of real users are included when the job has a `CRUX_API_KEY` secret (a free Google API key) and runs with `--vitals`.

Wondering what ChatGPT's crawlers get from your page? [www.septune.dev/tools/ai-view](https://www.septune.dev/tools/ai-view) shows the text that arrives without JavaScript.

No install at all? [www.septune.dev/audit](https://www.septune.dev/audit) runs the engine on a few pages of any public URL, with no signup.

## Run it yourself

```bash
git clone https://github.com/Barbudda/septune
cd septune && npm install
npm run cli:build && node cli/dist/index.js audit https://example.com   # the CLI
npm run dev                                                               # the website on :3000
npm test                                                                  # CLI end-to-end, engine and content tests
```

Neither the CLI nor the website needs a key or a database. Fork it, run it in your CI, ship it inside your own tools: the MIT license allows all of it. `DEPLOY.md` explains how to host your own copy of the website for free.

## How it's built

One repository, one engine. The audit engine is plain TypeScript with no framework coupling. The CLI bundles it straight from `src/lib/audit`, so the terminal, the website and the editor agent can never drift apart. The website is a Next.js / TypeScript app.

| | |
|---|---|
| `src/lib/agents/crawl.ts` | breadth-first crawler seeded by the sitemap, honours robots.txt (SSRF-guarded when hosted) |
| `src/lib/audit/engine.ts` | 69 rules over the parsed pages (`catalog.ts` lists them) |
| `src/lib/audit/indexing-checks.ts` | robots.txt, hreflang, canonical targets, soft 404s, sitemap hygiene, HTTPS certificate |
| `src/lib/audit/snapshot.ts` | snapshots and diffs: what changed between two versions of a site |
| `src/lib/audit/link-graph.ts` | orphans, click depth, internal PageRank |
| `src/lib/audit/resource-probe.ts` | real image weights, link statuses, redirect chains |
| `src/lib/audit/content-intel.ts` | TF-IDF topics, readability, near-duplicates |
| `src/lib/audit/deterministic-fix.ts` | framework-idiomatic patch templates |
| `src/app/api/mcp/route.ts` | the hosted MCP server (stateless, zero deps) |
| `cli/` | the terminal CLI |

## Honest notes

- Septune never promises search rankings. It fixes the technical layer your repository controls, which is the part that's checkable.
- Green in reports means *measured*. A finding always cites evidence from the page.
- It's a project by one person, given away. Issues and pull requests are welcome; there is no support contract behind it.

## License

MIT
