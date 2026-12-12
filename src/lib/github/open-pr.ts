import { createHash, randomBytes } from "node:crypto";
import type { AgentMode, Risk } from "@/types";
import {
  type Fetch,
  GithubError,
  friendlyGithubError,
  ghRequest,
  installationToken,
} from "./app";
import { type RepoActor, checkRepoWriteAccess } from "./access";
import { applyEdit, candidatePaths, isExcludedPath, newFileContent, parseUnifiedDiff, withPath, type FilePatch } from "./patch";

/**
 * Ouvre une vraie pull request depuis le diff d'un correctif.
 *
 * Ordre voulu, pour ne rien laisser derrière soi :
 *   0. le droit : la personne doit avoir write, maintain ou admin sur CE dépôt (access.ts),
 *      avant toute lecture de contenu et toute écriture ;
 *   1. tout se calcule en mémoire (diff, chemins, contenu réel des fichiers) :
 *      un fichier qui ne colle pas arrête TOUT avant la moindre écriture ;
 *   2. branche neuve, créée à partir de la tête de la branche par défaut ;
 *   3. un commit par fichier (API contents, jamais de force push, jamais la branche par défaut) ;
 *   4. la PR. Si l'une des étapes 3-4 échoue, la branche qu'on vient de créer est supprimée.
 */

