// GitHub App : application du patch, ouverture de la PR, signature du webhook et
// vérification de propriété de l'installation, avec un faux GitHub (fetch simulé)
// et une fausse base. Le vrai code est empaqueté avec esbuild, comme billing.test.
// Couvre aussi les droits (écriture exigée sur le dépôt, identité GitHub vérifiée)
// et les correctifs sur de vrais fichiers de projet (Next, Astro, Nuxt, HTML), dont
// la syntaxe est vérifiée avec le module typescript.
// Aucun appel réseau, aucune base réelle.
// Run: npm run test:github
import { test, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHmac, generateKeyPairSync, verify } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const PEM = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const SECRET = "whsec_github_test";

let app, patch, openPr, install, webhook, names, access, fixes;

before(async () => {
  const outDir = mkdtempSync(join(tmpdir(), "rf-github-"));
  const names_ = ["app", "patch", "open-pr", "install", "webhook", "repo-name", "access"];
  await build({
    entryPoints: names_.map((n) => join(ROOT, `src/lib/github/${n}.ts`)),
    outdir: outDir,
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node18",
    tsconfig: join(ROOT, "tsconfig.json"),
    logLevel: "silent",
  });
  const load = (n) => import(pathToFileURL(join(outDir, `${n}.js`)).href);
  [app, patch, openPr, install, webhook, names, access] = await Promise.all(names_.map(load));
  // Les vrais modèles de correctifs : les tests partent de leur diff, pas d'une copie.
  await build({
    entryPoints: [join(ROOT, "src/lib/audit/deterministic-fix.ts")],
    outfile: join(outDir, "fixes/deterministic-fix.js"),
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node18",
    tsconfig: join(ROOT, "tsconfig.json"),
    logLevel: "silent",
  });
  fixes = await load("fixes/deterministic-fix");
});

beforeEach(() => {
  process.env.GITHUB_APP_ID = "12345";
  process.env.GITHUB_APP_PRIVATE_KEY = PEM;
  process.env.GITHUB_APP_SLUG = "septune-app";
  process.env.GITHUB_CLIENT_ID = "Iv1.client";
  process.env.GITHUB_CLIENT_SECRET = "client-secret";
  process.env.GITHUB_WEBHOOK_SECRET = SECRET;
});

// ── helpers ────────────────────────────────────────────────────────────
const newFileDiff = (path, lines) =>
  [`diff --git a/${path} b/${path}`, `new file mode 100644`, `--- /dev/null`, `+++ b/${path}`, `@@ -0,0 +1,${lines.length} @@`, ...lines.map((l) => `+${l}`)].join("\n");
const editDiff = (path, hunk) => [`diff --git a/${path} b/${path}`, `--- a/${path}`, `+++ b/${path}`, `@@ context @@`, ...hunk].join("\n");

const json = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/**
 * Un faux api.github.com. `files` = contenu de la branche par défaut ; `branches` = branches déjà là.
 * `fail` : « METHODE chemin-sans-query » → statut à renvoyer à la place de la réponse normale.
 */
function fakeGithub({ files = {}, branches = [], openPrs = [], fail = {}, draftRefused = false, perms = { octo: { id: 1001, role: "write" } } } = {}) {
  const calls = [];
  const written = {}; // branche → { chemin → contenu }
  const refs = new Set(["main", ...branches]);
  const f = async (url, init = {}) => {
    const u = new URL(url);
    const method = init.method ?? "GET";
    const path = decodeURIComponent(u.pathname);
    const body = init.body ? JSON.parse(init.body) : undefined;
    const call = { method, path, query: u.searchParams, body, headers: init.headers };
    calls.push(call);
    assert.equal(u.host, "api.github.com");
    assert.equal(init.headers["x-github-api-version"], "2022-11-28");
    assert.ok(init.signal, "every call carries a timeout signal");
    const forced = fail[`${method} ${path}`];
    if (forced) return json(forced, { message: `forced ${forced}` });

    if (path === "/app/installations/77/access_tokens") return json(201, { token: "ghs_installation" });
    const m = path.match(/^\/repos\/acme\/site(\/.*)?$/);
    if (!m) return json(404, { message: "Not Found" });
    const rest = m[1] ?? "";
    assert.equal(init.headers.authorization, "Bearer ghs_installation");
    const who = rest.match(/^\/collaborators\/([^/]+)\/permission$/);
    if (who) {
      const p = perms[who[1]];
      if (!p) return json(404, { message: "Not Found" });
      const base = { admin: "admin", maintain: "write", write: "write", triage: "read", read: "read" }[p.role] ?? p.base ?? "none";
      return json(200, { permission: base, role_name: p.role, user: p.id === null ? null : { login: who[1], id: p.id } });
    }
    if (rest === "" && method === "GET") return json(200, { full_name: "Acme/Site", default_branch: "main", archived: false });
    if (rest === "/git/ref/heads/main") return json(200, { object: { sha: "headsha" } });
    if (rest.startsWith("/contents/") && method === "GET") {
      const p = rest.slice("/contents/".length);
      assert.equal(u.searchParams.get("ref"), "headsha", "files are read at the head being branched");
      if (!(p in files)) return json(404, { message: "Not Found" });
      return json(200, { type: "file", sha: `sha_${p}`, size: files[p].length, encoding: "base64", content: Buffer.from(files[p]).toString("base64") });
    }
    if (rest === "/git/refs" && method === "POST") {
      const name = body.ref.replace("refs/heads/", "");
      if (refs.has(name)) return json(422, { message: "Reference already exists" });
      refs.add(name);
      return json(201, { ref: body.ref });
    }
    if (rest.startsWith("/contents/") && method === "PUT") {
      assert.notEqual(body.branch, "main", "never writes to the default branch");
      assert.ok(refs.has(body.branch));
      (written[body.branch] ??= {})[rest.slice("/contents/".length)] = Buffer.from(body.content, "base64").toString("utf8");
      return json(201, { content: {} });
    }
    if (rest.startsWith("/pulls") && method === "GET") return json(200, openPrs.filter((p) => u.searchParams.get("head") === `acme:${p.head}`));
    if (rest === "/pulls" && method === "POST") {
      if (draftRefused && body.draft) return json(422, { message: "Validation Failed", errors: [{ message: "Draft pull requests are not supported in this repository." }] });
      return json(201, { number: 42, html_url: "https://github.com/acme/site/pull/42", draft: body.draft });
    }
    if (rest.startsWith("/git/refs/heads/") && method === "DELETE") {
      const name = rest.slice("/git/refs/heads/".length);
      assert.notEqual(name, "main", "never deletes the default branch");
      refs.delete(name);
      return new Response(null, { status: 204 });
    }
    return json(404, { message: `unhandled ${method} ${rest}` });
  };
  return { f, calls, written, refs, writes: () => calls.filter((c) => c.method !== "GET" && !c.path.includes("access_tokens")) };
}

const ACTOR = { githubUserId: 1001, githubLogin: "octo", ownsAccount: false };

const input = (diff, over = {}) => ({
  installationId: 77,
  owner: "acme",
  repo: "site",
  actor: ACTOR,
  diff,
  branch: "septune/seo-viewport-abc123",
  title: "Fix: viewport",
  body: "body",
  draft: true,
  excludedPaths: [],
  ...over,
});

const LAYOUT = `import "./globals.css";

export default function RootLayout({ children }) {
  return (
    <html>
      <body>{children}</body>
    </html>
  );
}
`;

// ── JWT et configuration ───────────────────────────────────────────────
test("the app JWT is a valid RS256 token with the app id and a short life", () => {
  const jwt = app.createAppJwt("12345", PEM, 1_800_000_000);
  const [h, b, s] = jwt.split(".");
  assert.deepEqual(JSON.parse(Buffer.from(h, "base64url")), { alg: "RS256", typ: "JWT" });
  const claims = JSON.parse(Buffer.from(b, "base64url"));
  assert.equal(claims.iss, "12345");
  assert.equal(claims.iat, 1_800_000_000 - 60);
  assert.ok(claims.exp - 1_800_000_000 <= 600, "GitHub caps the life at 10 minutes");
  assert.ok(verify("RSA-SHA256", Buffer.from(`${h}.${b}`), publicKey, Buffer.from(s, "base64url")));
});

test("the private key is accepted with escaped newlines, quotes, or as base64", () => {
  const escaped = `"${PEM.trim().replace(/\n/g, "\\n")}"`;
  for (const key of [escaped, Buffer.from(PEM).toString("base64")]) {
    const [h, b, s] = app.createAppJwt("1", key).split(".");
    assert.ok(verify("RSA-SHA256", Buffer.from(`${h}.${b}`), publicKey, Buffer.from(s, "base64url")));
  }
});

