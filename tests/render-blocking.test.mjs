// Comptage des ressources bloquantes du <head> par le vrai crawler, sur un
// serveur local. Origine (2026-12-11) : le <script nomodule> que Next.js pose
// sur chaque page était compté comme bloquant, et tout site Next perdait des
// points de performance. Run: npm run test:parity
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let crawl;
let server;
let origin;

const HEAD = [
  '<link rel="stylesheet" href="/fonts.css">',
  '<link rel="stylesheet" href="/app.css">',
  '<script src="/a.js" async=""></script>',
  '<script src="/polyfills.js" noModule=""></script>',
  '<script type="module" src="/m.js"></script>',
].join("");

before(async () => {
  // Le garde SSRF refuse 127.0.0.1 hors développement ; la CLI locale lève la
  // même barrière par cette variable (src/lib/net/ssrf.ts).
  process.env.RANKFORGE_ALLOW_LOCAL = "1";
  const outDir = mkdtempSync(join(tmpdir(), "rf-blocking-"));
  await build({
    stdin: { contents: 'export { crawl } from "./src/lib/agents/crawl.ts";', resolveDir: ROOT, loader: "ts" },
    outfile: join(outDir, "crawl.mjs"),
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node18",
    tsconfig: join(ROOT, "tsconfig.json"),
    logLevel: "silent",
  });
  ({ crawl } = await import(pathToFileURL(join(outDir, "crawl.mjs")).href));

  server = createServer((req, res) => {
    if (req.url === "/" || req.url === "/sync") {
      const extra = req.url === "/sync" ? '<script src="/sync.js"></script>' : "";
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(`<!doctype html><html lang="en"><head><title>t</title>${HEAD}${extra}</head><body><h1>x</h1></body></html>`);
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(() => server?.close());

test("a nomodule script is not render-blocking", async () => {
  const [p] = await crawl(`${origin}/`, { maxPages: 1 });
  assert.deepEqual(p.renderBlocking, { scripts: 0, stylesheets: 2 });
});

test("a plain sync script still is", async () => {
  const [p] = await crawl(`${origin}/sync`, { maxPages: 1 });
  assert.equal(p.renderBlocking.scripts, 1);
});
