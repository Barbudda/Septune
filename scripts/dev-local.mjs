// L'outil complet sur ta machine, avec une base de test : npm run dev:local
//
// Demande Docker Desktop. Démarre Supabase en local, passe les migrations,
// crée deux comptes de test et lance le site sur http://localhost:3100. Les
// clés de .env.local ne servent pas : la base est locale, et Stripe, Resend,
// GitHub et Google sont coupés. La production n'est jamais touchée.
//
//   npm run dev:local              tout démarrer
//   npm run dev:local -- --code    le code à six chiffres du moment
//   npm run dev:local -- --reset   repartir d'une base vide
import { execSync, spawn } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { hashPassword, totpAt } from "../src/lib/admin/crypto.ts";

// Valables seulement sur la base locale : ni secrets, ni à réutiliser.
const PASSWORD = "septune-local-2026";
const CONSOLE_PASSWORD = "console locale septune";
const TOTP = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
const OPERATOR = "admin@septune.test";
const CUSTOMER = "client@septune.test";
const PORT = "3100";

const code = () => totpAt(TOTP, Math.floor(Date.now() / 30000));
if (process.argv.includes("--code")) {
  console.log(code());
  process.exit(0);
}

const supabase = (args, stdio = "inherit") => execSync(`npx supabase ${args}`, { stdio, encoding: "utf8" });
supabase("start -x studio,imgproxy,edge-runtime,logflare,vector,realtime,storage-api,postgres-meta,supavisor", "ignore");
supabase(process.argv.includes("--reset") ? "db reset --local --yes" : "migration up --local --yes");
const status = JSON.parse(supabase("status -o json", ["ignore", "pipe", "ignore"]));
const url = status.API_URL;
if (!/^https?:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error(`Base non locale : ${url}`);
const publishable = status.PUBLISHABLE_KEY ?? status.ANON_KEY;
const secret = status.SECRET_KEY ?? status.SERVICE_ROLE_KEY;

const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
for (const [email, name] of [[OPERATOR, "Opérateur"], [CUSTOMER, "Client test"]]) {
  const { error } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { name } });
  if (error && error.code !== "email_exists") throw error;
}

console.log(`
  Site       http://localhost:${PORT}
  Client     ${CUSTOMER} / ${PASSWORD}
  Opérateur  ${OPERATOR} / ${PASSWORD}
  Console    http://localhost:${PORT}/admin, une fois connecté en opérateur
             mot de passe « ${CONSOLE_PASSWORD} », code : npm run dev:local -- --code
  E-mails    http://localhost:54324
`);

const off = ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "RESEND_API_KEY", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GITHUB_APP_ID", "GITHUB_APP_PRIVATE_KEY", "GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET", "ANTHROPIC_API_KEY", "CRUX_API_KEY"];
spawn("npx", ["next", "dev", "-p", PORT], {
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    // L'environnement du processus passe avant .env.local ; vide vaut absent.
    ...Object.fromEntries(off.map((k) => [k, ""])),
    NEXT_PUBLIC_APP_URL: `http://localhost:${PORT}`,
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishable,
    SUPABASE_SECRET_KEY: secret,
    RANKFORGE_ADMIN_EMAILS: OPERATOR,
    RANKFORGE_LLM: "",
    SEPTUNE_ADMIN_PASSWORD_HASH: await hashPassword(CONSOLE_PASSWORD),
    SEPTUNE_ADMIN_TOTP_SECRET: TOTP,
    CRON_SECRET: "local",
  },
});
