import type { SupabaseClient } from "@supabase/supabase-js";
import { type Fetch, GithubError, ghRequest, githubEnv } from "./app";
import { fetchGithubUser } from "./access";

/**
 * Rattacher une installation de la GitHub App à un compte Septune.
 *
 * `installation_id` arrive dans l'URL de retour : n'importe qui peut la
 * fabriquer. Elle ne vaut rien tant que GitHub n'a pas confirmé que CET
 * utilisateur GitHub a accès à cette installation : on échange le `code` OAuth
 * (option « Request user authorization during installation ») contre un jeton
 * utilisateur, on lit GET /user/installations et GET /user, et on jette le jeton.
 * Il n'est jamais stocké ; l'identité GitHub vérifiée (id, login), elle, l'est :
 * c'est elle qui sert ensuite à exiger un droit d'écriture sur chaque dépôt
 * (access.ts), car une installation d'organisation est visible de tous ses membres.
 */

export interface UserInstallation {
  id: number;
  login: string;
  /** Id du compte (ou de l'organisation) où l'App est installée. */
  accountId: number | null;
  type: "User" | "Organization";
  suspendedAt: string | null;
}

export type AttachStatus = "connected" | "denied" | "taken" | "error";

const OAUTH_TOKEN_URL = "https://github.com/login/oauth/access_token";
const TIMEOUT_MS = 10_000;
const PAGE = 100;
const MAX_PAGES = 10;

/** Le jeton utilisateur, ou null quand GitHub refuse le code (périmé, déjà utilisé, falsifié). */
export async function exchangeUserCode(code: string, f: Fetch = fetch): Promise<string | null> {
  const env = githubEnv();
  if (!env) throw new GithubError(503, "The GitHub App isn't configured.");
  const res = await f(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", "user-agent": "septune-github-app" },
    body: JSON.stringify({ client_id: env.clientId, client_secret: env.clientSecret, code }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new GithubError(res.status, `GitHub OAuth answered ${res.status}`);
  const json = (await res.json().catch(() => null)) as { access_token?: string; error?: string } | null;
  return json?.access_token ? json.access_token : null;
}

interface RawInstallation {
  id: number;
  account?: { login?: string; id?: number; type?: string } | null;
  suspended_at?: string | null;
}

/** Toutes les installations que ce jeton utilisateur peut voir, page par page. */
export async function listUserInstallations(userToken: string, f: Fetch = fetch): Promise<UserInstallation[]> {
  const out: UserInstallation[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data } = await ghRequest<{ total_count?: number; installations?: RawInstallation[] }>(
      "GET",
      `/user/installations?per_page=${PAGE}&page=${page}`,
      { token: userToken, f },
    );
    const batch = data?.installations ?? [];
    for (const i of batch) {
      if (typeof i.id !== "number" || !i.account?.login) continue;
      out.push({
        id: i.id,
        login: i.account.login,
        accountId: typeof i.account.id === "number" ? i.account.id : null,
        type: i.account.type === "Organization" ? "Organization" : "User",
        suspendedAt: i.suspended_at ?? null,
      });
    }
    if (batch.length < PAGE || out.length >= (data?.total_count ?? Infinity)) break;
  }
  return out;
}

/**
 * Vérifie et enregistre. `db` est le client service-role : la table n'est
 * inscriptible par personne d'autre. Une installation déjà rattachée à un autre
 * compte Septune n'est jamais reprise en silence (« taken »).
 */
export async function attachInstallation(p: {
  code: string;
  installationId: number;
  userId: string;
  db: SupabaseClient;
  f?: Fetch;
}): Promise<AttachStatus> {
  const f = p.f ?? fetch;
  try {
    const userToken = await exchangeUserCode(p.code, f);
    if (!userToken) return "denied";
    const owned = (await listUserInstallations(userToken, f)).find((i) => i.id === p.installationId);
    if (!owned) return "denied";
    const who = await fetchGithubUser(userToken, f);
    if (!who) return "error";

    const identity = { github_user_id: who.id, github_login: who.login, account_id: owned.accountId };
    const row = { installation_id: owned.id, user_id: p.userId, account_login: owned.login, account_type: owned.type, suspended_at: owned.suspendedAt, ...identity };
    const inserted = await p.db.from("github_installations").insert(row);
    if (!inserted.error) return "connected";
    if (inserted.error.code !== "23505") {
      console.error("[github] attach insert failed:", inserted.error.message);
      return "error";
    }
    // Déjà connue : à nous, on rafraîchit ; à un autre compte, on s'arrête.
    const { data } = await p.db.from("github_installations").select("user_id").eq("installation_id", owned.id).maybeSingle();
    if (!data) return "error";
    if (data.user_id !== p.userId) return "taken";
    const { error } = await p.db
      .from("github_installations")
      .update({ account_login: owned.login, account_type: owned.type, suspended_at: owned.suspendedAt, ...identity })
      .eq("installation_id", owned.id);
    return error ? "error" : "connected";
  } catch (e) {
    console.error("[github] attach failed:", e instanceof Error ? e.message : e);
    return "error";
  }
}
