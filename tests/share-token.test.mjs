// Jeton de partage d'un rapport : format, entropie, rejets.
// Run: npm run test:share
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let mod;

before(async () => {
  const outDir = mkdtempSync(join(tmpdir(), "rf-share-"));
  await build({
    entryPoints: [join(ROOT, "src/lib/share/token.ts")],
    outfile: join(outDir, "token.mjs"),
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node18",
    logLevel: "silent",
  });
  mod = await import(pathToFileURL(join(outDir, "token.mjs")).href);
});

test("un jeton fait 43 caractères base64url et passe sa propre validation", () => {
  const t = mod.newShareToken();
  assert.equal(t.length, 43);
  assert.match(t, /^[A-Za-z0-9_-]+$/);
  assert.equal(mod.isShareToken(t), true);
});

test("1000 tirages, aucun doublon", () => {
  const seen = new Set();
  for (let i = 0; i < 1000; i++) seen.add(mod.newShareToken());
  assert.equal(seen.size, 1000);
});

test("les jetons mal formés sont rejetés", () => {
  const ok = mod.newShareToken();
  const bad = [
    "",
    ok.slice(0, 42),
    `${ok}A`,
    `${ok.slice(0, 40)}a/b`,
    `${ok.slice(0, 40)}a+b`,
    `${ok.slice(0, 42)}=`,
    `${ok.slice(0, 40)}a.b`,
    "../".repeat(15).slice(0, 43),
    `${ok.slice(0, 42)}\n`,
    undefined,
    null,
    42,
    ["a".repeat(43)],
  ];
  for (const s of bad) assert.equal(mod.isShareToken(s), false, JSON.stringify(s));
});
