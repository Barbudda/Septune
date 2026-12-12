# Deploying Septune to Vercel

Sections 1 to 5 get the app running; section 6 is the checklist to go live and take payments.

Septune runs fully on Vercel. **No paid feature calls an AI model**: the
deterministic audit, mechanical fixes, monitoring and the extractive chatbot
need no key, so production runs without one (see "Costs and limits" at the
end). Follow this once.

## 1. Push to GitHub + import on Vercel
- Push this repo to GitHub, then "Add New… → Project" on Vercel and import it.
- Framework preset: **Next.js** (auto-detected). No build config needed.
- Domain: in Vercel → Project → Settings → **Domains**, `www.septune.dev` is
  the primary domain and `septune.dev` redirects to it. Every absolute URL in
  the code uses `https://www.septune.dev`. Changing domain later: see
  "Changing the domain" at the end.

## 2. Environment variables (Vercel → Project → Settings → Environment Variables)

**Required (the app needs Supabase for auth + data):**

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_APP_URL` | `https://www.septune.dev`. Canonicals, the sitemap, OG, emails, Stripe and Supabase links all use it. `NEXT_PUBLIC_*` values are baked in at build time: redeploy after changing it. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → API → publishable/anon key. All of the app's own data access runs through this under row-level security. Only the monitoring cron needs the secret key (section 5). |

**Optional: open the hosted agent (pick one).**

| Variable | Effect |
|---|---|
| `RANKFORGE_MCP_PUBLIC=1` | Opens the `/api/mcp` agent endpoint: anyone can connect their editor with no token. SSRF protection still blocks internal hosts, and tools that crawl a site are capped at 20 per hour per address. |
| `RANKFORGE_MCP_KEY=<secret>` | Instead requires this as an `Authorization: Bearer <secret>` header. |

**Optional: generative extras. Leave unset in production.**

| Variable | Effect |
|---|---|
| `ANTHROPIC_API_KEY` | Adds AI fixes for judgment-heavy issues (3 model calls per fix), a content-quality pass on in-app audits (1 call per audit) and a generative chatbot (1 call per message), all billed per token. No paid feature needs it. If you set it, set a monthly spend limit in the Claude Console first (see "Costs and limits"). |

> Do **not** set `RANKFORGE_LLM` (ollama/claude-cli) on Vercel. Those are local-only.

## 3. Supabase setup (once)
- **Run the migrations** in `supabase/migrations/` (SQL editor, in order `0001 → 0002 → 0003 → 0004 → 0005 → 0006 → 0007`). Each one is safe to run again, so when in doubt, run them all. `0003` (hardening/unique indexes) is required for correct upserts; `0004` creates the monitoring tables; `0005` adds billing and locks plan, billing and check-result columns against users; `0006` stores pre-orders; `0007` indexes `user_id` where RLS filters on it.
- **Auth → URL Configuration**: set **Site URL** to `https://www.septune.dev`,
  and add `https://www.septune.dev/**` to **Redirect URLs** (so email
  confirmation and password reset land back on the site). A Site URL on a
  domain that no longer resolves breaks every confirmation link.
- Keep **Confirm email** on (Auth → Providers → Email). Real users only get the
  email once your own SMTP sender is set (section 6, step 3).

## 4. Deploy & share
- Deploy. Send your friend the Vercel URL. They can:
  - **Sign up** → **Dashboard**.
  - **Connect a repository** (name + a production URL) and **Run an audit**. The
    deterministic engine crawls that public URL and reports real issues.
  - Open the audit → **Prepare fixes** → review the per-file diffs → **Open PR**.
  - Ask the **support chatbot** (bottom-right) anything about Septune.
  - **Use in your editor** (top-right button): connect Claude Code / Cursor / VS
    Code to the hosted agent and audit **any public site** from their editor.

## 5. Monitoring (the paid feature)

Septune checks each monitored site on a schedule, compares the check with the
previous one and sends alerts. It needs, on top of sections 2 and 3:

