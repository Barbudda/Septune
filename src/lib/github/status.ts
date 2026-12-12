import type { SupabaseClient } from "@supabase/supabase-js";
import type { Repository } from "@/types";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { supabaseSecretKey } from "@/lib/supabase/env";
import { type RepoActor, actorOf } from "./access";
import { githubAppConfigured } from "./app";
import { hasGithubRepo } from "./repo-name";

/** Une installation rattachée à un compte Septune (table github_installations, écrite par le serveur seul). */
export interface InstallationRow {
  installationId: number;
  accountLogin: string;
  accountType: "User" | "Organization";
  suspendedAt: string | null;
  /** Identité GitHub vérifiée de la personne qui a rattaché l'installation (voir access.ts). */
  githubUserId: number | null;
  githubLogin: string | null;
  /** Id du compte où l'App est installée. */
  accountId: number | null;
}

/** Les installations du compte connecté. Lecture sous RLS : la table n'est lisible que par son propriétaire. */
export async function getUserInstallations(supabase?: SupabaseClient): Promise<InstallationRow[]> {
  if (!isSupabaseConfigured) return [];
  const db = supabase ?? (await createClient());
  const { data, error } = await db
    .from("github_installations")
    .select("installation_id, account_login, account_type, suspended_at, github_user_id, github_login, account_id")
    .order("created_at", { ascending: true });
  if (error || !data) return [];
  return data.map((r) => ({
    installationId: Number(r.installation_id),
    accountLogin: String(r.account_login),
    accountType: r.account_type === "Organization" ? "Organization" : "User",
    suspendedAt: (r.suspended_at as string | null) ?? null,
    githubUserId: r.github_user_id == null ? null : Number(r.github_user_id),
    githubLogin: (r.github_login as string | null) ?? null,
    accountId: r.account_id == null ? null : Number(r.account_id),
  }));
}

/** L'installation qui couvre ce propriétaire (login GitHub, casse ignorée). Comparaison en JS : jamais de ilike avec une saisie. */
export function installationFor(installs: InstallationRow[], owner: string): InstallationRow | null {
  const o = owner.toLowerCase();
  return installs.find((i) => i.accountLogin.toLowerCase() === o) ?? null;
}

export type PrCapability =
  | { kind: "live"; installationId: number; actor: RepoActor }
  | { kind: "preview"; reason: "not-configured" | "no-repo" | "not-connected" | "suspended" }
  /** Le dépôt est relié à GitHub mais son niveau (Advisor, Suggest) interdit d'y écrire : refus, pas d'aperçu. */
  | { kind: "blocked"; reason: "level" };

/**
 * Ce que « Create pull request » fera pour ce dépôt, pour que chaque écran le dise
 * honnêtement : ouvrir sur GitHub, ou enregistrer un aperçu (et pourquoi).
 */
export async function getPrCapability(repo: Repository | null): Promise<PrCapability> {
  if (!githubAppConfigured() || !supabaseSecretKey()) return { kind: "preview", reason: "not-configured" };
  if (!repo || !hasGithubRepo(repo)) return { kind: "preview", reason: "no-repo" };
  const inst = installationFor(await getUserInstallations(), repo.owner);
  if (!inst) return { kind: "preview", reason: "not-connected" };
  if (inst.suspendedAt) return { kind: "preview", reason: "suspended" };
  if (repo.agentLevel === "advisor" || repo.agentLevel === "suggest") return { kind: "blocked", reason: "level" };
  return { kind: "live", installationId: inst.installationId, actor: actorOf(inst) };
}
