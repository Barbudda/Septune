"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { AgentMode, AgentSettings, Framework } from "@/types";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  mockAudits,
  mockIssues,
  mockPullRequests,
  mockRepositories,
  sampleAgentSettings,
} from "@/lib/sample";
import {
  fromAgentSettings,
  fromAudit,
  fromIssue,
  fromPullRequest,
  fromRepository,
} from "./mappers";
import { getAgentSettings, getIssue, getPullRequestForIssue, getRepository } from "./index";
import { buildPrBody, buildPrFromIssue } from "./pr-builder";
import { generateDeterministicFix } from "@/lib/audit/deterministic-fix";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertUrlAllowed } from "@/lib/net/ssrf";
import { actorOf, checkRepoWriteAccess, filterWritable, MAX_CHECKED_REPOS, type RepoActor } from "@/lib/github/access";
import { friendlyGithubError, ghRequest, githubAppConfigured, installationToken } from "@/lib/github/app";
import { openGithubPullRequest, prPolicy, safeBranchName } from "@/lib/github/open-pr";
import { detectFramework, parseRepoInput } from "@/lib/github/repo-name";
import { getPrCapability, getUserInstallations, installationFor } from "@/lib/github/status";

type Result = { ok: boolean; error?: string };

/** One file's worth of changes in a prepared-fix report. */
export interface FileChange {
  path: string;
  changes: {
    issueId: string;
    title: string;
    category: string;
    impact: string;
    summary: string;
    diff: string;
    validationSteps: string[];
  }[];
}

export interface PrepareReport {
  ok: boolean;
  error?: string;
  /** Number of issues successfully prepared. */
  preparedCount: number;
  /** Grouped by the file each change touches. */
  files: FileChange[];
  /** Issues that couldn't be auto-prepared (need an AI/manual fix). */
  skipped: { issueId: string; title: string; reason: string }[];
  /** Ids that now have a persisted fix, ready to become a pull request. */
  preparedIssueIds: string[];
}

/**
 * Prepare deterministic fixes for a batch of issues — INSTANT, no LLM, no key.
 * Generates the real patch for each mechanically-fixable issue, persists it
 * onto the issue, and returns a report grouped by the files that change so the
 * user can review exactly what will happen before opening a pull request.
 */
export async function prepareFixes(issueIds: string[]): Promise<PrepareReport> {
  const empty: PrepareReport = {
    ok: false,
    preparedCount: 0,
    files: [],
    skipped: [],
    preparedIssueIds: [],
  };
  const ctx = await authed();
  if (!ctx) return { ...empty, error: "Not signed in." };
  if (!issueIds.length) return { ...empty, error: "Select at least one fix." };

  const byPath = new Map<string, FileChange["changes"]>();
  const skipped: PrepareReport["skipped"] = [];
  const preparedIssueIds: string[] = [];

  for (const issueId of issueIds) {
    const issue = await getIssue(issueId);
    if (!issue) {
      skipped.push({ issueId, title: issueId, reason: "Issue not found." });
      continue;
    }
    const repo = await getRepository(issue.repoId);
    if (!repo) {
      skipped.push({ issueId, title: issue.title, reason: "Repository not found." });
      continue;
    }
    // Reuse an existing diff (from a prior generate, or the sample dataset);
    // otherwise generate a deterministic patch on the spot.
    const existing = issue.suggestedFix.diff.trim() ? issue.suggestedFix : null;
    const fix = existing ?? generateDeterministicFix(issue, repo);
    if (!fix) {
      skipped.push({
        issueId,
        title: issue.title,
        reason: "This issue needs a reviewed or AI-generated fix — open it individually.",
      });
      continue;
    }

    // Only write when we generated something new.
    if (!existing) {
      const { error } = await ctx.supabase
        .from("issues")
        .update({ suggested_fix: fix })
        .eq("id", issueId);
      if (error) {
        skipped.push({ issueId, title: issue.title, reason: "Could not save the fix." });
        continue;
      }
    }

    preparedIssueIds.push(issueId);
    const path = fix.filesChanged[0] ?? issue.files[0]?.path ?? "(file)";
    const list = byPath.get(path) ?? [];
    list.push({
      issueId,
      title: issue.title,
      category: issue.category,
      impact: issue.impact,
      summary: fix.summary,
      diff: fix.diff,
      validationSteps: fix.validationSteps,
    });
    byPath.set(path, list);
    revalidatePath(`/issues/${issueId}`);
  }

  const files: FileChange[] = [...byPath.entries()].map(([path, changes]) => ({
    path,
    changes,
  }));

  return {
    ok: preparedIssueIds.length > 0,
    error: preparedIssueIds.length === 0 ? "None of the selected issues could be auto-fixed." : undefined,
    preparedCount: preparedIssueIds.length,
    files,
    skipped,
    preparedIssueIds,
  };
}