test("availability depends on the keys alone, not on RANKFORGE_MODE", () => {
  process.env.RANKFORGE_MODE = "mock";
  assert.equal(app.githubAppConfigured(), true);
  delete process.env.GITHUB_APP_SLUG;
  assert.equal(app.githubAppConfigured(), false, "a missing key means unavailable");
  process.env.GITHUB_APP_SLUG = "not a slug/../";
  assert.equal(app.githubAppConfigured(), false, "the slug ends up in a URL: refuse anything odd");
});

test("the installation token is limited to one repository and three permissions", async () => {
  const gh = fakeGithub();
  const token = await app.installationToken(77, "site", gh.f);
  assert.equal(token, "ghs_installation");
  const call = gh.calls[0];
  assert.deepEqual(call.body, { repositories: ["site"], permissions: { contents: "write", pull_requests: "write", metadata: "read" } });
  const [h, b, s] = call.headers.authorization.replace("Bearer ", "").split(".");
  assert.ok(verify("RSA-SHA256", Buffer.from(`${h}.${b}`), publicKey, Buffer.from(s, "base64url")), "authenticated with the app JWT");
});

// ── application du patch ───────────────────────────────────────────────
test("a new file is created, on a new branch, as a draft, never on main", async () => {
  const gh = fakeGithub();
  const code = ["export default function robots() {", "  return { rules: { userAgent: '*' } };", "}"];
  const res = await openPr.openGithubPullRequest(input(newFileDiff("app/robots.ts", code)), gh.f);
  assert.equal(res.ok, true, JSON.stringify(res));
  assert.equal(res.number, 42);
  assert.equal(res.url, "https://github.com/acme/site/pull/42");
  assert.equal(res.draft, true);
  assert.equal(res.branch, "septune/seo-viewport-abc123");
  assert.equal(res.repoFullName, "Acme/Site");
  assert.equal(gh.written[res.branch]["app/robots.ts"], `${code.join("\n")}\n`);
  assert.deepEqual(res.files.map((f) => [f.path, f.additions, f.deletions]), [["app/robots.ts", 3, 0]]);
  const pr = gh.calls.find((c) => c.path.endsWith("/pulls") && c.method === "POST");
  assert.equal(pr.body.base, "main");
  assert.equal(pr.body.draft, true);
  assert.deepEqual(
    gh.calls.filter((c) => c.method === "POST" && c.path.endsWith("/git/refs")).map((c) => c.body.sha),
    ["headsha"],
    "the branch starts from the default branch head",
  );
});

test("a new file that already exists is never overwritten", async () => {
  const gh = fakeGithub({ files: { "app/robots.ts": "// mine" } });
  const res = await openPr.openGithubPullRequest(input(newFileDiff("app/robots.ts", ["x"])), gh.f);
  assert.equal(res.ok, false);
  assert.match(res.error, /already exists/);
  assert.equal(gh.writes().length, 0, "nothing was written, no branch either");
});

test("an edit applies when its context is found exactly once, keeping the file's indentation", async () => {
  const gh = fakeGithub({ files: { "app/layout.tsx": LAYOUT } });
  const diff = editDiff("app/layout.tsx", [`-  <html>`, `+  <html lang="en">`]);
  const res = await openPr.openGithubPullRequest(input(diff, { draft: false }), gh.f);
  assert.equal(res.ok, true, JSON.stringify(res));
  assert.equal(gh.written[res.branch]["app/layout.tsx"], LAYOUT.replace("    <html>", '    <html lang="en">'));
  const put = gh.calls.find((c) => c.method === "PUT");
  assert.equal(put.body.sha, "sha_app/layout.tsx", "updates the blob it read");
});

test("an edit keeps CRLF line endings and the final newline", () => {
  const original = "a\r\n  <html>\r\nb\r\n";
  const parsed = patch.parseUnifiedDiff(editDiff("x.html", [`-  <html>`, `+  <html lang="en">`]));
  const out = patch.applyEdit(parsed.files[0], original);
  assert.equal(out.ok, true);
  assert.equal(out.content, 'a\r\n  <html lang="en">\r\nb\r\n');
});

