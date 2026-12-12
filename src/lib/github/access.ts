import { type Fetch, ghRequest } from "./app";

/**
 * Qui a le droit d'agir sur un dépôt, vu de GitHub.
 *
 * Septune agit avec le jeton de l'App, qui voit tous les dépôts de l'installation. Sans
 * ce contrôle, n'importe quel membre d'une organisation qui rattache l'installation
 * pourrait faire lire un dépôt privé ou ouvrir une PR là où lui-même ne peut pas écrire.
 * On exige donc, avant TOUTE lecture de contenu et TOUTE écriture, que la personne
 * (identité GitHub vérifiée au rattachement : id et login) ait write, maintain ou admin.
 * Réponse inattendue, erreur d'API, identité absente : refus.
 */

export interface GithubIdentity {
  id: number;
  login: string;
}

/** L'identité GitHub vérifiée d'une installation, et si l'installation est son propre compte personnel. */
export interface RepoActor {
  githubUserId: number | null;
  githubLogin: string | null;
  /** Installation sur le compte personnel de cette même personne : elle est propriétaire de chaque dépôt, rien à demander à GitHub. */
  ownsAccount: boolean;
}

export type AccessCheck = { ok: true } | { ok: false; error: string };

/** L'id et le login du porteur d'un jeton utilisateur, ou null si la réponse n'a pas la forme attendue. */
export async function fetchGithubUser(userToken: string, f: Fetch = fetch): Promise<GithubIdentity | null> {
  const { data } = await ghRequest<{ id?: unknown; login?: unknown }>("GET", "/user", { token: userToken, f });
  if (!data || typeof data !== "object") return null;
  const { id, login } = data;
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) return null;
  if (typeof login !== "string" || !/^[A-Za-z0-9-]{1,39}$/.test(login)) return null;
  return { id, login };
}

export function actorOf(inst: {
  githubUserId: number | null;
  githubLogin: string | null;
  accountId: number | null;
  accountType: "User" | "Organization";
}): RepoActor {
  return {
    githubUserId: inst.githubUserId,
    githubLogin: inst.githubLogin,
    // Les ids, pas les logins : un login peut être renommé puis repris par quelqu'un d'autre.
    ownsAccount: inst.accountType === "User" && inst.accountId !== null && inst.accountId === inst.githubUserId,
  };
}

const WRITE_ROLES = new Set(["admin", "maintain", "write"]);
const BASE_ROLES = new Set(["admin", "maintain", "write", "triage", "read"]);

const REFUSED = (owner: string, repo: string) =>
  `Your GitHub account doesn't have write access to ${owner}/${repo}, so Septune won't read or change it.`;

/**
 * `token` : jeton d'installation (metadata:read suffit pour cet appel).
 * Le rôle vient de role_name (maintain y est distinct de write) ; pour un rôle
 * personnalisé, du champ `permission`, qui donne son rôle de base.
 */
export async function checkRepoWriteAccess(p: {
  token: string;
  owner: string;
  repo: string;
  actor: RepoActor;
  f?: Fetch;
}): Promise<AccessCheck> {
  const { token, owner, repo, actor, f } = p;
  if (actor.githubUserId === null || !actor.githubLogin) {
    return { ok: false, error: "Septune can't tell which GitHub account you are. Reconnect GitHub from Settings." };
  }
  if (actor.ownsAccount) return { ok: true };
  const unsure = { ok: false, error: "Septune couldn't confirm your access to this repository on GitHub. Try again in a minute." } as const;
  try {
    const { status, data } = await ghRequest<{
      permission?: unknown;
      role_name?: unknown;
      user?: { id?: unknown } | null;
    }>("GET", `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/collaborators/${encodeURIComponent(actor.githubLogin)}/permission`, {
      token,
      allow: [404],
      f,
    });
    // 404 : pas collaborateur, login inconnu (renommé) ou dépôt hors de l'installation.
    if (status === 404) return { ok: false, error: REFUSED(owner, repo) };
    if (!data || typeof data !== "object") return unsure;
    // Le login a pu être repris par un autre compte depuis le rattachement : seul l'id fait foi.
    if (!data.user || data.user.id !== actor.githubUserId) {
      return { ok: false, error: "This GitHub connection was made by a different GitHub account. Reconnect GitHub from Settings." };
    }
    const role = typeof data.role_name === "string" ? data.role_name.toLowerCase() : "";
    const base = typeof data.permission === "string" ? data.permission.toLowerCase() : "";
    if (!role && !base) return unsure;
    const writes = BASE_ROLES.has(role) ? WRITE_ROLES.has(role) : base === "write" || base === "admin";
    return writes ? { ok: true } : { ok: false, error: REFUSED(owner, repo) };
  } catch (e) {
    console.error("[github] permission check failed:", e instanceof Error ? e.message : e);
    return unsure;
  }
}

export const MAX_CHECKED_REPOS = 100;
const CONCURRENCY = 5;

/**
 * Ne garde que les dépôts où la personne peut écrire. Au plus MAX_CHECKED_REPOS
 * vérifications, CONCURRENCY à la fois : un refus ou une panne sur un dépôt le retire de la liste.
 */
export async function filterWritable<T extends { fullName: string }>(
  items: T[],
  p: { token: string; actor: RepoActor; f?: Fetch },
): Promise<{ allowed: T[]; truncated: boolean }> {
  if (p.actor.ownsAccount) return { allowed: items, truncated: false };
  const batch = items.slice(0, MAX_CHECKED_REPOS);
  const verdicts: boolean[] = new Array(batch.length).fill(false);
  let next = 0;
  const worker = async () => {
    while (next < batch.length) {
      const i = next++;
      const [owner, repo] = batch[i]!.fullName.split("/");
      if (!owner || !repo) continue;
      verdicts[i] = (await checkRepoWriteAccess({ token: p.token, owner, repo, actor: p.actor, f: p.f })).ok;
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, batch.length) }, worker));
  return { allowed: batch.filter((_, i) => verdicts[i]), truncated: items.length > batch.length };
}