/** Open pull requests (on GitHub where the repository is connected, previews otherwise) for a batch of prepared issues. */
export async function openPullRequests(
  issueIds: string[],
): Promise<Result & { created: number; opened: number; failures: string[] }> {
  const ctx = await authed();
  if (!ctx) return { ok: false, error: "Not signed in.", created: 0, opened: 0, failures: [] };
  let created = 0;
  let opened = 0;
  const failures: string[] = [];
  // Séquentiel : chaque PR fait une demi-douzaine d'appels GitHub, et la limite hebdomadaire se relit entre deux.
  for (const issueId of issueIds.slice(0, 25)) {
    const res = await createPullRequest(issueId);
    if (res.ok) {
      created++;
      if (res.onGithub) opened++;
    } else if (res.error && !failures.includes(res.error)) {
      failures.push(res.error);
    }
  }
  revalidateApp();
  return {
    ok: created > 0,
    created,
    opened,
    failures: failures.slice(0, 5),
    error: created ? undefined : (failures[0] ?? "No pull requests were created."),
  };
}

/** Log the detailed error server-side; return a generic message to clients. */
function fail(context: string, error: { message: string }, friendly: string): Result {
  console.error(`[actions] ${context}:`, error.message);
  return { ok: false, error: friendly };
}

async function authed() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { supabase, userId: user.id };
}

function revalidateApp() {
  for (const p of [
    "/dashboard",
    "/repositories",
    "/pull-requests",
    "/settings",
    "/billing",
  ]) {
    revalidatePath(p);
  }
}

/** Persist the agent settings the owner edited in Settings. */
export async function saveAgentSettings(settings: AgentSettings): Promise<Result> {
  const ctx = await authed();
  if (!ctx) return { ok: false, error: "Not signed in." };
  const { error } = await ctx.supabase
    .from("agent_settings")
    .upsert(fromAgentSettings(settings, ctx.userId));
  revalidatePath("/settings");
  if (error) return fail("saveAgentSettings", error, "Could not save settings. Please try again.");
  return { ok: true };
}

/** Persist the per-repo modification level picked on the repo detail page. */
export async function setRepoAgentLevel(
  repoId: string,
  level: AgentMode,
): Promise<Result> {
  const ctx = await authed();
  if (!ctx) return { ok: false, error: "Not signed in." };
  const { error } = await ctx.supabase
    .from("repositories")
    .update({ agent_level: level })
    .eq("id", repoId);
  revalidatePath("/repositories");
  revalidatePath(`/repositories/${repoId}`);
  if (error) return fail("setRepoAgentLevel", error, "Could not save the modification level.");
  return { ok: true };
}

type Ctx = NonNullable<Awaited<ReturnType<typeof authed>>>;

/**
 * L'URL de production sert d'ancre à l'audit et finit dans un lien : http(s) seulement
 * (jamais javascript: ni data:), et l'hôte passe le garde-fou SSRF, car c'est ce que
 * le moteur ira ensuite chercher.
 */
async function cleanProductionUrl(raw: string): Promise<{ ok: true; url: string; host: string } | { ok: false; error: string }> {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("bad scheme");
  } catch {
    return { ok: false, error: "Enter a valid http(s) production URL." };
  }
  try {
    await assertUrlAllowed(parsed.toString());
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "This URL is not allowed." };
  }
  return { ok: true, url: parsed.toString(), host: parsed.hostname.toLowerCase() };
}