| Variable | Value |
|---|---|
| `CRON_SECRET` | A long random string (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). Vercel Cron sends it as a Bearer token; `/api/cron/monitor` refuses any other caller. |
| `SUPABASE_SECRET_KEY` | Supabase → API → secret key. Server-only: the cron reads every monitor across accounts. Never prefix it with `NEXT_PUBLIC_`. |
| `RESEND_API_KEY` | resend.com → API Keys. Without it, checks still run and are stored, but no email goes out. |
| `RANKFORGE_ALERT_FROM` | Optional sender, e.g. `Septune <alerts@your-domain.com>`, on a domain verified in Resend. Until then Resend only delivers to the account owner's address. |
| `CRUX_API_KEY` | Optional: Core Web Vitals of real users (Google Cloud → APIs → Chrome UX Report API). |
| `NEXT_PUBLIC_RANKFORGE_BILLING` | Leave unset until payments work: Pro and Studio buttons lead to the pre-order page. Set to `open` to switch them to checkout. |

- The schedule lives in `vercel.json` (`/api/cron/monitor` every day at 07:00 UTC).
  Vercel Hobby allows one run per day, which is what daily plans need.
- **Vercel Hobby forbids commercial use**: move to Vercel Pro before turning on
  billing.
- `/admin/system` shows what is still missing until all of it is in place.

## 6. Go live: taking payments

Do it in this order. Open the operator console first (below): its System page
(`/admin/system`) shows what is still missing, never a key's value.

**Operator console**
- `npm run admin:setup` asks for a console password and prints two values:
  put `SEPTUNE_ADMIN_PASSWORD_HASH` and `SEPTUNE_ADMIN_TOTP_SECRET` in Vercel
  (Production, marked Sensitive), with `RANKFORGE_ADMIN_EMAILS` set to the
  address of your own Septune account. Add the secret to an authenticator app.
- Sign in at `/login`, then open `/admin`. Everyone else gets the ordinary
  404, and so do you until you're signed in and the three values are set.
- Lost the password or the phone: run the command again and replace the two
  values. That also closes every open console session.

**Supabase**
1. Run the migrations that aren't on the database yet, in order, up to
   `supabase/migrations/0013_ownership.sql` (SQL editor; each one can be
   run twice without harm).
   In Auth → Providers → Email, keep **Confirm email** on and turn on
   **Require current password** for password changes: the app relies on both.
2. Auth → URL Configuration: **Site URL** `https://www.septune.dev`, and
   `https://www.septune.dev/**` in **Redirect URLs**.
3. Auth → Emails → **SMTP Settings**: connect your own sender. Supabase's
   built-in sender only delivers to your organization's members, two emails an
   hour: without custom SMTP, real users never get their confirmation email.
   With Resend: host `smtp.resend.com`, port `465`, user `resend`, password a
   Resend API key, sender e.g. `Septune <hello@septune.dev>` once
   `septune.dev` is verified in Resend (the same domain serves the alerts).

**Stripe**
4. Activate the account (business details, bank account). Stripe checks the
   site for terms, refunds and contact details: `/terms` covers paid plans,
   cancellation and refunds; `/privacy` the data; `/legal` the publisher (step 9).
5. Test mode first: put an `sk_test_…` key in `.env.local`, then run
   `npm run stripe:setup -- --webhook-url https://www.septune.dev/api/stripe/webhook`.
   It creates the Pro and Studio prices, the customer portal and the webhook,
   and prints `STRIPE_WEBHOOK_SECRET` and `STRIPE_PORTAL_CONFIGURATION`.
   Test a checkout with the card `4242 4242 4242 4242`.
6. Live: same command with the `sk_live_…` key; put the live values in Vercel
   (Production).
7. If you're under the VAT exemption (franchise en base), add
   "TVA non applicable, art. 293 B du CGI" to the invoice footer (Stripe →
   Settings → Invoices). If you charge VAT, set up Stripe Tax and
   `STRIPE_AUTOMATIC_TAX=1`.