test("an edit with an invented context is refused, and nothing is written", async () => {
  const gh = fakeGithub({ files: { "app/layout.tsx": LAYOUT } });
  const diff = editDiff("app/layout.tsx", [
    `-import type { Metadata } from "next";`,
    `+import type { Metadata, Viewport } from "next";`,
    ` export const metadata: Metadata = {`,
    `   /* ...existing metadata... */`,
    ` };`,
  ]);
  const res = await openPr.openGithubPullRequest(input(diff), gh.f);
  assert.equal(res.ok, false);
  assert.match(res.error, /doesn't match the template/);
  assert.match(res.error, /by hand/);
  assert.equal(gh.writes().length, 0, "no branch, no commit, no pull request");
});

test("an ambiguous context is refused", async () => {
  const twice = `<head>\n</head>\n<head>\n</head>\n`;
  const gh = fakeGithub({ files: { "index.html": twice } });
  const diff = editDiff("index.html", [`   <head>`, `+    <meta name="viewport" content="width=device-width, initial-scale=1" />`, `   </head>`]);
  const res = await openPr.openGithubPullRequest(input(diff), gh.f);
  assert.equal(res.ok, false);
  assert.match(res.error, /several places/);
  assert.equal(gh.writes().length, 0);
});

test("an edit of a file that doesn't exist is refused", async () => {
  const gh = fakeGithub();
  const res = await openPr.openGithubPullRequest(input(editDiff("app/layout.tsx", [`-a`, `+b`])), gh.f);
  assert.equal(res.ok, false);
  assert.match(res.error, /doesn't exist/);
  assert.equal(gh.writes().length, 0);
});

test("one bad file in a multi-file diff stops everything before any write", async () => {
  const gh = fakeGithub({ files: { "app/layout.tsx": LAYOUT } });
  const diff = [newFileDiff("app/robots.ts", ["x"]), editDiff("app/layout.tsx", [` nothing like this`, `+x`])].join("\n");
  const res = await openPr.openGithubPullRequest(input(diff), gh.f);
  assert.equal(res.ok, false);
  assert.equal(gh.writes().length, 0, "the new file isn't committed alone");
});

// ── chemins ────────────────────────────────────────────────────────────
test("unsafe paths are refused before any network call", async () => {
  const bad = ["../outside.txt", "a/../../b", "/etc/passwd", ".github/workflows/ci.yml", ".GitHub/Workflows/x.yml", ".git/config", "a\\b.txt", "a//b", "./x.txt", "src/"];
  for (const path of bad) {
    const gh = fakeGithub();
    const res = await openPr.openGithubPullRequest(input(newFileDiff(path, ["x"])), gh.f);
    assert.equal(res.ok, false, `${path} must be refused`);
    assert.equal(gh.calls.length, 0, `${path}: no call reached GitHub`);
  }
  assert.equal(patch.validateRepoPath("app/robots.ts"), null);
  assert.equal(patch.validateRepoPath("public/.well-known/security.txt"), null);
  assert.equal(patch.validateRepoPath(".github/dependabot.yml"), null, "only workflows are off limits");
});

test("excluded paths from the settings are respected", async () => {
  const gh = fakeGithub();
  const res = await openPr.openGithubPullRequest(input(newFileDiff("legacy/robots.txt", ["x"]), { excludedPaths: ["legacy/"] }), gh.f);
  assert.equal(res.ok, false);
  assert.match(res.error, /excluded paths/);
  assert.equal(gh.calls.length, 0);
  assert.equal(patch.isExcludedPath("a/b/c.ts", ["a/**/c.ts"]), true);
  assert.equal(patch.isExcludedPath("a/b.ts", ["*.md"]), false);
  assert.equal(patch.isExcludedPath("docs/x.md", ["docs"]), true);
  assert.equal(patch.isExcludedPath("docsx/x.md", ["docs"]), false);
});

test("a deletion, a rename and a binary change are refused", () => {
  for (const extra of ["deleted file mode 100644", "rename from a.txt", "Binary files a/x and b/x differ"]) {
    const diff = [`diff --git a/x.txt b/x.txt`, extra, `--- a/x.txt`, `+++ b/x.txt`, `@@ @@`, `-a`, `+b`].join("\n");
    assert.equal(patch.parseUnifiedDiff(diff).ok, false, extra);
  }
  assert.equal(patch.parseUnifiedDiff([`--- a/x.txt`, `+++ /dev/null`, `@@ @@`, `-a`].join("\n")).ok, false);
});

// ── branche, PR existante, nettoyage ───────────────────────────────────
test("an existing branch with an open pull request is reused: nothing is written", async () => {
  const gh = fakeGithub({
    branches: ["septune/seo-viewport-abc123"],
    openPrs: [{ head: "septune/seo-viewport-abc123", number: 7, html_url: "https://github.com/acme/site/pull/7", draft: true }],
  });
  const res = await openPr.openGithubPullRequest(input(newFileDiff("app/robots.ts", ["x"])), gh.f);
  assert.equal(res.ok, true);
  assert.equal(res.reused, true);
  assert.equal(res.number, 7);
  assert.equal(gh.writes().filter((c) => c.method === "PUT" || c.path.endsWith("/pulls")).length, 0);
});

test("an existing branch without a pull request gets a fresh suffixed branch", async () => {
  const gh = fakeGithub({ branches: ["septune/seo-viewport-abc123"] });
  const res = await openPr.openGithubPullRequest(input(newFileDiff("app/robots.ts", ["x"])), gh.f);
  assert.equal(res.ok, true);
  assert.notEqual(res.branch, "septune/seo-viewport-abc123");
  assert.match(res.branch, /^septune\/seo-viewport-abc123-[0-9a-f]{4}$/);
  assert.ok(gh.refs.has("septune/seo-viewport-abc123"), "the other branch is left alone");
});

test("if the pull request fails after the branch is created, that branch is deleted", async () => {
  const gh = fakeGithub({ fail: { "POST /repos/acme/site/pulls": 500 } });
  const res = await openPr.openGithubPullRequest(input(newFileDiff("app/robots.ts", ["x"])), gh.f);
  assert.equal(res.ok, false);
  const del = gh.calls.filter((c) => c.method === "DELETE");
  assert.deepEqual(del.map((c) => c.path), ["/repos/acme/site/git/refs/heads/septune/seo-viewport-abc123"]);
  assert.equal(gh.refs.has("septune/seo-viewport-abc123"), false);
  assert.equal(gh.refs.has("main"), true);
});

test("if a commit fails, the branch is deleted too", async () => {
  const gh = fakeGithub({ fail: { "PUT /repos/acme/site/contents/app/robots.ts": 409 } });
  const res = await openPr.openGithubPullRequest(input(newFileDiff("app/robots.ts", ["x"])), gh.f);
  assert.equal(res.ok, false);
  assert.equal(gh.refs.has("septune/seo-viewport-abc123"), false);
});

test("a branch we didn't create is never deleted on failure", async () => {
  const gh = fakeGithub({ branches: ["septune/seo-viewport-abc123"], fail: { "GET /repos/acme/site/pulls": 500 } });
  const res = await openPr.openGithubPullRequest(input(newFileDiff("app/robots.ts", ["x"])), gh.f);
  assert.equal(res.ok, false);
  assert.equal(gh.calls.filter((c) => c.method === "DELETE").length, 0);
  assert.ok(gh.refs.has("septune/seo-viewport-abc123"));
});

test("draft pull requests refused by GitHub are explained, and the branch is cleaned", async () => {
  const gh = fakeGithub({ draftRefused: true });
  const res = await openPr.openGithubPullRequest(input(newFileDiff("app/robots.ts", ["x"]), { draft: true }), gh.f);
  assert.equal(res.ok, false);
  assert.match(res.error, /draft/i);
  assert.equal(gh.refs.has("septune/seo-viewport-abc123"), false);
});

test("a branch outside septune/ is refused", async () => {
  for (const branch of ["main", "feature/x", "septune/../main", "septune/"]) {
    const gh = fakeGithub();
    const res = await openPr.openGithubPullRequest(input(newFileDiff("a.txt", ["x"]), { branch }), gh.f);
    assert.equal(res.ok, false, branch);
    assert.equal(gh.calls.length, 0);
  }
  assert.match(openPr.safeBranchName("../../main", "iss_1"), /^septune\/main-[0-9a-f]{6}$/);
  assert.equal(openPr.safeBranchName("septune/seo-canonical", "iss_1"), openPr.safeBranchName("seo-canonical", "iss_1"));
  assert.notEqual(openPr.safeBranchName("seo-canonical", "iss_1"), openPr.safeBranchName("seo-canonical", "iss_2"));
});

test("the autonomy level decides: refuse, draft or ready", () => {
  assert.equal(openPr.prPolicy("advisor", "low").allowed, false);
  assert.equal(openPr.prPolicy("suggest", "low").allowed, false);
  assert.deepEqual(openPr.prPolicy("draft_pr", "low"), { allowed: true, draft: true });
  assert.deepEqual(openPr.prPolicy("auto_low_risk", "low"), { allowed: true, draft: false });
  assert.deepEqual(openPr.prPolicy("auto_low_risk", "high"), { allowed: true, draft: true });
  assert.deepEqual(openPr.prPolicy("autopilot", "high"), { allowed: true, draft: false });
});

// ── webhook ────────────────────────────────────────────────────────────
function fakeDb(seed = {}) {
  const tables = { github_installations: [], pull_requests: [], issues: [], repositories: [], ...seed };
  const pk = (t) => (t === "github_installations" ? "installation_id" : "id");
  const from = (table) => {
    const q = { op: "select", filters: [], payload: null, opts: null, rows: false };
    const run = () => {
      const all = tables[table];
      const hit = all.filter((r) => q.filters.every((fn) => fn(r)));
      if (q.op === "insert") {
        if (all.some((r) => r[pk(table)] === q.payload[pk(table)])) return { data: null, error: { code: "23505", message: "duplicate key" } };
        all.push({ ...q.payload });
        return { data: null, error: null };
      }
      if (q.op === "update") {
        hit.forEach((r) => Object.assign(r, q.payload));
        return { data: q.rows ? hit.map((r) => ({ ...r })) : null, error: null };
      }
      if (q.op === "delete") {
        tables[table] = all.filter((r) => !hit.includes(r));
        return { data: null, error: null };
      }
      if (q.opts?.head) return { data: null, count: hit.length, error: null };
      return { data: hit.map((r) => ({ ...r })), error: null };
    };
    const api = {
      select(_cols, opts) {
        if (q.op === "update") q.rows = true;
        else q.opts = opts;
        return api;
      },
      insert(row) { q.op = "insert"; q.payload = row; return api; },
      update(p) { q.op = "update"; q.payload = p; return api; },
      delete() { q.op = "delete"; return api; },
      eq(c, v) { q.filters.push((r) => r[c] === v); return api; },
      in(c, vs) { q.filters.push((r) => vs.includes(r[c])); return api; },
      maybeSingle: async () => { const r = run(); return { data: r.data?.[0] ?? null, error: r.error }; },
      then: (res, rej) => Promise.resolve(run()).then(res, rej),
    };
    return api;
  };
  return { tables, from };
}

const sign = (body, secret = SECRET) => `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
const deliver = (db, event, payload, { secret = SECRET, header } = {}) => {
  const raw = JSON.stringify(payload);
  return webhook.handleGithubWebhook(raw, { signature: header ?? sign(raw), event }, { db, secret: SECRET });
};

function seededDb() {
  return fakeDb({
    github_installations: [{ installation_id: 77, user_id: "u1", account_login: "acme", account_type: "Organization", suspended_at: null }],
    pull_requests: [
      { id: "pr_1", user_id: "u1", repo_id: "r1", issue_ids: ["i1", "i2"], github_repo: "acme/site", github_pr_number: 42, status: "draft" },
      // Une ligne qu'un utilisateur a écrite lui-même pour la PR 42 : sans effet sur le compte d'un autre.
      { id: "pr_x", user_id: "u2", repo_id: "r9", issue_ids: ["i9"], github_repo: "acme/site", github_pr_number: 42, status: "open" },
    ],
    issues: [
      { id: "i1", user_id: "u1", status: "pr_open" },
      { id: "i2", user_id: "u1", status: "ignored" },
      { id: "i9", user_id: "u2", status: "pr_open" },
    ],
    repositories: [{ id: "r1", open_pull_requests: 1 }],
  });
}
const prEvent = (action, extra = {}) => ({
  action,
  installation: { id: 77 },
  repository: { full_name: "Acme/Site" },
  pull_request: { number: 42, merged: false, draft: false, ...extra },
});

test("signature: valid, tampered, missing, malformed or wrongly keyed", () => {
  const body = '{"a":1}';
  assert.equal(webhook.verifySignature(body, sign(body), SECRET), true);
  assert.equal(webhook.verifySignature(`${body} `, sign(body), SECRET), false, "any change to the raw body breaks it");
  assert.equal(webhook.verifySignature(body, sign(body, "other"), SECRET), false);
  assert.equal(webhook.verifySignature(body, null, SECRET), false);
  assert.equal(webhook.verifySignature(body, "sha256=zz", SECRET), false);
  assert.equal(webhook.verifySignature(body, sign(body).replace("sha256=", "sha1="), SECRET), false);
  assert.equal(webhook.verifySignature(body, sign(body).slice(0, -2), SECRET), false, "a short digest doesn't crash timingSafeEqual");
});

test("a bad signature is a 401 and touches nothing; an oversized body is a 413", async () => {
  const db = seededDb();
  const res = await deliver(db, "installation", { action: "deleted", installation: { id: 77 } }, { header: "sha256=" + "0".repeat(64) });
  assert.equal(res.status, 401);
  assert.equal(db.tables.github_installations.length, 1);
  const big = "x".repeat(webhook.MAX_WEBHOOK_BYTES + 1);
  assert.equal((await webhook.handleGithubWebhook(big, { signature: sign(big), event: "ping" }, { db, secret: SECRET })).status, 413);
  assert.equal((await webhook.handleGithubWebhook("{nope", { signature: sign("{nope"), event: "ping" }, { db, secret: SECRET })).status, 400);
});

test("installation deleted removes it; suspend and unsuspend toggle suspended_at", async () => {
  const db = seededDb();
  await deliver(db, "installation", { action: "suspend", installation: { id: 77 } });
  assert.ok(db.tables.github_installations[0].suspended_at);
  await deliver(db, "installation", { action: "unsuspend", installation: { id: 77 } });
  assert.equal(db.tables.github_installations[0].suspended_at, null);
  const res = await deliver(db, "installation", { action: "deleted", installation: { id: 77 } });
  assert.equal(res.status, 200);
  assert.equal(db.tables.github_installations.length, 0);
  assert.equal((await deliver(db, "installation", { action: "deleted", installation: { id: 77 } })).status, 200, "replaying is harmless");
});

test("a merged pull request marks the PR merged and its open issues pr_merged", async () => {
  const db = seededDb();
  const res = await deliver(db, "pull_request", prEvent("closed", { merged: true }));
  assert.equal(res.status, 200);
  const rows = db.tables.pull_requests;
  assert.equal(rows.find((r) => r.id === "pr_1").status, "merged");
  assert.equal(db.tables.issues.find((i) => i.id === "i1").status, "pr_merged");
  assert.equal(db.tables.issues.find((i) => i.id === "i2").status, "ignored", "only pr_open issues move");
  assert.equal(rows.find((r) => r.id === "pr_x").status, "open", "another user's row is not touched");
  assert.equal(db.tables.issues.find((i) => i.id === "i9").status, "pr_open");
  assert.equal(db.tables.repositories[0].open_pull_requests, 0, "the repository counter is recomputed");
});

test("closed without merge puts issues back to open; reopened puts them back to pr_open", async () => {
  const db = seededDb();
  await deliver(db, "pull_request", prEvent("closed"));
  assert.equal(db.tables.pull_requests[0].status, "closed");
  assert.equal(db.tables.issues[0].status, "open");
  await deliver(db, "pull_request", prEvent("reopened"));
  assert.equal(db.tables.pull_requests[0].status, "open");
  assert.equal(db.tables.issues[0].status, "pr_open");
  assert.equal(db.tables.repositories[0].open_pull_requests, 1);
});

test("a pull request event for an unknown installation or a foreign PR is ignored", async () => {
  const db = seededDb();
  const other = await deliver(db, "pull_request", { ...prEvent("closed", { merged: true }), installation: { id: 999 } });
  assert.equal(other.status, 200);
  assert.equal(other.body.ignored, "unknown installation");
  const foreign = await deliver(db, "pull_request", { ...prEvent("closed"), pull_request: { number: 1000, merged: false } });
  assert.equal(foreign.body.ignored, "not a Septune pull request");
  assert.equal(db.tables.pull_requests[0].status, "draft");
});

// ── propriété de l'installation ────────────────────────────────────────
function oauthGithub({ code = "good-code", installations = [], tokenError = null, user = { id: 1001, login: "octo" }, userStatus = 200 } = {}) {
  const calls = [];
  const f = async (url, init = {}) => {
    const u = new URL(url);
    calls.push({ url: u.href, method: init.method ?? "GET", headers: init.headers });
    if (u.href === "https://github.com/login/oauth/access_token") {
      const body = JSON.parse(init.body);
      assert.equal(body.client_id, "Iv1.client");
      assert.equal(body.client_secret, "client-secret");
      return body.code === code && !tokenError ? json(200, { access_token: "ghu_usertoken" }) : json(200, { error: tokenError ?? "bad_verification_code" });
    }
    if (u.pathname === "/user") {
      assert.equal(init.headers.authorization, "Bearer ghu_usertoken");
      return json(userStatus, userStatus === 200 ? user : { message: "boom" });
    }
    if (u.pathname === "/user/installations") {
      assert.equal(init.headers.authorization, "Bearer ghu_usertoken");
      const page = Number(u.searchParams.get("page"));
      const per = Number(u.searchParams.get("per_page"));
      return json(200, { total_count: installations.length, installations: installations.slice((page - 1) * per, page * per) });
    }
    return json(404, {});
  };
  return { f, calls };
}
const inst = (id, login = `org${id}`, type = "Organization", accountId = id + 5000) => ({ id, account: { login, type, id: accountId }, suspended_at: null });

test("an installation the GitHub user can access is attached; the user token is never stored", async () => {
  const db = fakeDb();
  const gh = oauthGithub({ installations: [inst(1), inst(77, "acme")] });
  const status = await install.attachInstallation({ code: "good-code", installationId: 77, userId: "u1", db, f: gh.f });
  assert.equal(status, "connected");
  assert.deepEqual(db.tables.github_installations, [
    { installation_id: 77, user_id: "u1", account_login: "acme", account_type: "Organization", suspended_at: null, github_user_id: 1001, github_login: "octo", account_id: 5077 },
  ]);
  assert.ok(!JSON.stringify(db.tables).includes("ghu_"), "no token in the database");
});

test("the installation is found on a later page of /user/installations", async () => {
  const all = Array.from({ length: 130 }, (_, i) => inst(1000 + i));
  all.push(inst(77, "acme"));
  const db = fakeDb();
  const gh = oauthGithub({ installations: all });
  assert.equal(await install.attachInstallation({ code: "good-code", installationId: 77, userId: "u1", db, f: gh.f }), "connected");
  assert.equal(gh.calls.filter((c) => c.url.includes("/user/installations")).length, 2);
});

test("a forged installation_id the user can't access is denied and nothing is written", async () => {
  const db = fakeDb();
  const gh = oauthGithub({ installations: [inst(1), inst(2)] });
  assert.equal(await install.attachInstallation({ code: "good-code", installationId: 77, userId: "u1", db, f: gh.f }), "denied");
  assert.equal(db.tables.github_installations.length, 0);
});

test("a code GitHub rejects is denied", async () => {
  const db = fakeDb();
  const gh = oauthGithub({ installations: [inst(77)] });
  assert.equal(await install.attachInstallation({ code: "stolen-or-stale", installationId: 77, userId: "u1", db, f: gh.f }), "denied");
  assert.equal(db.tables.github_installations.length, 0);
});

test("an installation already linked to another account is not taken over", async () => {
  const db = fakeDb({ github_installations: [{ installation_id: 77, user_id: "u-other", account_login: "acme", account_type: "Organization", suspended_at: null }] });
  const gh = oauthGithub({ installations: [inst(77, "acme")] });
  assert.equal(await install.attachInstallation({ code: "good-code", installationId: 77, userId: "u1", db, f: gh.f }), "taken");
  assert.equal(db.tables.github_installations[0].user_id, "u-other");
});

test("reconnecting your own installation refreshes it", async () => {
  const db = fakeDb({ github_installations: [{ installation_id: 77, user_id: "u1", account_login: "old-name", account_type: "User", suspended_at: "2026-01-01T00:00:00Z" }] });
  const gh = oauthGithub({ installations: [inst(77, "acme")] });
  assert.equal(await install.attachInstallation({ code: "good-code", installationId: 77, userId: "u1", db, f: gh.f }), "connected");
  assert.equal(db.tables.github_installations.length, 1);
  assert.deepEqual([db.tables.github_installations[0].account_login, db.tables.github_installations[0].suspended_at], ["acme", null]);
});

// ── noms, dépôts, framework ────────────────────────────────────────────
test("repository names are parsed from what people paste, and a bare host is a site", () => {
  assert.deepEqual(names.parseRepoInput("https://github.com/Acme/site.git"), { owner: "Acme", name: "site" });
  assert.deepEqual(names.parseRepoInput("git@github.com:acme/my.site"), { owner: "acme", name: "my.site" });
  for (const bad of ["acme", "a/b/c", "../x", "acme/..", "ac me/x", "acme/x?y=1", ""]) assert.equal(names.parseRepoInput(bad), null, bad);
  assert.equal(names.hasGithubRepo({ owner: "acme", fullName: "acme/site" }), true);
  assert.equal(names.hasGithubRepo({ owner: "", fullName: "www.example.fr" }), false);
});

test("the framework is detected from package.json and root files", () => {
  const pkg = (deps) => JSON.stringify({ dependencies: deps });
  assert.equal(names.detectFramework(pkg({ next: "16" }), []).framework, "nextjs");
  assert.equal(names.detectFramework(pkg({ astro: "5" }), []).framework, "astro");
  assert.equal(names.detectFramework(pkg({ "@sveltejs/kit": "2" }), []).framework, "sveltekit");
  assert.equal(names.detectFramework(JSON.stringify({ devDependencies: { vite: "7" }, dependencies: { react: "19" } }), []).framework, "vite-react");
  assert.equal(names.detectFramework(null, ["nuxt.config.ts"]).framework, "nuxt");
  assert.equal(names.detectFramework(null, ["index.html", "style.css"]).framework, "static");
  assert.equal(names.detectFramework("{ not json", []).framework, "static");
});

// ── droits : write exigé sur le dépôt, identité GitHub vérifiée ────────
const untouched = (gh) =>
  gh.calls.filter((c) => c.path === "/repos/acme/site" || c.path.includes("/contents/") || c.path.includes("/git/") || c.path.endsWith("/pulls")).length === 0;
const oneFile = newFileDiff("app/robots.ts", ["x"]);

test("rights: write, maintain and admin are accepted, and a custom role built on write too", async () => {
  for (const role of ["write", "maintain", "admin"]) {
    const gh = fakeGithub({ perms: { octo: { id: 1001, role } } });
    const res = await openPr.openGithubPullRequest(input(oneFile), gh.f);
    assert.equal(res.ok, true, `${role}: ${JSON.stringify(res)}`);
    const check = gh.calls.find((c) => c.path.endsWith("/permission"));
    assert.equal(check.path, "/repos/acme/site/collaborators/octo/permission");
    assert.equal(check.headers.authorization, "Bearer ghs_installation", "asked with the installation token");
  }
  const custom = fakeGithub({ perms: { octo: { id: 1001, role: "deployer", base: "write" } } });
  assert.equal((await openPr.openGithubPullRequest(input(oneFile), custom.f)).ok, true);
});

test("rights: read and triage are refused before any read or write on the repository", async () => {
  for (const role of ["read", "triage"]) {
    const gh = fakeGithub({ perms: { octo: { id: 1001, role } }, files: { "app/layout.tsx": LAYOUT } });
    const res = await openPr.openGithubPullRequest(input(oneFile), gh.f);
    assert.equal(res.ok, false, role);
    assert.match(res.error, /write access to acme\/site/);
    assert.equal(untouched(gh), true, `${role}: no repo info, no contents, no branch, no PR`);
    assert.equal(gh.writes().length, 0);
  }
});

test("rights: a user who isn't a collaborator at all is refused", async () => {
  const gh = fakeGithub({ perms: {} });
  const res = await openPr.openGithubPullRequest(input(oneFile), gh.f);
  assert.equal(res.ok, false);
  assert.equal(untouched(gh), true);
});

test("rights: a login taken over by another account is refused, the id is what counts", async () => {
  const gh = fakeGithub({ perms: { octo: { id: 9999, role: "admin" } } });
  const res = await openPr.openGithubPullRequest(input(oneFile), gh.f);
  assert.equal(res.ok, false);
  assert.match(res.error, /different GitHub account/);
  assert.equal(untouched(gh), true);
  const nobody = fakeGithub({ perms: { octo: { id: null, role: "admin" } } });
  assert.equal((await openPr.openGithubPullRequest(input(oneFile), nobody.f)).ok, false, "a null user is no proof");
});

test("rights: an API error or an odd answer is a refusal, never a pass", async () => {
  for (const status of [500, 403, 401, 422]) {
    const gh = fakeGithub({ fail: { "GET /repos/acme/site/collaborators/octo/permission": status } });
    const res = await openPr.openGithubPullRequest(input(oneFile), gh.f);
    assert.equal(res.ok, false, String(status));
    assert.equal(untouched(gh), true, String(status));
  }
  for (const role of ["none", "", "owner-ish"]) {
    const gh = fakeGithub({ perms: { octo: { id: 1001, role, base: "none" } } });
    assert.equal((await openPr.openGithubPullRequest(input(oneFile), gh.f)).ok, false, `role "${role}"`);
  }
  const ok = fakeGithub();
  const down = (u, i) => (String(u).endsWith("/permission") ? Promise.reject(new Error("network down")) : ok.f(u, i));
  assert.equal((await openPr.openGithubPullRequest(input(oneFile), down)).ok, false, "a network failure is a refusal");
});

test("rights: no verified identity on the installation means no access", async () => {
  for (const actor of [{ githubUserId: null, githubLogin: null, ownsAccount: false }, { githubUserId: 1001, githubLogin: null, ownsAccount: false }]) {
    const gh = fakeGithub();
    const res = await openPr.openGithubPullRequest(input(oneFile, { actor }), gh.f);
    assert.equal(res.ok, false);
    assert.match(res.error, /Reconnect GitHub/);
    assert.equal(untouched(gh), true);
    assert.equal(gh.calls.some((c) => c.path.endsWith("/permission")), false);
  }
});

test("rights: on your own personal installation there is nothing to ask GitHub", async () => {
  const own = access.actorOf({ githubUserId: 1001, githubLogin: "octo", accountId: 1001, accountType: "User" });
  assert.equal(own.ownsAccount, true);
  assert.equal(access.actorOf({ githubUserId: 1001, githubLogin: "octo", accountId: 1001, accountType: "Organization" }).ownsAccount, false, "an organization is never yours");
  assert.equal(access.actorOf({ githubUserId: 1001, githubLogin: "octo", accountId: 2002, accountType: "User" }).ownsAccount, false, "another user's account, even with the same login");
  assert.equal(access.actorOf({ githubUserId: 1001, githubLogin: "octo", accountId: null, accountType: "User" }).ownsAccount, false);
  const gh = fakeGithub({ perms: {} });
  const res = await openPr.openGithubPullRequest(input(oneFile, { actor: own }), gh.f);
  assert.equal(res.ok, true, JSON.stringify(res));
  assert.equal(gh.calls.some((c) => c.path.endsWith("/permission")), false);
});

test("rights: the repository picker keeps only writable repositories, 5 at a time, up to 100", async () => {
  let inflight = 0;
  let max = 0;
  let asked = 0;
  const f = async (url) => {
    inflight++;
    max = Math.max(max, inflight);
    asked++;
    await new Promise((r) => setTimeout(r, 2));
    inflight--;
    const n = Number(decodeURIComponent(new URL(url).pathname).split("/")[3].slice(1));
    return json(200, { permission: n % 2 ? "read" : "write", role_name: n % 2 ? "read" : "write", user: { id: 1001 } });
  };
  const repos = Array.from({ length: 130 }, (_, i) => ({ fullName: `acme/r${i}` }));
  const out = await access.filterWritable(repos, { token: "t", actor: ACTOR, f });
  assert.equal(asked, 100, "no more than the cap");
  assert.ok(max <= 5, `concurrency stays bounded (${max})`);
  assert.equal(out.truncated, true);
  assert.deepEqual(out.allowed.map((r) => r.fullName), repos.slice(0, 100).filter((_, i) => i % 2 === 0).map((r) => r.fullName));
  const own = await access.filterWritable(repos, { token: "t", actor: { ...ACTOR, ownsAccount: true }, f });
  assert.equal(own.allowed.length, 130, "personal installation: shortcut, no call");
  assert.equal(asked, 100);
  const down = await access.filterWritable(repos.slice(0, 3), { token: "t", actor: ACTOR, f: async () => json(500, {}) });
  assert.deepEqual(down.allowed, [], "a failing check hides the repository");
});

test("rights: the callback stores the verified GitHub identity, and refuses when GitHub can't give one", async () => {
  const db = fakeDb();
  const gh = oauthGithub({ installations: [inst(77, "octo", "User", 1001)] });
  assert.equal(await install.attachInstallation({ code: "good-code", installationId: 77, userId: "u1", db, f: gh.f }), "connected");
  const row = db.tables.github_installations[0];
  assert.deepEqual([row.github_user_id, row.github_login, row.account_id], [1001, "octo", 1001]);
  assert.equal(access.actorOf({ githubUserId: row.github_user_id, githubLogin: row.github_login, accountId: row.account_id, accountType: row.account_type }).ownsAccount, true);

  for (const user of [{ id: "1001", login: "octo" }, { id: 1001, login: "bad login!" }, {}]) {
    const db2 = fakeDb();
    const odd = oauthGithub({ installations: [inst(77, "acme")], user });
    assert.equal(await install.attachInstallation({ code: "good-code", installationId: 77, userId: "u1", db: db2, f: odd.f }), "error");
    assert.equal(db2.tables.github_installations.length, 0, "nothing is stored without an identity");
  }
  const failing = oauthGithub({ installations: [inst(77, "acme")], userStatus: 500 });
  const db3 = fakeDb();
  assert.equal(await install.attachInstallation({ code: "good-code", installationId: 77, userId: "u1", db: db3, f: failing.f }), "error");
  assert.equal(db3.tables.github_installations.length, 0);
});

test("rights: reconnecting refreshes the identity of the same Septune account only", async () => {
  const old = { installation_id: 77, user_id: "u1", account_login: "acme", account_type: "Organization", suspended_at: null, github_user_id: 1, github_login: "old", account_id: 5077 };
  const db = fakeDb({ github_installations: [{ ...old }] });
  const gh = oauthGithub({ installations: [inst(77, "acme")], user: { id: 1001, login: "octo" } });
  assert.equal(await install.attachInstallation({ code: "good-code", installationId: 77, userId: "u1", db, f: gh.f }), "connected");
  assert.deepEqual([db.tables.github_installations[0].github_user_id, db.tables.github_installations[0].github_login], [1001, "octo"]);
  const other = fakeDb({ github_installations: [{ ...old }] });
  assert.equal(await install.attachInstallation({ code: "good-code", installationId: 77, userId: "u2", db: other, f: gh.f }), "taken");
  assert.equal(other.tables.github_installations[0].github_user_id, 1, "another account can't swap the identity");
});

test("webhook: a deleted installation cuts access, and only that one", async () => {
  const db = seededDb();
  db.tables.github_installations.push({ installation_id: 78, user_id: "u1", account_login: "other", account_type: "User", suspended_at: null });
  const res = await deliver(db, "installation", { action: "deleted", installation: { id: 77 } });
  assert.equal(res.status, 200);
  assert.deepEqual(db.tables.github_installations.map((r) => r.installation_id), [78]);
  // La table est ce que lit getPrCapability : plus de ligne, plus de PR ni de liste de dépôts.
  const gone = await deliver(db, "pull_request", prEvent("closed", { merged: true }));
  assert.equal(gone.body.ignored, "unknown installation");
  assert.equal(db.tables.pull_requests[0].status, "draft", "nothing is written for a deleted installation");
  // Un échec de la base se voit : 500, pour que la livraison soit rejouée.
  const broken = { from: () => ({ delete: () => ({ eq: async () => ({ error: { message: "db down" } }) }) }) };
  assert.equal((await deliver(broken, "installation", { action: "deleted", installation: { id: 78 } })).status, 500);
});

// ── correctifs sur de vrais fichiers ───────────────────────────────────
const REPO = (framework) => ({ framework, fullName: "acme/site", owner: "acme", productionUrl: "https://acme.test/" });
const fixOf = (rule, framework) => {
  const f = fixes.generateDeterministicFix({ id: `iss_r:${rule}`, title: rule, affectedUrls: [] }, REPO(framework));
  assert.ok(f, `${rule} has a template for ${framework}`);
  return f;
};
const applyFix = (rule, framework, original, path) => {
  const parsed = patch.parseUnifiedDiff(fixOf(rule, framework).diff);
  assert.equal(parsed.ok, true);
  return patch.applyEdit(path ? parsed.files.find((f) => f.path === path) : parsed.files[0], original);
};
const syntaxErrors = (code, fileName) =>
  ts
    .transpileModule(code, { fileName, reportDiagnostics: true, compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } })
    .diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"));
/** Les lignes d'origine sont toutes là, dans l'ordre : le correctif n'a fait qu'ajouter (ou remplacer ce qu'il annonce). */
const keepsOriginal = (original, out, except = []) => {
  const lines = out.split(/\r?\n/);
  let at = 0;
  for (const l of original.split(/\r?\n/)) {
    if (except.includes(l)) continue;
    at = lines.indexOf(l, at);
    assert.notEqual(at, -1, `original line kept in order: ${l}`);
    at++;
  }
};
function mustApply(rule, fw, original, { path, file = path, except } = {}) {
  const out = applyFix(rule, fw, original, path);
  assert.equal(out.ok, true, `${rule}/${fw}: ${JSON.stringify(out)}`);
  assert.ok(!/\.\.\.existing|existing \w+\.\.\./.test(out.content), "the illustrative placeholder is never written");
  if (file && /\.(tsx?|jsx?|mjs)$/.test(file)) assert.deepEqual(syntaxErrors(out.content, file), [], `${rule}: valid ${file}`);
  keepsOriginal(original, out.content, except);
  return out.content;
}
function mustRefuse(rule, fw, original, why, path) {
  const out = applyFix(rule, fw, original, path);
  assert.equal(out.ok, false, `${rule}/${fw} should be refused`);
  assert.match(out.error, /by hand/);
  if (why) assert.match(out.error, why);
  return out;
}

const NEXT = `import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Acme", template: "%s | Acme" },
  description: "Acme builds widgets.",
  openGraph: { title: "Acme", images: ["/og.png"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className={inter.className}>
      <body>
        {children}
      </body>
    </html>
  );
}
`;
const crlf = (s) => s.replace(/\n/g, "\r\n");

test("fix, Next.js: canonical and metadataBase go into a metadata object that already has keys", () => {
  const out = mustApply("indexing-canonical-missing", "nextjs", NEXT, { path: "app/layout.tsx" });
  assert.ok(
    out.includes(`export const metadata: Metadata = {\n  metadataBase: new URL("https://acme.test"),\n  // "./" resolves against each route's own path: every page points at itself.\n  alternates: { canonical: "./" },\n  title:`),
    out,
  );
  const base = mustApply("meta-og-image-url", "nextjs", NEXT, { path: "app/layout.tsx" });
  assert.match(base, /\n  metadataBase: new URL\("https:\/\/acme\.test"\),\n  title:/);
});