/** Insère la ligne du dépôt ou du site. Idempotent : un double envoi ou une reconnexion ne crée pas de doublon. */
async function insertRepository(
  ctx: Ctx,
  f: {
    owner: string;
    name: string;
    fullName: string;
    framework: Framework;
    defaultBranch: string;
    productionUrl: string;
    private: boolean;
    confidence: number;
  },
): Promise<Result & { id?: string }> {
  const { data: existing } = await ctx.supabase.from("repositories").select("id").eq("full_name", f.fullName).maybeSingle();
  if (existing) {
    return { ok: false, error: f.owner ? "This repository is already connected." : "This site is already connected." };
  }

  // Inherit the workspace's default modification level for the new repo.
  const { data: settings } = await ctx.supabase.from("agent_settings").select("mode").maybeSingle();

  const { data, error } = await ctx.supabase
    .from("repositories")
    .insert({
      user_id: ctx.userId,
      name: f.name,
      owner: f.owner,
      full_name: f.fullName,
      framework: f.framework,
      default_branch: f.defaultBranch,
      production_url: f.productionUrl,
      pages: 0,
      score: 0,
      score_delta: 0,
      open_issues: 0,
      open_pull_requests: 0,
      private: f.private,
      last_audit_at: null,
      connected_at: new Date().toISOString(),
      detection_confidence: f.confidence,
      agent_level: settings?.mode ?? "draft_pr",
    })
    .select("id")
    .single();

  revalidateApp();
  if (error) return fail("insertRepository", error, "Could not connect. Please try again.");
  return { ok: true, id: data?.id };
}

/** Connect a repository from manual input: no GitHub call, the name is taken as typed. */
export async function connectRepository(input: {
  fullName: string;
  productionUrl: string;
  framework: Framework;
}): Promise<Result & { id?: string }> {
  const ctx = await authed();
  if (!ctx) return { ok: false, error: "Not signed in." };

  const parsed = parseRepoInput(input.fullName);
  if (!parsed) {
    return { ok: false, error: 'Use the "owner/repo" format, or paste the repository\'s GitHub address.' };
  }
  const url = await cleanProductionUrl(input.productionUrl);
  if (!url.ok) return url;

  return insertRepository(ctx, {
    owner: parsed.owner,
    name: parsed.name,
    fullName: `${parsed.owner}/${parsed.name}`,
    framework: input.framework,
    defaultBranch: "main",
    productionUrl: url.url,
    private: false,
    confidence: 0,
  });
}

/**
 * Connect a site by its production URL alone, with no repository: many customers
 * pay for monitoring and have no GitHub repo. See repo-name.ts for the representation.
 */
export async function connectSite(input: { productionUrl: string; framework: Framework }): Promise<Result & { id?: string }> {
  const ctx = await authed();
  if (!ctx) return { ok: false, error: "Not signed in." };
  const url = await cleanProductionUrl(input.productionUrl);
  if (!url.ok) return url;
  return insertRepository(ctx, {
    owner: "",
    name: url.host,
    fullName: url.host,
    framework: input.framework,
    defaultBranch: "main",
    productionUrl: url.url,
    private: false,
    confidence: 0,
  });
}

export interface InstalledRepo {
  fullName: string;
  defaultBranch: string;
  private: boolean;
  alreadyConnected: boolean;
}

/**
 * Repositories the user's GitHub App installations can see AND where the user can write,
 * for the picker in the connect dialog. An organization installation is visible to every
 * member, and Septune acts with the App's token, so each repository is checked against the
 * user's verified GitHub identity (at most MAX_CHECKED_REPOS per installation).
 */
