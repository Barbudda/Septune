import { createSign } from "node:crypto";

/**
 * Client de la GitHub App, sans dépendance : JWT RS256 signé avec node:crypto,
 * jeton d'installation restreint au dépôt visé, appels REST par fetch avec un
 * délai maximal et l'en-tête de version d'API.
 *
 * Tout se règle par l'environnement, lu AU MOMENT DE L'APPEL (les tests le
 * changent, et un déploiement sans clés doit simplement dire « indisponible »).
 * La disponibilité dépend des clés seules, jamais de RANKFORGE_MODE.
 */

export const GITHUB_API = "https://api.github.com";
const API_VERSION = "2022-11-28";
/** Une réponse qui tarde plus que ça est traitée comme une panne : une action serveur ne doit pas pendre. */
const TIMEOUT_MS = 10_000;

export type Fetch = typeof fetch;

export interface GithubEnv {
  appId: string;
  privateKey: string;
  slug: string;
  clientId: string;
  clientSecret: string;
  webhookSecret: string;
}

/** Les six valeurs sont nécessaires : installer, ouvrir une PR et suivre sa fusion. */
export function githubEnv(): GithubEnv | null {
  const e = process.env;
  const env = {
    appId: e.GITHUB_APP_ID?.trim() ?? "",
    privateKey: e.GITHUB_APP_PRIVATE_KEY?.trim() ?? "",
    slug: e.GITHUB_APP_SLUG?.trim() ?? "",
    clientId: e.GITHUB_CLIENT_ID?.trim() ?? "",
    clientSecret: e.GITHUB_CLIENT_SECRET?.trim() ?? "",
    webhookSecret: e.GITHUB_WEBHOOK_SECRET?.trim() ?? "",
  };
  if (Object.values(env).some((v) => !v)) return null;
  // Le slug finit dans une URL : on n'accepte que ce que GitHub produit.
  if (!/^[a-z0-9][a-z0-9-]{0,99}$/i.test(env.slug)) return null;
  return env;
}

export function githubAppConfigured(): boolean {
  return githubEnv() !== null;
}

/**
 * La clé PEM telle qu'on la colle dans un tableau de bord : `\n` littéraux, guillemets
 * autour, ou le fichier entier encodé en base64 (un seul bloc, sans retours à la ligne).
 */
export function normalizePrivateKey(raw: string): string {
  let key = raw.trim().replace(/^["']|["']$/g, "");
  if (!key.includes("-----BEGIN")) {
    try {
      key = Buffer.from(key, "base64").toString("utf8");
    } catch {
      /* laissé tel quel : la signature échouera avec un message clair */
    }
  }
  return key.replace(/\\n/g, "\n").trim();
}

const b64url = (v: string | Buffer) => Buffer.from(v).toString("base64url");

/** JWT de l'App (10 minutes au plus côté GitHub ; 9 ici, iat reculé d'une minute pour les horloges décalées). */
export function createAppJwt(appId: string, privateKey: string, nowSec = Math.floor(Date.now() / 1000)): string {
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64url(JSON.stringify({ iat: nowSec - 60, exp: nowSec + 540, iss: appId }));
  const signature = createSign("RSA-SHA256").update(`${head}.${body}`).sign(normalizePrivateKey(privateKey));
  return `${head}.${body}.${b64url(signature)}`;
}

/** Erreur d'API : le statut sert à choisir le message, le détail ne sort jamais vers le client. */
export class GithubError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "GithubError";
  }
}

export interface GhResult<T = unknown> {
  status: number;
  data: T;
}

/**
 * Un appel REST. Les statuts de `allow` sont rendus tels quels (404 et 422 sont
 * des réponses normales pour « le fichier n'existe pas » ou « la branche existe »),
 * tous les autres lèvent une GithubError.
 */
export async function ghRequest<T = unknown>(
  method: "GET" | "POST" | "PUT" | "DELETE",
  path: string,
  opts: { token: string; body?: unknown; allow?: number[]; f?: Fetch; base?: string },
): Promise<GhResult<T>> {
  const { token, body, allow = [], f = fetch, base = GITHUB_API } = opts;
  const res = await f(`${base}${path}`, {
    method,
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "x-github-api-version": API_VERSION,
      "user-agent": "septune-github-app",
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (res.ok || allow.includes(res.status)) return { status: res.status, data: data as T };
  const detail = typeof data === "object" && data && "message" in data ? String((data as { message: unknown }).message) : "";
  throw new GithubError(res.status, `GitHub ${method} ${path.split("?")[0]} answered ${res.status}${detail ? `: ${detail}` : ""}`);
}

/**
 * Jeton d'installation. Avec `repo`, il ne vaut que pour ce dépôt, avec le strict
 * nécessaire : contents:write et pull_requests:write pour la PR, metadata:read.
 * Sans `repo` (lister les dépôts de l'installation), metadata:read seul.
 */
export async function installationToken(installationId: number, repo: string | null, f: Fetch = fetch): Promise<string> {
  const env = githubEnv();
  if (!env) throw new GithubError(503, "The GitHub App isn't configured.");
  const jwt = createAppJwt(env.appId, env.privateKey);
  const body = repo
    ? { repositories: [repo], permissions: { contents: "write", pull_requests: "write", metadata: "read" } }
    : { permissions: { metadata: "read" } };
  const { data } = await ghRequest<{ token?: string }>("POST", `/app/installations/${installationId}/access_tokens`, {
    token: jwt,
    body,
    f,
  });
  if (!data?.token) throw new GithubError(502, "GitHub returned no installation token.");
  return data.token;
}

/** Message affichable pour une erreur d'API ; le détail technique reste dans les journaux. */
export function friendlyGithubError(e: unknown): string {
  if (e instanceof GithubError) {
    if (e.status === 404) return "Septune's GitHub App can't find this installation or repository. Reinstall it from Settings.";
    if (e.status === 403 || e.status === 401) return "GitHub refused the request: the installation is suspended or lacks a permission.";
    if (e.status === 422) return "Septune's GitHub App can't access this repository. Add it to the app's repositories on GitHub.";
    return `GitHub didn't answer as expected (HTTP ${e.status}). Try again in a minute.`;
  }
  return "Couldn't reach GitHub. Try again in a minute.";
}