test("fix, Next.js: the viewport export lands after metadata and the import is extended", () => {
  const out = mustApply("perf-viewport-missing", "nextjs", NEXT, { path: "app/layout.tsx", except: [`import type { Metadata } from "next";`] });
  assert.match(out, /^import type \{ Metadata, Viewport \} from "next";\n/);
  assert.match(out, /\n};\n\nexport const viewport: Viewport = \{\n  width: "device-width",\n  initialScale: 1,\n\};\n\nexport default function/);
});

test("fix, Next.js: lang keeps the other attributes of <html>, JSON-LD goes before {children}", () => {
  const lang = mustApply("indexing-html-lang-missing", "nextjs", NEXT, { path: "app/layout.tsx", except: ["    <html className={inter.className}>"] });
  assert.match(lang, /\n    <html lang="en" className=\{inter\.className\}>\n/);
  const ld = mustApply("schema-missing", "nextjs", NEXT, { path: "app/layout.tsx" });
  assert.match(ld, /<body>\n        <script\n          type="application\/ld\+json"\n          dangerouslySetInnerHTML=\{\{\n            __html: JSON\.stringify\(.*"WebSite".*\),\n          \}\}\n        \/>\n        \{children\}\n/);
});

test("fix, Next.js: a JavaScript layout without the type annotation takes the metadata keys", () => {
  const js = NEXT.replace('import type { Metadata } from "next";\n', "").replace(": Metadata = {", " = {").replace("{ children }: { children: React.ReactNode }", "{ children }");
  assert.ok(js.includes("export const metadata = {"), js);
  mustApply("indexing-canonical-missing", "nextjs", js, { path: "app/layout.tsx", file: "app/layout.jsx" });
  // Pas de `import type` à étendre : l'export viewport typé n'a pas sa place, on refuse.
  mustRefuse("perf-viewport-missing", "nextjs", js, /template/, "app/layout.tsx");
});