export async function listInstalledRepos(): Promise<{
  ok: boolean;
  error?: string;
  /** false when the server has no GitHub App keys. */
  configured: boolean;
  /** false when the user hasn't installed the app yet. */
  connected: boolean;
  repos: InstalledRepo[];
}> {
  const empty = { ok: false, configured: githubAppConfigured(), connected: false, repos: [] as InstalledRepo[] };
  const ctx = await authed();
  if (!ctx) return { ...empty, error: "Not signed in." };
  if (!empty.configured) return { ...empty, ok: true };
  const installs = (await getUserInstallations(ctx.supabase)).filter((i) => !i.suspendedAt);
  if (installs.length === 0) return { ...empty, ok: true };

  const { data: mine } = await ctx.supabase.from("repositories").select("full_name");
  const taken = new Set((mine ?? []).map((r) => String(r.full_name).toLowerCase()));
  const repos: InstalledRepo[] = [];
  let error: string | undefined;
  for (const inst of installs) {
    try {
      const token = await installationToken(inst.installationId, null);
      const listed: InstalledRepo[] = [];
      for (let page = 1; page <= 3; page++) {
        const { data } = await ghRequest<{ repositories?: { full_name: string; default_branch: string; private: boolean; archived?: boolean }[] }>(
          "GET",
          `/installation/repositories?per_page=100&page=${page}`,
          { token },
        );
        const batch = data?.repositories ?? [];
        for (const r of batch) {
          if (r.archived) continue;
          listed.push({ fullName: r.full_name, defaultBranch: r.default_branch, private: r.private, alreadyConnected: taken.has(r.full_name.toLowerCase()) });
        }
        if (batch.length < 100) break;
      }
      // Seulement les dépôts où la personne écrit, y compris les déjà reliés : un nom
      // saisi à la main ne doit pas confirmer qu'un dépôt privé existe.
      const { allowed, truncated } = await filterWritable(listed, { token, actor: actorOf(inst) });
      repos.push(...allowed);
      if (truncated) error = `Only the first ${MAX_CHECKED_REPOS} repositories were checked for your write access. Paste the repository name to connect another.`;
    } catch (e) {
      console.error("[actions] listInstalledRepos:", e instanceof Error ? e.message : e);
      error = friendlyGithubError(e);
    }
  }
  return { ok: !error || repos.length > 0, error, configured: true, connected: true, repos };
}

/**
 * Connect a repository chosen from the installation: the real default branch,
 * visibility and framework come from GitHub (package.json and root files), not from the form.
 */
export async function connectInstalledRepo(input: { fullName: string; productionUrl: string }): Promise<Result & { id?: string }> {
  const ctx = await authed();
  if (!ctx) return { ok: false, error: "Not signed in." };
  const parsed = parseRepoInput(input.fullName);
  if (!parsed) return { ok: false, error: "Pick a repository from the list." };
  const url = await cleanProductionUrl(input.productionUrl);
  if (!url.ok) return url;

  const inst = installationFor(await getUserInstallations(ctx.supabase), parsed.owner);
  if (!inst || inst.suspendedAt) return { ok: false, error: "This repository isn't covered by one of your GitHub App installations." };

  try {
    const token = await installationToken(inst.installationId, parsed.name);
    // Avant toute lecture : cette personne doit pouvoir écrire dans ce dépôt, pas seulement l'App.
    const access = await checkRepoWriteAccess({ token, owner: parsed.owner, repo: parsed.name, actor: actorOf(inst) });
    if (!access.ok) return { ok: false, error: access.error };
    const base = `/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.name)}`;
    const { data: info } = await ghRequest<{ name: string; full_name: string; owner: { login: string }; default_branch: string; private: boolean }>(
      "GET",
      base,
      { token },
    );
    const root = await ghRequest<{ name: string }[]>("GET", `${base}/contents/`, { token, allow: [404] });
    const pkg = await ghRequest<{ content?: string; encoding?: string }>("GET", `${base}/contents/package.json`, { token, allow: [404] });
    const packageJson =
      pkg.status === 200 && pkg.data?.encoding === "base64" && typeof pkg.data.content === "string"
        ? Buffer.from(pkg.data.content, "base64").toString("utf8")
        : null;
    const detected = detectFramework(packageJson, Array.isArray(root.data) ? root.data.map((f) => f.name) : []);
    return insertRepository(ctx, {
      owner: info.owner.login,
      name: info.name,
      fullName: info.full_name,
      framework: detected.framework,
      defaultBranch: info.default_branch,
      productionUrl: url.url,
      private: info.private,
      confidence: detected.confidence,
    });
  } catch (e) {
    console.error("[actions] connectInstalledRepo:", e instanceof Error ? e.message : e);
    return { ok: false, error: friendlyGithubError(e) };
  }
}

/** Disconnect a repository (cascade removes its audits, issues and PRs). */
export async function disconnectRepository(repoId: string): Promise<Result> {
  const ctx = await authed();
  if (!ctx) return { ok: false, error: "Not signed in." };
  const { error } = await ctx.supabase
    .from("repositories")
    .delete()
    .eq("id", repoId);
  revalidateApp();
  if (error) return fail("disconnectRepository", error, "Could not disconnect the repository.");
  return { ok: true };
}

/**
 * Create the pull request for an issue's generated fix. Idempotent per issue.
 *
 * Where the repository is covered by one of THIS user's GitHub App installations,
 * the fix is applied to the real files and a real pull request is opened on a new
 * branch. Anywhere else (App not configured, no installation, a site without a
 * repository) the existing preview is saved, and the answer says so.
 */
