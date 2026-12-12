// Console admin : mot de passe, code à six chiffres, session signée, et
// l'offre accordée. Le vrai code est assemblé par esbuild, sans réseau.
// Run: npm run test:admin
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { tmp } from "./tmp.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let c, pricing;

before(async () => {
  const outdir = tmp("septune-admin-");
  await build({
    entryPoints: [join(ROOT, "src/lib/admin/crypto.ts"), join(ROOT, "src/lib/pricing.ts")],
    outdir, outbase: join(ROOT, "src/lib"), bundle: true, platform: "node", format: "esm",
    tsconfig: join(ROOT, "tsconfig.json"), logLevel: "silent",
  });
  c = await import(pathToFileURL(join(outdir, "admin/crypto.js")).href);
  pricing = await import(pathToFileURL(join(outdir, "pricing.js")).href);
});

// "12345678901234567890" en base32 : le secret des vecteurs de la RFC 6238.
const RFC_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

test("TOTP : vecteurs de la RFC 6238 (six derniers chiffres)", () => {
  for (const [seconds, code] of [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [20000000000, "353130"]]) {
    assert.equal(c.totpAt(RFC_SECRET, Math.floor(seconds / 30)), code);
  }
});

test("TOTP : un pas de décalage accepté, pas deux, et rien d'autre que six chiffres", () => {
  const now = 1234567890_000;
  const step = Math.floor(now / 30000);
  assert.equal(c.matchTotp(RFC_SECRET, c.totpAt(RFC_SECRET, step - 1), now), step - 1);
  assert.equal(c.matchTotp(RFC_SECRET, c.totpAt(RFC_SECRET, step - 2), now), null);
  for (const bad of ["", "12345", "1234567", "abcdef", "٠٠٥٩٢٤"]) assert.equal(c.matchTotp(RFC_SECRET, bad, now), null);
});

test("mot de passe : le bon passe, les autres non, un hachage mal formé ferme", async () => {
  const hash = await c.hashPassword("une phrase bien longue");
  assert.ok(!hash.includes("$"));
  assert.equal(await c.verifyPassword("une phrase bien longue", hash), true);
  assert.equal(await c.verifyPassword("une phrase bien longuE", hash), false);
  assert.equal(await c.verifyPassword("", hash), false);
  assert.equal(await c.verifyPassword("x", "n'importe quoi"), false);
});

test("configuration incomplète ou mal formée : console fermée", async () => {
  const hash = await c.hashPassword("une phrase bien longue");
  const totp = c.newTotpSecret();
  assert.ok(c.adminSecrets({ SEPTUNE_ADMIN_PASSWORD_HASH: hash, SEPTUNE_ADMIN_TOTP_SECRET: totp }));
  assert.equal(c.adminSecrets({}), null);
  assert.equal(c.adminSecrets({ SEPTUNE_ADMIN_PASSWORD_HASH: hash }), null);
  assert.equal(c.adminSecrets({ SEPTUNE_ADMIN_PASSWORD_HASH: "motdepasse", SEPTUNE_ADMIN_TOTP_SECRET: totp }), null);
});

test("session : liée à l'utilisateur, au temps et aux secrets", async () => {
  const s = { passwordHash: await c.hashPassword("une phrase bien longue"), totpSecret: RFC_SECRET };
  const now = 1_700_000_000_000;
  const token = c.issueSession("user-1", s, now);
  assert.equal(c.verifySession(token, "user-1", s, now + 1000), true);
  assert.equal(c.verifySession(token, "user-2", s, now), false);
  assert.equal(c.verifySession(token, "user-1", s, now + c.SESSION_MS), false);
  const [uid, exp, mac] = token.split(".");
  assert.equal(c.verifySession(`${uid}.${Number(exp) + 9e9}.${mac}`, "user-1", s, now), false);
  assert.equal(c.verifySession(token, "user-1", { ...s, passwordHash: await c.hashPassword("un autre mot de passe") }, now), false);
  for (const bad of [undefined, "", "a.b", "a.b.c", `${uid}.${exp}.`]) assert.equal(c.verifySession(bad, "user-1", s, now), false);
});

test("offre accordée : la plus haute des deux, et elle expire", () => {
  const now = Date.parse("2027-01-01T00:00:00Z");
  const plan = (paid, grant) => pricing.accountPlan(paid, grant, now);
  assert.equal(plan("free", null), "free");
  assert.equal(plan("free", { comp_plan: "pro", comp_until: null }), "pro");
  assert.equal(plan("studio", { comp_plan: "pro", comp_until: null }), "studio");
  assert.equal(plan("free", { comp_plan: "pro", comp_until: "2026-12-31T00:00:00Z" }), "free");
  assert.equal(plan("pro", { comp_plan: "studio", comp_until: "2027-02-01T00:00:00Z" }), "studio");
});