**Vercel**
8. Move the project to Vercel Pro: Hobby forbids commercial use.
9. Production variables: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
   `STRIPE_PORTAL_CONFIGURATION`, `SUPABASE_SECRET_KEY`, `CRON_SECRET`,
   `RESEND_API_KEY`, `RANKFORGE_ALERT_FROM`, `RANKFORGE_ADMIN_EMAILS`, and the
   publisher details `LEGAL_NAME`, `LEGAL_STATUS`, `LEGAL_ADDRESS`,
   `LEGAL_SIRET`, `LEGAL_EMAIL` (`LEGAL_VAT`, `LEGAL_PHONE` optional). `/legal`
   stays hidden until the first four are set.
10. When the checklist is green: `NEXT_PUBLIC_RANKFORGE_BILLING=open`, redeploy.
    Checkout replaces the pre-order buttons on `/billing` and the pricing page.
11. Tell the people who pre-ordered: `npm run preorders:notify` lists them,
    `npm run preorders:notify -- --send` emails each one once (through Resend)
    and marks them notified. Run it after step 10, not before.

**Selling to consumers?** If individuals (not only businesses) can subscribe,
the 14-day withdrawal right in `/terms` applies, and French law requires a
consumer mediator named on the site. Selling to professionals only avoids
both, but has to be stated and enforced at checkout. Decide before step 10.