export async function createPullRequest(
  issueId: string,
): Promise<Result & { prId?: string; url?: string | null; onGithub?: boolean }> {
  const ctx = await authed();
  if (!ctx) return { ok: false, error: "Not signed in." };

  const issue = await getIssue(issueId);
  if (!issue) return { ok: false, error: "Issue not found." };
  if (!issue.suggestedFix.diff.trim()) {
    return { ok: false, error: "Generate a fix first — this issue has no diff yet." };
  }

  // Idempotency: one PR per issue. A saved preview is the exception: once GitHub is
  // available for the repository, it gives way to the real pull request.
  const existing = await getPullRequestForIssue(issueId);
  if (existing && existing.status !== "simulated") return { ok: true, prId: existing.id, url: existing.url, onGithub: Boolean(existing.url) };

  const repo = await getRepository(issue.repoId);
  const cap = await getPrCapability(repo);
  if (existing && cap.kind !== "live") return { ok: true, prId: existing.id, url: null, onGithub: false };
  if (cap.kind === "blocked") {
    const policy = prPolicy(repo?.agentLevel ?? "advisor", issue.risk);
    return { ok: false, error: policy.allowed ? "Septune can't write to this repository." : policy.reason };
  }
  if (cap.kind === "live" && repo) return openOnGithub(ctx, issue, repo, cap.installationId, cap.actor, existing?.id);

  const pr = buildPrFromIssue(issue, repo, `pr_${randomUUID()}`);
  const { error } = await ctx.supabase
    .from("pull_requests")
    .insert(fromPullRequest(pr, ctx.userId));
  if (error) {
    return fail("createPullRequest", error, "Could not create the pull request.");
  }
  await afterPrCreated(ctx, issue.id, repo);
  return { ok: true, prId: pr.id, url: null, onGithub: false };
}

/** Statut de l'issue, compteur du dépôt, pages à rafraîchir : commun à l'aperçu et à la vraie PR. */
async function afterPrCreated(ctx: Ctx, issueId: string, repo: Awaited<ReturnType<typeof getRepository>>, bumpCounter = true) {
  await ctx.supabase.from("issues").update({ status: "pr_open" }).eq("id", issueId);
  if (repo && bumpCounter) {
    await ctx.supabase
      .from("repositories")
      .update({ open_pull_requests: repo.openPullRequests + 1 })
      .eq("id", repo.id);
  }
  revalidateApp();
  revalidatePath(`/issues/${issueId}`);
  revalidatePath(`/issues/${issueId}/pr`);
  if (repo) revalidatePath(`/repositories/${repo.id}`);
}

/**
 * L'accès a déjà été décidé par getPrCapability, sur la table github_installations
 * (écrite par le serveur seul), jamais sur une ligne pull_requests que l'utilisateur
 * peut écrire. Ici : la politique du niveau, les limites des réglages, puis GitHub.
 * Les lignes qui portent le dépôt et le numéro réels sont écrites par la clé service-role :
 * un trigger interdit à l'utilisateur de les poser lui-même.
 */