/** Branche proposée par le correctif, ramenée à ce que git accepte et rangée sous « septune/ ». */
export function safeBranchName(proposed: string, issueId: string): string {
  const slug =
    proposed
      .toLowerCase()
      .replace(/^refs\/heads\//, "")
      .replace(/^septune\//, "")
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/\.{2,}/g, ".")
      .replace(/^[-.]+|[-.]+$/g, "")
      .replace(/\.lock$/, "")
      .slice(0, 60) || "seo-fix";
  // Un suffixe stable par issue : relancer retombe sur la même branche, donc sur la même PR.
  const tag = createHash("sha256").update(issueId).digest("hex").slice(0, 6);
  return `septune/${slug}-${tag}`;
}

/** Ce que le niveau d'autonomie du dépôt autorise : refuser, ouvrir en brouillon, ou ouvrir prête. */
export function prPolicy(level: AgentMode, risk: Risk): { allowed: false; reason: string } | { allowed: true; draft: boolean } {
  if (level === "advisor" || level === "suggest") {
    return {
      allowed: false,
      reason:
        level === "advisor"
          ? "This repository is set to Advisor: Septune only gives advice and writes nothing to GitHub. Raise its modification level to open pull requests."
          : "This repository is set to Suggest: Septune generates diffs to copy but writes nothing to GitHub. Raise its modification level to open pull requests.",
    };
  }
  if (level === "draft_pr") return { allowed: true, draft: true };
  // Prête à relire seulement quand le risque est faible ; un correctif plus risqué reste un brouillon.
  if (level === "auto_low_risk") return { allowed: true, draft: risk !== "low" };
  return { allowed: true, draft: false };
}

export interface OpenPrInput {
  installationId: number;
  owner: string;
  repo: string;
  /** Identité GitHub vérifiée de la personne qui a rattaché l'installation. */
  actor: RepoActor;
  diff: string;
  branch: string;
  title: string;
  body: string;
  draft: boolean;
  excludedPaths: string[];
}

export interface PrFileResult {
  path: string;
  additions: number;
  deletions: number;
  diff: string;
}

export type OpenPrResult =
  | {
      ok: true;
      number: number;
      url: string;
      branch: string;
      baseBranch: string;
      draft: boolean;
      /** « owner/repo » tel que GitHub l'écrit (casse et renommage compris). */
      repoFullName: string;
      /** La PR existait déjà pour cette branche : rien n'a été écrit. */
      reused: boolean;
      files: PrFileResult[];
    }
  | { ok: false; error: string };

interface RepoInfo {
  full_name: string;
  default_branch: string;
  archived?: boolean;
  disabled?: boolean;
}
interface ContentFile {
  type: string;
  sha: string;
  size: number;
  encoding?: string;
  content?: string;
}
interface PrInfo {
  number: number;
  html_url: string;
  draft?: boolean;
}

const enc = (p: string) => p.split("/").map(encodeURIComponent).join("/");
const MAX_FILE_BYTES = 1_000_000;

interface Planned {
  patch: FilePatch;
  content: string;
  /** sha du blob remplacé ; absent pour un fichier créé. */
  sha?: string;
}

export async function openGithubPullRequest(input: OpenPrInput, f: Fetch = fetch): Promise<OpenPrResult> {
  const { owner, repo } = input;
  const parsed = parseUnifiedDiff(input.diff, input.excludedPaths);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  // Toute branche de Septune vit sous « septune/ » : jamais la branche par défaut, jamais une branche de l'équipe.
  if (!/^septune\/[a-z0-9][a-z0-9._-]{0,80}$/.test(input.branch) || input.branch.includes("..")) {
    return { ok: false, error: "The branch name isn't valid." };
  }

  let createdBranch: string | null = null;
  let token = "";
  const base = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const api = <T,>(method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: unknown, allow?: number[]) =>
    ghRequest<T>(method, `${base}${path}`, { token, body, allow, f });

  try {
    token = await installationToken(input.installationId, repo, f);
    const access = await checkRepoWriteAccess({ token, owner, repo, actor: input.actor, f });
    if (!access.ok) return { ok: false, error: access.error };

    const info = (await api<RepoInfo>("GET", "")).data;
    if (info.archived || info.disabled) return { ok: false, error: "This repository is archived or disabled on GitHub, so it can't take a pull request." };
    const baseBranch = info.default_branch;
    const head = (await api<{ object: { sha: string } }>("GET", `/git/ref/heads/${enc(baseBranch)}`)).data.object.sha;

    // 1. Le contenu réel de chaque fichier, à la tête qu'on va brancher.
    const planned: Planned[] = [];
    for (const patch of parsed.files) {
      const read = (path: string) => api<ContentFile | ContentFile[]>("GET", `/contents/${enc(path)}?ref=${head}`, undefined, [404]);
      if (patch.isNew) {
        if ((await read(patch.path)).status !== 404) return { ok: false, error: `${patch.path} already exists in the repository. Septune won't overwrite it: apply this change by hand.` };
        const made = newFileContent(patch);
        if (!made.ok) return { ok: false, error: made.error };
        planned.push({ patch, content: made.content });
        continue;
      }

      // Une édition : le fichier du modèle, ou son équivalent usuel (src/app, .jsx, layout Astro…).
      // On ne retient un autre emplacement que si UN SEUL fichier existe et accepte le correctif.
      const found: { path: string; file: ContentFile | ContentFile[] }[] = [];
      for (const path of candidatePaths(patch.path)) {
        if (path !== patch.path && isExcludedPath(path, input.excludedPaths)) continue;
        const res = await read(path);
        if (res.status !== 404) found.push({ path, file: res.data });
      }
      if (found.length === 0) return { ok: false, error: `${patch.path} doesn't exist in the repository, so this edit doesn't match the template. Apply it by hand.` };
      const fits: Planned[] = [];
      let refusal = "";
      for (const { path, file } of found) {
        if (Array.isArray(file) || file.type !== "file") {
          refusal ||= `${path} isn't a regular file. Apply this change by hand.`;
        } else if (file.size > MAX_FILE_BYTES || file.encoding !== "base64" || typeof file.content !== "string") {
          refusal ||= `${path} is too large to patch automatically. Apply this change by hand.`;
        } else {
          const current = Buffer.from(file.content, "base64").toString("utf8");
          const real = withPath(patch, path);
          const applied = applyEdit(real, current);
          if (!applied.ok) refusal ||= applied.error;
          else if (applied.content !== current) fits.push({ patch: real, content: applied.content, sha: file.sha }); // sinon : déjà en place
        }
      }
      if (fits.length > 1) {
        return { ok: false, error: `${fits.map((p) => p.patch.path).join(" and ")} could both take this change. Apply it by hand to the right one.` };
      }
      if (fits.length === 1) planned.push(fits[0]!);
      else if (refusal) return { ok: false, error: refusal };
    }
    if (planned.length === 0) return { ok: false, error: "Nothing to change: the repository already contains this fix." };
    const files: PrFileResult[] = planned.map(({ patch }) => ({
      path: patch.path,
      additions: patch.additions,
      deletions: patch.deletions,
      diff: patch.diff,
    }));

    // 2. La branche. Elle existe déjà : une PR ouverte dessus est reprise, sinon on en prend une neuve.
    let branch = "";
    for (let attempt = 0; attempt < 3 && !branch; attempt++) {
      const name = attempt === 0 ? input.branch : `${input.branch}-${randomBytes(2).toString("hex")}`;
      if (name === baseBranch) throw new Error("refusing to write to the default branch");
      const made = await api<{ message?: string }>("POST", "/git/refs", { ref: `refs/heads/${name}`, sha: head }, [422]);
      if (made.status !== 422) {
        branch = name;
        createdBranch = name;
      } else if (!/already exists/i.test(String(made.data?.message ?? ""))) {
        throw new GithubError(422, `GitHub POST git/refs answered 422: ${made.data?.message ?? ""}`);
      } else if (attempt === 0) {
        const open = await findOpenPr(api, owner, name);
        if (open) return reused(open, name, baseBranch, input.draft, files, info.full_name);
      }
    }
    if (!branch) return { ok: false, error: "Couldn't find a free branch name on GitHub. Try again in a minute." };

    // 3. Un commit par fichier, sur notre branche.
    for (const p of planned) {
      const message = planned.length > 1 ? `${input.title} (${p.patch.path})` : input.title;
      await api("PUT", `/contents/${enc(p.patch.path)}`, {
        message: message.slice(0, 250),
        content: Buffer.from(p.content, "utf8").toString("base64"),
        branch,
        ...(p.sha ? { sha: p.sha } : {}),
      });
    }

    // 4. La PR.
    const opened = await api<PrInfo & { message?: string; errors?: { message?: string }[] }>(
      "POST",
      "/pulls",
      { title: input.title, head: branch, base: baseBranch, body: input.body, draft: input.draft },
      [422],
    );
    if (opened.status === 422) {
      const detail = `${opened.data?.message ?? ""} ${(opened.data?.errors ?? []).map((e) => e.message).join(" ")}`;
      const already = await findOpenPr(api, owner, branch);
      if (already && /already exists/i.test(detail)) {
        // La branche est celle d'une PR existante : on la garde.
        createdBranch = null;
        return reused(already, branch, baseBranch, input.draft, files, info.full_name);
      }
      throw new GithubError(422, `pull request refused: ${detail.trim()}`);
    }
    createdBranch = null; // tout est en place : plus rien à défaire
    return {
      ok: true,
      number: opened.data.number,
      url: opened.data.html_url,
      branch,
      baseBranch,
      draft: Boolean(opened.data.draft ?? input.draft),
      repoFullName: info.full_name,
      reused: false,
      files,
    };
  } catch (e) {
    console.error("[github] open pull request failed:", e instanceof Error ? e.message : e);
    if (createdBranch && token) {
      try {
        await api("DELETE", `/git/refs/heads/${enc(createdBranch)}`, undefined, [404, 422]);
      } catch (cleanup) {
        console.error("[github] branch cleanup failed:", cleanup instanceof Error ? cleanup.message : cleanup);
      }
    }
    if (e instanceof GithubError && e.status === 422 && e.message.startsWith("pull request refused")) {
      if (/draft/i.test(e.message)) {
        return { ok: false, error: "GitHub doesn't allow draft pull requests on this repository (a plan limit on private repositories). Nothing was changed." };
      }
      return { ok: false, error: `GitHub refused the pull request (${e.message.slice(22).trim() || "no detail"}). Nothing was changed.` };
    }
    return { ok: false, error: friendlyGithubError(e) };
  }
}

function reused(pr: PrInfo, branch: string, baseBranch: string, draft: boolean, files: PrFileResult[], repoFullName: string): OpenPrResult {
  return { ok: true, number: pr.number, url: pr.html_url, branch, baseBranch, draft: Boolean(pr.draft ?? draft), repoFullName, reused: true, files };
}

async function findOpenPr(
  api: <T>(m: "GET", p: string) => Promise<{ data: T }>,
  owner: string,
  branch: string,
): Promise<PrInfo | null> {
  const { data } = await api<PrInfo[]>("GET", `/pulls?state=open&per_page=1&head=${encodeURIComponent(`${owner}:${branch}`)}`);
  return Array.isArray(data) && data[0] ? data[0] : null;
}