## 7. GitHub App (optional: real pull requests)
Without it, "Open PR" saves a preview and says so on screen; monitoring and audits don't need it. With it, a
repository covered by the app gets a real pull request: Septune creates a new `septune/...` branch, commits
the patch to it and opens the PR (a draft or a ready PR, depending on the repository's modification level).
It never writes to the default branch, never force-pushes, and refuses `.github/workflows`. An edit is only
applied when the template's context is found exactly once in the real file; otherwise no PR is opened and the
message says to apply it by hand. Nothing in this section contacts GitHub until the keys below are set.

1. **Run `supabase/migrations/0011_github.sql`** (SQL editor) and make sure `SUPABASE_SECRET_KEY` is set:
   installations and real pull requests are written with the service-role key only.
2. **Create the app**: GitHub → Settings → Developer settings → GitHub Apps → New GitHub App (on your
   account, or on the organization that owns Septune).
   - **GitHub App name**: `Septune` (the URL slug it gets, `github.com/apps/<slug>`, is `GITHUB_APP_SLUG`).
   - **Homepage URL**: `https://www.septune.dev`
   - **Callback URL**: `https://www.septune.dev/api/github/callback`
   - **Request user authorization (OAuth) during installation**: checked. This is what lets Septune confirm
     that the person coming back from GitHub really has access to the installation; without it the
     connection is refused. Leave **Setup URL** empty (GitHub greys it out once the box is checked).
   - **Expire user authorization tokens**: leave on. Septune uses the user token once and never stores it.
   - **Webhook**: Active. **Webhook URL** `https://www.septune.dev/api/github/webhook`, and a long random
     **Webhook secret** (`GITHUB_WEBHOOK_SECRET`). Installation events (deleted, suspend, unsuspend) are
     sent to every app automatically; add the **Pull request** event below.
   - **Repository permissions**, and nothing else: **Contents: Read and write**, **Pull requests: Read and
     write**, **Metadata: Read-only** (always on). No account permissions, no Workflows permission.
   - **Subscribe to events**: **Pull request**. It keeps the status of each PR (open, merged, closed) and of
     its issues up to date.
   - **Where can this app be installed**: Any account.
3. After creating it, note the **App ID**, the **Client ID**, then **Generate a new client secret** and
   **Generate a private key** (a `.pem` file).
4. **Vercel environment variables** (Production, then redeploy):

   | Variable | Value |
   |---|---|
   | `GITHUB_APP_ID` | the App ID |
   | `GITHUB_APP_SLUG` | the slug from the app's public URL |
   | `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | from step 3 |
   | `GITHUB_WEBHOOK_SECRET` | the secret from step 2 |
   | `GITHUB_APP_PRIVATE_KEY` | the `.pem`: paste it with its line breaks written `\n`, or encode the whole file in base64 (`base64 -w0 key.pem`) |

   All six are needed; with one missing, Settings says GitHub isn't set up and every PR stays a preview.
   `RANKFORGE_MODE` has no effect on this.
5. **Try it**: Settings → GitHub connection → Connect GitHub → install on one test repository → back in
   Settings the account shows as Connected. Connect that repository (Connect a site → GitHub repository),
   run an audit, prepare a fix, open the PR. On GitHub, **Advanced → Recent Deliveries** on the app shows
   the webhook calls and their answers.

How it protects accounts: `installation_id` in the return URL can be forged, so the callback checks the
`state` cookie, exchanges the OAuth `code`, and asks GitHub (`GET /user/installations`) whether that user can
access the installation before saving it. An installation already linked to another Septune account is not
moved. Opening a PR is only allowed on a repository whose owner matches one of the user's own installations.
Uninstalling the app on GitHub removes the link through the webhook.

## Costs and limits
**Without any AI key**, everything that's sold works: the deterministic audit
(crawl, rules, link graph, measured images and links, content analysis),
mechanical fixes (robots, sitemap, viewport, lang, canonical, schema,
OpenGraph), the change report, monitoring and alerts, and the chatbot
(extractive answers from the docs). Judgment-heavy fixes go through the user's
own coding assistant with the Septune agent, on their subscription.

What runs on our servers, and what bounds it:

| Feature | Bound |
|---|---|
| Free audit (`/audit`) | 3 pages, 15 s crawl budget, 6 per hour per address |
| Noindex checker, llms.txt generator | 30 and 10 per hour per address |
| Hosted agent (`/api/mcp`) | Closed unless `RANKFORGE_MCP_PUBLIC` or `RANKFORGE_MCP_KEY`; 20 crawls per hour per address |
| Support chat (`/api/chat`) | 30 messages per hour per address |
| In-app audits | 10 per hour per user |
| Monitoring | The plan's sites, pages and frequency; "Check now" at most every 3 minutes per site |

The CLI, the local MCP server, the Claude Code plugin and the GitHub Action
run on the user's machine or CI: they cost nothing here. The hourly limits
live in each server instance's memory, so they slow abuse down rather than
count exactly.

Spend caps outside the code:
- **Vercel Pro → Settings → Billing → Spend Management**: set an on-demand
  budget; Vercel emails at 50, 75 and 100 %. "Pause Production Deployments"
  also exists, but it takes the whole site down, monitoring included.
- **If you ever set `ANTHROPIC_API_KEY`**: set a monthly spend limit first
  (platform.claude.com/settings/billing, "Spend limits"). Past it, the API
  refuses and Septune falls back to its deterministic answers.

## Changing the domain
1. Vercel → Domains: add the new domain, make it primary, redirect the others.
2. `NEXT_PUBLIC_APP_URL` → the new origin, then redeploy.
3. Supabase → Auth → URL Configuration: Site URL and Redirect URLs.
4. Resend: verify the new domain, then update `RANKFORGE_ALERT_FROM`.
5. Stripe: edit the webhook endpoint URL (Developers → Webhooks).
6. Search Console: add the new domain and submit `/sitemap.xml`. File a change
   of address only if the old domain still exists and redirects.
7. The code: `src/lib/net/user-agent.ts`, `cli/src/index.ts` (`APP_URL`), the
   READMEs, `scripts/public/` and this file. Then re-export the public repo.

## Note on the agent + localhost
A **hosted** agent audits **public URLs**: it crawls from Vercel and can't reach
a user's `localhost`. To audit a local dev server, use the open-source CLI's MCP
server on that machine (`claude mcp add septune -- npx -y septune mcp`)
or the Claude Code plugin (`/plugin install septune@septune`).
