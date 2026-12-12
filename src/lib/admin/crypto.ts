import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/**
 * The console's own lock, on top of the Septune sign-in: a password of its
 * own (scrypt), a six-digit code (TOTP, RFC 6238) and a short signed session.
 * Pure functions on node:crypto, so tests run them and
 * scripts/admin-setup.mjs reuses them.
 */

// ── Password ───────────────────────────────────────────────────────────
const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const MIN_PASSWORD_LENGTH = 14;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 32, SCRYPT, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

/** "scrypt:<salt>:<key>" in hex. No "$": Next expands it in .env files. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

const HASH_RE = /^scrypt:([0-9a-f]{32}):([0-9a-f]{64})$/;

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const m = HASH_RE.exec(stored);
  if (!m || password.length > 256) return false;
  return timingSafeEqual(await derive(password, Buffer.from(m[1]!, "hex")), Buffer.from(m[2]!, "hex"));
}

// ── One-time code ──────────────────────────────────────────────────────
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_MS = 30_000;

export function newTotpSecret(): string {
  // 32 base32 characters = 160 bits, the size RFC 4226 recommends.
  return Array.from(randomBytes(32), (b) => B32[b % 32]).join("");
}

function base32Decode(s: string): Buffer {
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const c of s) {
    value = ((value << 5) | B32.indexOf(c)) & 0xfff;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((value >> bits) & 0xff);
    }
  }
  return Buffer.from(out);
}

export function totpAt(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", base32Decode(secret)).update(counter).digest();
  const at = mac[19]! & 0xf;
  return String((mac.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** The time step the code belongs to (one step of clock drift allowed each way), or null. */
export function matchTotp(secret: string, code: string, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const current = Math.floor(now / STEP_MS);
  let hit: number | null = null;
  for (const step of [current, current - 1, current + 1]) {
    if (timingSafeEqual(Buffer.from(totpAt(secret, step)), Buffer.from(code)) && hit === null) hit = step;
  }
  return hit;
}

// ── Configuration ──────────────────────────────────────────────────────
export interface AdminSecrets {
  passwordHash: string;
  totpSecret: string;
}

/** Both secrets, well-formed, or null: a half-configured console stays closed. */
export function adminSecrets(env: Record<string, string | undefined> = process.env): AdminSecrets | null {
  const passwordHash = env.SEPTUNE_ADMIN_PASSWORD_HASH?.trim() ?? "";
  const totpSecret = env.SEPTUNE_ADMIN_TOTP_SECRET?.trim() ?? "";
  if (!HASH_RE.test(passwordHash) || !/^[A-Z2-7]{32}$/.test(totpSecret)) return null;
  return { passwordHash, totpSecret };
}

// ── Session ────────────────────────────────────────────────────────────
export const SESSION_MS = 2 * 60 * 60 * 1000;

/**
 * The signing key comes from both secrets: no third variable to set, and
 * changing the password or the code's secret signs every console session out.
 */
function sign(body: string, s: AdminSecrets): Buffer {
  return createHmac("sha256", `${s.totpSecret}:${s.passwordHash}`).update(`septune-admin-session:${body}`).digest();
}

export function issueSession(userId: string, s: AdminSecrets, now = Date.now()): string {
  const body = `${userId}.${now + SESSION_MS}`;
  return `${body}.${sign(body, s).toString("base64url")}`;
}

/** True when the token is ours, belongs to this user and hasn't expired. */
export function verifySession(token: string | undefined, userId: string, s: AdminSecrets, now = Date.now()): boolean {
  const parts = token?.split(".") ?? [];
  if (parts.length !== 3) return false;
  const [uid, exp, mac] = parts as [string, string, string];
  const given = Buffer.from(mac, "base64url");
  const expected = sign(`${uid}.${exp}`, s);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
  return uid === userId && Number(exp) > now;
}