async function openOnGithub(
  ctx: Ctx,
  issue: NonNullable<Awaited<ReturnType<typeof getIssue>>>,
  repo: NonNullable<Awaited<ReturnType<typeof getRepository>>>,
  installationId: number,
  actor: RepoActor,
  previewId?: string,
): Promise<Result & { prId?: string; url?: string | null; onGithub?: boolean }> {
  const policy = prPolicy(repo.agentLevel, issue.risk);
  if (!policy.allowed) return { ok: false, error: policy.reason };
  const settings = await getAgentSettings();
  if (!settings.allowedCategories.includes(issue.category)) {
    return { ok: false, error: `Your agent settings don't allow the "${issue.category}" category, so Septune won't open this pull request.` };
  }
  const admin = createAdminClient();
  if (!admin) return { ok: false, error: "Pull requests aren't available on this server right now." };

  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const { count, error: countError } = await admin
    .from("pull_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", ctx.userId)
    .not("github_pr_number", "is", null)
    .gte("created_at", since);
  if (countError) return fail("createPullRequest.count", countError, "Could not check your weekly limit. Please try again.");
  if ((count ?? 0) >= settings.maxPrsPerWeek) {
    return { ok: false, error: `Weekly limit reached: ${count} of ${settings.maxPrsPerWeek} pull requests opened in the last 7 days. Raise it in Settings.` };
  }

  const fix = issue.suggestedFix;
  const body = buildPrBody(issue);
  const res = await openGithubPullRequest({
    installationId,
    owner: repo.owner,
    repo: repo.name,
    actor,
    diff: fix.diff,
    branch: safeBranchName(fix.branchName, issue.id),
    title: fix.prTitle.slice(0, 200),
    body,
    draft: policy.draft,
    excludedPaths: settings.excludedPaths,
  });
  if (!res.ok) return { ok: false, error: res.error };

  const pr = {
    ...buildPrFromIssue(issue, repo, `pr_${randomUUID()}`),
    number: res.number,
    url: res.url,
    status: res.draft ? ("draft" as const) : ("open" as const),
    branchName: res.branch,
    baseBranch: res.baseBranch,
    description: body,
    files: res.files,
    additions: res.files.reduce((n, f) => n + f.additions, 0),
    deletions: res.files.reduce((n, f) => n + f.deletions, 0),
  };
  const githubRepo = res.repoFullName.toLowerCase();
  const { error } = await admin
    .from("pull_requests")
    .insert({ ...fromPullRequest(pr, ctx.userId), github_repo: githubRepo, github_pr_number: res.number });
  if (error) {
    if (error.code === "23505") {
      // Double clic, ou PR reprise après une première tentative : la ligne existe déjà.
      const { data } = await admin.from("pull_requests").select("id").eq("github_repo", githubRepo).eq("github_pr_number", res.number).maybeSingle();
      if (data) return { ok: true, prId: data.id as string, url: res.url, onGithub: true };
    }
    console.error("[actions] createPullRequest record:", error.message);
    return { ok: false, error: `The pull request is open on GitHub (${res.url}) but Septune couldn't record it. Try again to link it.` };
  }
  // L'aperçu enregistré plus tôt est remplacé par la vraie PR (même issue, même compteur).
  if (previewId) await ctx.supabase.from("pull_requests").delete().eq("id", previewId);
  await afterPrCreated(ctx, issue.id, repo, !previewId);
  return { ok: true, prId: pr.id, url: res.url, onGithub: true };
}

/** Seed the labelled sample dataset into the owner's account (idempotent). */
export async function seedSampleData(): Promise<Result> {
  const ctx = await authed();
  if (!ctx) return { ok: false, error: "Not signed in." };
  const { supabase, userId } = ctx;

  // Insert in FK order: repositories → audits → issues → pull_requests.
  const steps = [
    supabase
      .from("repositories")
      .upsert(mockRepositories.map((r) => fromRepository(r, userId))),
    supabase.from("audits").upsert(mockAudits.map((a) => fromAudit(a, userId))),
    supabase.from("issues").upsert(mockIssues.map((i) => fromIssue(i, userId))),
    supabase
      .from("pull_requests")
      .upsert(mockPullRequests.map((p) => fromPullRequest(p, userId))),
  ];

  for (const step of steps) {
    const { error } = await step;
    if (error) return { ok: false, error: error.message };
  }

  // Only create settings if the user has none — never clobber saved settings.
  await supabase
    .from("agent_settings")
    .upsert(fromAgentSettings(sampleAgentSettings, userId), {
      ignoreDuplicates: true,
    });

  revalidateApp();
  return { ok: true };
}

/** Remove the sample repos (cascade clears their audits/issues/PRs). */
export async function clearSampleData(): Promise<Result> {
  const ctx = await authed();
  if (!ctx) return { ok: false, error: "Not signed in." };
  const ids = mockRepositories.map((r) => r.id);
  const { error } = await ctx.supabase
    .from("repositories")
    .delete()
    .in("id", ids);
  revalidateApp();
  return { ok: !error, error: error?.message };
}

/** Whether the sample dataset is currently loaded (for the Dev toggle). */
export async function hasSampleData(): Promise<boolean> {
  const ctx = await authed();
  if (!ctx) return false;
  const { data } = await ctx.supabase
    .from("repositories")
    .select("id")
    .in(
      "id",
      mockRepositories.map((r) => r.id),
    )
    .limit(1);
  return (data?.length ?? 0) > 0;
}
