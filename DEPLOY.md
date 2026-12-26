# Hosting the Septune website for free

Septune has no accounts, no database and no paid service behind it. The website
is a Next.js app that deploys to Vercel's free Hobby plan, which allows
non-commercial projects. Nothing in it calls an AI model or needs a key.

## 1. Import on Vercel
- Fork or push this repository to GitHub, then "Add New… → Project" on Vercel
  and import it. The Next.js preset is detected; no build config is needed.
- Domain: Vercel → Project → Settings → **Domains**. The code's absolute URLs
  use `NEXT_PUBLIC_APP_URL` (below). Without your own domain, the free
  `*.vercel.app` address works.

## 2. Environment variables (all optional)

| Variable | Effect |
|---|---|
| `NEXT_PUBLIC_APP_URL` | The site's origin, e.g. `https://www.septune.dev`. Canonicals, the sitemap, robots.txt and Open Graph use it. Baked in at build time: redeploy after changing it. Defaults to the Vercel production host. |
| `RANKFORGE_MCP_PUBLIC=1` | Opens the hosted MCP endpoint `/api/mcp` to anyone. SSRF protection still blocks internal hosts, and tools that crawl a site are capped per address per hour. |
| `RANKFORGE_MCP_KEY=<secret>` | Instead requires `Authorization: Bearer <secret>` on `/api/mcp`. |

Leave both MCP variables unset to keep `/api/mcp` closed: the local MCP server
(`npx -y septune mcp`) does the same job on the user's machine.

## 3. What runs on the server, and what bounds it

| Feature | Bound |
|---|---|
| Free audit (`/audit`) | 3 pages, 15 s crawl budget, 6 per hour per address |
| Noindex checker, llms.txt generator | 30 and 10 per hour per address |
| Hosted agent (`/api/mcp`) | Closed unless one of the variables above is set; 20 crawls per hour per address |

The CLI, the local MCP server, the Claude Code plugin and the GitHub Action run
on the user's machine or CI and cost the site nothing. The hourly limits live
in each server instance's memory, so they slow abuse down rather than count
exactly. A Hobby project has no payment method attached; Vercel's Hobby limits
page says what happens past its included usage. The CLI keeps working either way.

The site counts visits with Vercel Web Analytics (cookieless, see `/privacy`).
Turn it off in Vercel → Analytics if you don't want it.

## 4. Publishing a CLI release (maintainer)
1. Bump the version everywhere it is pinned, to the same number: `cli/package.json`,
   `VERSION` in `cli/src/index.ts`, the `version` default in `action.yml`,
   `server.json`, `plugin/.claude-plugin/plugin.json` and `plugin/scripts/mcp.mjs`.
2. `npm test`, then `cd cli && npm publish` (needs your own npm login;
   `prepublishOnly` builds the bundle).
3. Tag the commit `vX.Y.Z` and push the tag, so `uses: Barbudda/septune@vX.Y.Z`
   resolves. Update the version in the README examples.

## Changing the domain
1. Vercel → Domains: add the new domain, make it primary, redirect the others.
2. `NEXT_PUBLIC_APP_URL` → the new origin, then redeploy.
3. Search Console: add the new domain and submit `/sitemap.xml`.
4. The code: `src/lib/net/user-agent.ts`, `cli/src/index.ts` (`APP_URL`), the
   READMEs and this file.

## Note on the agent + localhost
A hosted agent audits public URLs: it crawls from Vercel and can't reach a
user's `localhost`. To audit a local dev server, use the CLI's MCP server on
that machine (`claude mcp add septune -- npx -y septune mcp`) or the Claude
Code plugin (`/plugin install septune@septune`).
