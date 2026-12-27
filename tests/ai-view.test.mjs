// What /tools/ai-view reports, on hand-written HTML (no network).
// Run: npm run test:tools
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { tmp } from "./tmp.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let m;

before(async () => {
  const out = join(tmp("rf-ai-view-"), "ai-view.mjs");
  await build({
    stdin: {
      contents: 'export * from "@/lib/audit/ai-view"; export { stripTags } from "@/lib/agents/crawl";',
      resolveDir: ROOT,
      loader: "ts",
    },
    outfile: out,
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node18",
    tsconfig: join(ROOT, "tsconfig.json"),
    logLevel: "silent",
  });
  m = await import(pathToFileURL(out).href);
});

const URL_ = "https://acme.test/pricing";
const page = (over = {}) => ({ url: URL_, statusCode: 200, html: "<p>x</p>", title: "Acme", metaDescription: null, links: [], jsonLd: [], wordCount: 120, ...over });
const none = { blocks: [], truncated: false };
const report = (p, site = { robotsTxt: "", robotsStatus: 404 }, text = none) => m.aiViewReport(URL_, page(p), text, site);
const bot = (r, name) => r.crawlers.find((c) => c.bot === name);

test("blocks keep reading order and kinds, and leave out what isn't text", () => {
  const { blocks, truncated } = m.textBlocks(
    `<html><head><title>T</title></head><body><script>var a="secret"</script><h1><span>F</span><span>ast</span> <em>bread</em></h1>
     <p>It is <b>free</b>, really &amp; truly.</p><nav><a href="/a">Audit</a><a href="/b">Docs</a></nav><ul><li><p>Rye</p></li><li>Rolls</li></ul>
     <noscript>Enable JavaScript</noscript><template>later</template><!-- note --></body></html>`,
    m.stripTags,
  );
  assert.deepEqual(blocks, [
    { kind: 1, text: "Fast bread" },
    { kind: "p", text: "It is free, really & truly." },
    { kind: "p", text: "Audit Docs" },
    { kind: "li", text: "Rye" },
    { kind: "li", text: "Rolls" },
  ]);
  assert.equal(truncated, false);
});

test("a very long page is cut and says so", () => {
  const { blocks, truncated } = m.textBlocks(`<body>${"<p>word</p>".repeat(500)}</body>`, m.stripTags);
  assert.equal(truncated, true);
  assert.equal(blocks.length, 200);
});

test("verdicts: readable, thin, empty shell, refused", () => {
  assert.equal(report({}).verdict, "readable");
  assert.equal(report({ wordCount: 12 }).verdict, "thin");
  assert.equal(report({ wordCount: 3, html: '<body><div id="root"></div><script src="/a.js"></script></body>' }).verdict, "empty");
  assert.equal(report({ wordCount: 0 }).verdict, "empty");
  assert.equal(report({ statusCode: 403 }).verdict, "refused");
});

test("robots.txt is applied per crawler and per path", () => {
  const r = report({}, { robotsStatus: 200, robotsTxt: "User-agent: GPTBot\nDisallow: /\n\nUser-agent: ClaudeBot\nDisallow: /blog\n" });
  assert.equal(bot(r, "GPTBot").allowed, false);
  assert.equal(bot(r, "ClaudeBot").allowed, true);
  assert.equal(bot(r, "Googlebot").allowed, true);
});

test("an unreachable robots.txt gives no answer, a missing one allows", () => {
  for (const robotsStatus of [0, 503]) assert.ok(report({}, { robotsStatus }).crawlers.every((c) => c.allowed === null));
  assert.ok(report({}).crawlers.every((c) => c.allowed === true));
});