test("fix, Next.js: generateMetadata instead of a metadata object is refused", () => {
  const dynamic = NEXT.replace(/export const metadata: Metadata = \{[\s\S]*?\n\};/, `export async function generateMetadata(): Promise<Metadata> {\n  return { title: "Acme" };\n}`);
  assert.ok(dynamic.includes("generateMetadata"));
  for (const rule of ["indexing-canonical-missing", "perf-viewport-missing", "meta-og-image-url"]) mustRefuse(rule, "nextjs", dynamic, /doesn't match the template/, "app/layout.tsx");
});

test("fix, Next.js: a key, a declaration or an import that is already there stops the change", () => {
  const withBase = NEXT.replace("  title:", '  metadataBase: new URL("https://acme.test"),\n  title:');
  mustRefuse("meta-og-image-url", "nextjs", withBase, /"metadataBase" key/, "app/layout.tsx");
  mustRefuse("indexing-canonical-missing", "nextjs", withBase, /"metadataBase" key/, "app/layout.tsx");
  const withAlt = NEXT.replace("  title:", '  alternates: { canonical: "/" },\n  title:');
  mustRefuse("indexing-canonical-missing", "nextjs", withAlt, /already has/, "app/layout.tsx");
  const spread = NEXT.replace("  title:", "  ...baseMetadata,\n  title:");
  mustRefuse("meta-og-image-url", "nextjs", spread, /spread/, "app/layout.tsx");
  mustRefuse("perf-viewport-missing", "nextjs", `${NEXT}\nexport const viewport = { width: "device-width" };\n`, /viewport/, "app/layout.tsx");
  mustRefuse("perf-viewport-missing", "nextjs", NEXT.replace("const inter", "type Viewport = { x: number };\nconst inter"), /"Viewport"/, "app/layout.tsx");
  mustRefuse("schema-missing", "nextjs", NEXT.replace("{children}", '<script type="application/ld+json">{"@type":"WebSite"}</script>{children}'), undefined, "app/layout.tsx");
  // Un layout dont <body> et {children} sont sur la même ligne n'offre pas d'ancre : refus.
  mustRefuse("schema-missing", "nextjs", NEXT.replace(/<body>\n\s+\{children\}\n\s+<\/body>/, "<body>{children}</body>"), /template/, "app/layout.tsx");
});

test("fix: indentation and line endings of the file are respected", () => {
  const crlfOut = mustApply("indexing-canonical-missing", "nextjs", crlf(NEXT), { path: "app/layout.tsx" });
  assert.ok(!/(^|[^\r])\n/.test(crlfOut), "every line ending stays CRLF");
  assert.ok(crlfOut.includes('\r\n  metadataBase: new URL("https://acme.test"),\r\n'));
  assert.ok(crlfOut.endsWith("}\r\n"), "final newline kept");
  const tabs = NEXT.replace(/^( {2})+/gm, (m) => "\t".repeat(m.length / 2));
  const tabbed = mustApply("perf-viewport-missing", "nextjs", tabs, { path: "app/layout.tsx", except: [`import type { Metadata } from "next";`] });
  assert.match(tabbed, /export const viewport: Viewport = \{\n\twidth: "device-width",\n\tinitialScale: 1,\n\};/);
  const four = NEXT.replace(/^( {2})+/gm, (m) => " ".repeat(m.length * 2));
  const wide = mustApply("indexing-canonical-missing", "nextjs", four, { path: "app/layout.tsx" });
  assert.match(wide, /\{\n {4}metadataBase: /);
  const noFinal = mustApply("indexing-canonical-missing", "nextjs", NEXT.trimEnd(), { path: "app/layout.tsx" });
  assert.ok(!noFinal.endsWith("\n"), "no final newline added");
  mustRefuse("indexing-canonical-missing", "nextjs", NEXT.replace("\n  title", "\r\n  title"), /line endings/, "app/layout.tsx");
});

test("fix: app/ and src/app/ are both tried, and a file is chosen only when one fits", async () => {
  const diff = fixOf("indexing-canonical-missing", "nextjs").diff;
  const inSrc = fakeGithub({ files: { "src/app/layout.tsx": NEXT } });
  const res = await openPr.openGithubPullRequest(input(diff), inSrc.f);
  assert.equal(res.ok, true, JSON.stringify(res));
  assert.deepEqual(res.files.map((f) => f.path), ["src/app/layout.tsx"]);
  assert.match(res.files[0].diff, /^diff --git a\/src\/app\/layout\.tsx b\/src\/app\/layout\.tsx$/m);
  assert.doesNotMatch(res.files[0].diff, /a\/app\/layout/);
  assert.match(inSrc.written[res.branch]["src/app/layout.tsx"], /alternates: \{ canonical: "\.\/" \}/);
  assert.equal(Object.keys(inSrc.written[res.branch]).length, 1);

  const both = fakeGithub({ files: { "app/layout.tsx": NEXT, "src/app/layout.tsx": NEXT } });
  const refused = await openPr.openGithubPullRequest(input(diff), both.f);
  assert.equal(refused.ok, false);
  assert.match(refused.error, /could both take this change/);
  assert.equal(both.writes().length, 0);

  // Deux fichiers existent mais un seul accepte le correctif : celui-là.
  const dynamic = NEXT.replace(/export const metadata: Metadata = \{[\s\S]*?\n\};/, "export const generateMetadata = () => ({});");
  const one = fakeGithub({ files: { "app/layout.tsx": dynamic, "src/app/layout.tsx": NEXT } });
  const ok = await openPr.openGithubPullRequest(input(diff), one.f);
  assert.equal(ok.ok, true, JSON.stringify(ok));
  assert.deepEqual(ok.files.map((f) => f.path), ["src/app/layout.tsx"]);

  // .jsx / .js
  const plain = NEXT.replace('import type { Metadata } from "next";\n', "").replace(": Metadata = {", " = {").replace("{ children }: { children: React.ReactNode }", "{ children }");
  const jsx = fakeGithub({ files: { "app/layout.jsx": plain } });
  const j = await openPr.openGithubPullRequest(input(diff), jsx.f);
  assert.equal(j.ok, true, JSON.stringify(j));
  assert.equal(j.files[0].path, "app/layout.jsx");

  // Un chemin exclu par les réglages n'est pas un candidat.
  const excluded = fakeGithub({ files: { "src/app/layout.tsx": NEXT } });
  const e = await openPr.openGithubPullRequest(input(diff, { excludedPaths: ["src/"] }), excluded.f);
  assert.equal(e.ok, false);
  assert.equal(excluded.writes().length, 0);
});

const ASTRO = `---
import "../styles/global.css";
const { title } = Astro.props;
---
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>{title}</title>
  </head>
  <body>
    <slot />
  </body>
</html>
`;

test("fix, Astro: head tags go before </head> with the file's indentation", () => {
  const A = "src/layouts/Layout.astro";
  const vp = mustApply("perf-viewport-missing", "astro", ASTRO, { path: A });
  assert.match(vp, /<title>\{title\}<\/title>\n    <meta name="viewport" content="width=device-width, initial-scale=1" \/>\n  <\/head>/);
  const canon = mustApply("indexing-canonical-missing", "astro", ASTRO, { path: A });
  assert.match(canon, /\n    <link rel="canonical" href=\{new URL\(Astro\.url\.pathname, Astro\.site \?\? "https:\/\/acme\.test"\)\.href\} \/>\n  <\/head>/);
  const ld = mustApply("schema-missing", "astro", ASTRO, { path: A });
  assert.match(ld, /\n    <script type="application\/ld\+json">\n      \{\n        "@context": "https:\/\/schema\.org",[\s\S]*\n    <\/script>\n  <\/head>/);
  assert.ok(ld.indexOf("ld+json") < ld.indexOf("</head>"), "the JSON-LD stays inside <head>");
  mustApply("meta-og-image-missing", "astro", ASTRO, { path: A });
  const rel = ASTRO.replace("<title>", '<meta property="og:image" content="/og-cover.png" />\n    <title>');
  const abs = mustApply("meta-og-image-url", "astro", rel, { path: A, except: ['    <meta property="og:image" content="/og-cover.png" />'] });
  assert.match(abs, /<meta property="og:image" content=\{new URL\("\/og-cover\.png", Astro\.site\)\} \/>/);
  assert.doesNotMatch(abs, /content="\/og-cover\.png"/);
  const noLang = mustApply("indexing-html-lang-missing", "astro", ASTRO.replace('<html lang="en">', "<html>"), { path: A, except: ["<html>"] });
  assert.match(noLang, /\n<html lang="en">\n/);
});

test("fix, Astro: a tag already there, an inline head, or a dependency to add is refused", async () => {
  const A = "src/layouts/Layout.astro";
  mustRefuse("perf-viewport-missing", "astro", ASTRO.replace("<title>", '<meta name="viewport" content="width=device-width" />\n    <title>'), /viewport/, A);
  mustRefuse("indexing-canonical-missing", "astro", ASTRO.replace("<title>", '<link rel="canonical" href="/" />\n    <title>'), /canonical/, A);
  mustRefuse("perf-viewport-missing", "astro", ASTRO.replace(/<head>[\s\S]*<\/head>/, "<head><title>x</title></head>"), /template/, A);
  mustRefuse("perf-viewport-missing", "astro", ASTRO.replace(/<head>/, "<head>\n    <head>"), /several places|template/, A);
  const config = `import { defineConfig } from "astro/config";\n\nexport default defineConfig({\n  output: "static",\n});\n`;
  mustRefuse("framework-sitemap-missing", "astro", config, /dependency/, "astro.config.mjs");
  const diff = fixOf("indexing-canonical-missing", "astro").diff;
  const res = await openPr.openGithubPullRequest(input(diff), fakeGithub({ files: { "src/layouts/BaseLayout.astro": ASTRO } }).f);
  assert.equal(res.ok, true, "BaseLayout.astro is a usual Astro layout name");
  assert.equal(res.files[0].path, "src/layouts/BaseLayout.astro");
});

const NUXT_CONFIG = `// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
  modules: ["@nuxt/content"],
});
`;

test("fix, Nuxt: app.head is added to nuxt.config.ts, and never merged blindly", () => {
  for (const [rule, key] of [["perf-viewport-missing", "viewport"], ["indexing-html-lang-missing", "htmlAttrs"], ["schema-missing", "script"], ["meta-og-image-missing", "meta"]]) {
    const out = mustApply(rule, "nuxt", NUXT_CONFIG, { path: "nuxt.config.ts" });
    assert.match(out, new RegExp(`defineNuxtConfig\\(\\{\\n  app: \\{\\n    head: \\{\\n      ${key}:`), rule);
    assert.match(out, /\n    \},\n  \},\n  compatibilityDate/);
  }
  const noSemi = NUXT_CONFIG.replace("});", "})");
  mustApply("perf-viewport-missing", "nuxt", noSemi, { path: "nuxt.config.ts" });
  mustRefuse("perf-viewport-missing", "nuxt", NUXT_CONFIG.replace("  modules", "  app: { head: { title: 'x' } },\n  modules"), /"app" key/, "nuxt.config.ts");
  mustRefuse("perf-viewport-missing", "nuxt", NUXT_CONFIG.replace("  modules", "  ...sharedConfig,\n  modules"), /spread/, "nuxt.config.ts");
  mustRefuse("perf-viewport-missing", "nuxt", `export default defineNuxtConfig({ modules: [] });\n`, /template/, "nuxt.config.ts");
});

test("fix, Nuxt: a self canonical goes at the end of the script setup of app.vue", () => {
  const vue = `<script setup lang="ts">\nconst title = "Acme";\n</script>\n\n<template>\n  <NuxtPage />\n</template>\n`;
  const out = mustApply("indexing-canonical-missing", "nuxt", vue, { path: "app.vue", file: null });
  const script = out.match(/<script setup lang="ts">\n([\s\S]*?)<\/script>/)[1];
  assert.deepEqual(syntaxErrors(script, "app.ts"), []);
  assert.equal(
    script,
    `const title = "Acme";\nconst route = useRoute();\nuseHead({\n  link: [{ rel: "canonical", href: computed(() => new URL(route.path, "https://acme.test").href) }],\n});\n`,
  );
  mustRefuse("indexing-canonical-missing", "nuxt", vue.replace("const title", "const route = useRoute();\nconst title"), /"route"/, "app.vue");
  mustRefuse("indexing-canonical-missing", "nuxt", vue.replace('<script setup lang="ts">', "<script setup>"), /template/, "app.vue");
  mustRefuse("indexing-canonical-missing", "nuxt", vue.replace("const title", 'useHead({ link: [{ rel: "canonical", href: "/" }] });\nconst title'), /canonical/, "app.vue");
});

const HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Acme</title>
    <link rel="stylesheet" href="/style.css" />
  </head>
  <body>
    <h1>Acme</h1>
  </body>
</html>
`;

test("fix, static HTML and SvelteKit: head additions keep the head's own indentation", () => {
  for (const [rule, needle] of [
    ["perf-viewport-missing", '<meta name="viewport"'],
    ["indexing-canonical-missing", '<link rel="canonical" href="https://acme.test/" />'],
    ["schema-missing", '<script type="application/ld+json">'],
    ["meta-og-image-missing", '<meta property="og:image"'],
  ]) {
    const out = mustApply(rule, "static", HTML, { path: "index.html" });
    assert.ok(out.includes(`    ${needle}`), `${rule}: 4 spaces`);
    assert.ok(out.indexOf(needle) < out.indexOf("</head>"), rule);
  }
  const svelte = `<!doctype html>\n<html lang="en">\n\t<head>\n\t\t<meta charset="utf-8" />\n\t\t%sveltekit.head%\n\t</head>\n\t<body data-sveltekit-preload-data="hover">\n\t\t<div style="display: contents">%sveltekit.body%</div>\n\t</body>\n</html>\n`;
  const vp = mustApply("perf-viewport-missing", "sveltekit", svelte, { path: "src/app.html" });
  assert.match(vp, /%sveltekit\.head%\n\t\t<meta name="viewport" content="width=device-width, initial-scale=1" \/>\n\t<\/head>/);
  mustApply("indexing-html-lang-missing", "sveltekit", svelte.replace('<html lang="en">', "<html>"), { path: "src/app.html", except: ["<html>"] });
  mustApply("schema-missing", "sveltekit", svelte, { path: "src/app.html" });
  const out = mustApply("perf-viewport-missing", "static", crlf(HTML), { path: "index.html" });
  assert.ok(!/(^|[^\r])\n/.test(out));
});

test("fix, static HTML: duplicates and doubtful heads are refused", () => {
  mustRefuse("perf-viewport-missing", "static", HTML.replace("<title>", '<meta name="viewport" content="width=device-width" />\n    <title>'), /viewport/, "index.html");
  mustRefuse("schema-missing", "static", HTML.replace("</head>", '<script type="application/ld+json">{"@type":"WebSite"}</script>\n  </head>'), /JSON-LD/, "index.html");
  // Une autre donnée structurée (Organization) n'empêche pas d'ajouter le WebSite : deux blocs sont valides.
  mustApply("schema-missing", "static", HTML.replace("</head>", '<script type="application/ld+json">{"@type":"Organization"}</script>\n  </head>'), { path: "index.html" });
  mustRefuse("perf-viewport-missing", "static", "<html><head><title>x</title></head><body></body></html>\n", /template/, "index.html");
  mustRefuse("perf-viewport-missing", "static", `${HTML}${HTML}`, /several places/, "index.html");
  mustRefuse("perf-viewport-missing", "static", HTML.replace("<head>", "<headline>"), /template/, "index.html");
});

test("fix: a Sitemap line is appended to robots.txt and added to a robots route", () => {
  const txt = "User-agent: *\nDisallow: /admin/\n";
  const out = mustApply("framework-robots-no-sitemap", "static", txt, { path: "public/robots.txt" });
  assert.equal(out, "User-agent: *\nDisallow: /admin/\n\nSitemap: https://acme.test/sitemap.xml\n");
  mustRefuse("framework-robots-no-sitemap", "static", `${txt}Sitemap: https://acme.test/other.xml\n`, /Sitemap/, "public/robots.txt");
  mustRefuse("framework-robots-no-sitemap", "static", `User-agent: Googlebot\nDisallow:\n`, /template/, "public/robots.txt");
  mustRefuse("framework-robots-no-sitemap", "static", `User-agent: *\nDisallow:\n\nUser-agent: *\nDisallow: /x\n`, /several places/, "public/robots.txt");
  const route = `import type { MetadataRoute } from "next";\n\nexport default function robots(): MetadataRoute.Robots {\n  return {\n    rules: { userAgent: "*", allow: "/" },\n  };\n}\n`;
  const res = mustApply("framework-robots-no-sitemap", "nextjs", route, { path: "app/robots.ts" });
  assert.match(res, /return \{\n    sitemap: "https:\/\/acme\.test\/sitemap\.xml",\n    rules:/);
  mustRefuse("framework-robots-no-sitemap", "nextjs", route.replace("    rules", '    sitemap: "https://acme.test/s.xml",\n    rules'), /"sitemap" key/, "app/robots.ts");
});

test("fix: templates with no anchor or a dependency to add are left to a human", () => {
  // SvelteKit : le modèle de canonical n'a aucune ligne d'ancrage.
  mustRefuse("indexing-canonical-missing", "sveltekit", "<slot />\n", /template/, "src/routes/+layout.svelte");
  // Remix : le modèle ajoute un import qu'on ne sait pas fournir.
  mustRefuse("indexing-canonical-missing", "remix", `export function Layout({ children }) {\n  return (\n    <html lang="en">\n      <head>\n      </head>\n    </html>\n  );\n}\n`, undefined, "app/root.tsx");
});
