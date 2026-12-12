// Account space: deletion order, export without secrets, ticket validation.
// Run: npm run test:account
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { tmp } from "./tmp.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let core;
let tickets;

async function load(entry, name, outDir) {
  await build({
    entryPoints: [join(ROOT, entry)],
    outfile: join(outDir, `${name}.mjs`),
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node18",
    tsconfig: join(ROOT, "tsconfig.json"),
    logLevel: "silent",
  });
  return import(pathToFileURL(join(outDir, `${name}.mjs`)).href);
}

before(async () => {
  const outDir = tmp("sp-account-");
  core = await load("src/lib/account-settings/core.ts", "core", outDir);
  tickets = await load("src/lib/support/tickets.ts", "tickets", outDir);
});

function deps(log, over = {}) {
  return {
    verifyPassword: async () => (log.push("password"), true),
    cancelSubscriptions: async () => void log.push("stripe"),
    revokeGoogle: async () => void log.push("google"),
    deleteUser: async () => (log.push("delete"), null),
    ...over,
  };
}
const input = { email: "Jane@Example.com", typedEmail: "jane@example.com", password: "pw" };

test("deletion runs password, Stripe, Google, then the user, in that order", async () => {
  const log = [];
  const r = await core.deleteAccount(deps(log), input);
  assert.equal(r.ok, true);
  assert.deepEqual(log, ["password", "stripe", "google", "delete"]);
});

test("when Stripe fails nothing is revoked or deleted, and the reason is given", async () => {
  const log = [];
  const r = await core.deleteAccount(
    deps(log, { cancelSubscriptions: async () => { log.push("stripe"); throw new Error("boom"); } }),
    input,
  );
  assert.equal(r.ok, false);
  assert.equal(r.step, "stripe");
  assert.match(r.error, /nothing was deleted/);
  assert.deepEqual(log, ["password", "stripe"]);
});

test("a wrong password or a wrong typed email stops before Stripe", async () => {
  const log = [];
  const badPw = await core.deleteAccount(deps(log, { verifyPassword: async () => false }), input);
  assert.equal(badPw.step, "password");
  const badEmail = await core.deleteAccount(deps(log), { ...input, typedEmail: "other@example.com" });
  assert.equal(badEmail.step, "input");
  assert.deepEqual(log, []);
});

test("a Google failure does not block the deletion", async () => {
  const log = [];
  const r = await core.deleteAccount(deps(log, { revokeGoogle: async () => { throw new Error("offline"); } }), input);
  assert.equal(r.ok, true);
  assert.deepEqual(log, ["password", "stripe", "delete"]);
});

test("a failed user deletion is reported, after Stripe was cancelled", async () => {
  const r = await core.deleteAccount(deps([], { deleteUser: async () => "db down" }), input);
  assert.equal(r.ok, false);
  assert.equal(r.step, "delete");
});

test("cancelLiveSubscriptions skips ended ones and propagates a Stripe error", async () => {
  const cancelled = [];
  const stripe = {
    subscriptions: {
      list: async () => ({ data: [{ id: "a", status: "active" }, { id: "b", status: "canceled" }, { id: "c", status: "past_due" }, { id: "d", status: "incomplete_expired" }] }),
      cancel: async (id) => void cancelled.push(id),
    },
  };
  assert.equal(await core.cancelLiveSubscriptions(stripe, "cus_1"), 2);
  assert.deepEqual(cancelled, ["a", "c"]);
  stripe.subscriptions.cancel = async () => { throw new Error("stripe down"); };
  await assert.rejects(() => core.cancelLiveSubscriptions(stripe, "cus_1"), /stripe down/);
});

test("the export keeps the user's data and drops every token and secret", () => {
  const out = core.buildExport({
    exportedAt: "2026-12-12T00:00:00Z",
    account: { id: "u1", email: "jane@example.com" },
    tables: {
      repositories: [{ id: "r1", full_name: "a/b", client_name: "Acme" }],
      report_shares: [{ id: "s1", token: "SHARE-SECRET", audit_id: "a1" }],
      memories: [{ id: "m1", content: "x", embedding: [0.1], metadata: { api_key: "k", note: "ok" } }],
      profiles: [{ id: "u1", refresh_token: "GOOGLE-REFRESH", name: "Jane" }],
    },
    googleConnectedAt: "2026-12-01T00:00:00Z",
    unavailable: ["support_tickets"],
  });
  const json = JSON.stringify(out);
  for (const secret of ["SHARE-SECRET", "GOOGLE-REFRESH", "embedding", "api_key"]) assert.ok(!json.includes(secret), secret);
  assert.equal(out.repositories[0].client_name, "Acme");
  assert.equal(out.memories[0].metadata.note, "ok");
  assert.equal(out.profiles[0].name, "Jane");
  assert.deepEqual(out.search_console, { connected: true, connected_at: "2026-12-01T00:00:00Z" });
  assert.deepEqual(out.not_included, ["support_tickets"]);
});

test("profile, email, password and client name validation", () => {
  assert.equal(core.checkLabel("   ", "Name").ok, false);
  assert.equal(core.checkLabel("x".repeat(81), "Name").ok, false);
  assert.deepEqual(core.checkLabel("  Ada   Lovelace ", "Name"), { ok: true, value: "Ada Lovelace" });
  assert.equal(core.checkEmail("nope").ok, false);
  assert.equal(core.checkEmail(" A@B.io ").value, "a@b.io");
  assert.equal(core.checkNewPassword("short", "old").ok, false);
  assert.equal(core.checkNewPassword("samesame1", "samesame1").ok, false);
  assert.equal(core.checkNewPassword("longenough1", "old").ok, true);
  assert.deepEqual(core.checkClientName("  "), { ok: true, value: null });
  assert.equal(core.checkClientName("y".repeat(81)).ok, false);
});

test("a ticket needs a subject, a known category and a message", () => {
  const ok = tickets.validateNewTicket({ subject: "  Audit   stuck ", category: "bug", message: " It hangs.\r\n" });
  assert.deepEqual(ok, { ok: true, value: { subject: "Audit stuck", category: "bug", message: "It hangs." } });
  assert.equal(tickets.validateNewTicket({ subject: "hi", category: "bug", message: "x" }).ok, false);
  assert.equal(tickets.validateNewTicket({ subject: "Valid subject", category: "staff", message: "x" }).ok, false);
  assert.equal(tickets.validateNewTicket({ subject: "Valid subject", category: "bug", message: "   " }).ok, false);
  assert.equal(tickets.validateNewTicket({ subject: "s".repeat(121), category: "bug", message: "x" }).ok, false);
  assert.equal(tickets.validateNewTicket({ subject: "Valid subject", category: "bug", message: "m".repeat(5001) }).ok, false);
});

test("the database's burst error is recognised and a closed ticket refuses a customer reply", async () => {
  assert.equal(tickets.isRateLimited({ message: "support_rate_limited" }), true);
  assert.equal(tickets.isRateLimited({ message: "other" }), false);
  const db = {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { user_id: "u1", status: "closed" } }) }) }) }),
  };
  const r = await tickets.replyToTicket(db, "t1", "user", "hello");
  assert.equal(r.ok, false);
  assert.match(r.error, /closed/);
});
