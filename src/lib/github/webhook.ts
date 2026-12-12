import { createHmac, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * GitHub → Septune. Sans framework, comme le webhook Stripe : la route ne fait
 * que passer le corps brut, ce module vérifie la signature et met la base à jour.
 *
 * Chaque événement écrit un ÉTAT (« la PR est fusionnée »), pas une variation :
 * GitHub peut le livrer deux fois ou dans le désordre sans rien casser.
 */

/** Une PR ou une installation pèse quelques dizaines de ko ; au-delà, ce n'est pas GitHub. */
export const MAX_WEBHOOK_BYTES = 1_000_000;

export interface WebhookResult {
  status: number;
  body: Record<string, unknown>;
}

/** HMAC SHA-256 du corps brut, comparé à temps constant. */
export function verifySignature(rawBody: string, header: string | null, secret: string): boolean {
  if (!header || !header.startsWith("sha256=")) return false;
  const given = header.slice(7);
  if (!/^[0-9a-f]{64}$/i.test(given)) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(given, "hex"));
}

interface Payload {
  action?: string;
  installation?: { id?: number };
  repository?: { full_name?: string };
  pull_request?: { number?: number; merged?: boolean; draft?: boolean };
}

const OPEN_STATUSES = ["open", "draft"];

export async function handleGithubWebhook(
  rawBody: string,
  headers: { signature: string | null; event: string | null },
  deps: { db: SupabaseClient; secret: string },
): Promise<WebhookResult> {
  if (Buffer.byteLength(rawBody) > MAX_WEBHOOK_BYTES) return { status: 413, body: { error: "payload too large" } };
  if (!verifySignature(rawBody, headers.signature, deps.secret)) return { status: 401, body: { error: "bad signature" } };
  let payload: Payload;
  try {
    payload = JSON.parse(rawBody) as Payload;
  } catch {
    return { status: 400, body: { error: "invalid JSON" } };
  }
  const { db } = deps;
  const installationId = payload.installation?.id;
  const ignored = (reason: string): WebhookResult => ({ status: 200, body: { ok: true, ignored: reason } });

  try {
    if (headers.event === "ping") return { status: 200, body: { ok: true, pong: true } };
    if (typeof installationId !== "number") return ignored("no installation");

    if (headers.event === "installation") {
      if (payload.action === "deleted") {
        const { error } = await db.from("github_installations").delete().eq("installation_id", installationId);
        if (error) throw new Error(error.message);
        return { status: 200, body: { ok: true, action: "deleted" } };
      }
      if (payload.action === "suspend" || payload.action === "unsuspend") {
        const { error } = await db
          .from("github_installations")
          .update({ suspended_at: payload.action === "suspend" ? new Date().toISOString() : null })
          .eq("installation_id", installationId);
        if (error) throw new Error(error.message);
        return { status: 200, body: { ok: true, action: payload.action } };
      }
      return ignored(`installation.${payload.action}`);
    }

    if (headers.event === "pull_request") {
      const pr = payload.pull_request;
      const repoName = payload.repository?.full_name?.toLowerCase();
      if (!pr || typeof pr.number !== "number" || !repoName) return ignored("incomplete pull_request");

      // Quelle transition : statut de la PR, et statut à donner aux issues qu'elle couvre.
      let status: "merged" | "closed" | "open" | "draft";
      let issueFrom: string;
      let issueTo: string;
      if (payload.action === "closed") {
        status = pr.merged ? "merged" : "closed";
        issueFrom = "pr_open";
        issueTo = pr.merged ? "pr_merged" : "open";
      } else if (payload.action === "reopened" || payload.action === "ready_for_review" || payload.action === "converted_to_draft") {
        status = payload.action === "converted_to_draft" || (payload.action === "reopened" && pr.draft) ? "draft" : "open";
        issueFrom = payload.action === "reopened" ? "open" : "pr_open";
        issueTo = "pr_open";
      } else {
        return ignored(`pull_request.${payload.action}`);
      }

      // Qui possède l'installation : la table n'est inscriptible que par le serveur, donc fiable.
      // Une ligne pull_requests, elle, est inscriptible par l'utilisateur : on ne s'y fie pas
      // pour savoir à qui appartient une PR, on exige que le propriétaire soit celui de l'installation.
      const { data: inst, error: instError } = await db
        .from("github_installations")
        .select("user_id")
        .eq("installation_id", installationId)
        .maybeSingle();
      if (instError) throw new Error(instError.message);
      if (!inst) return ignored("unknown installation");

      const { data: rows, error } = await db
        .from("pull_requests")
        .update({ status })
        .eq("user_id", inst.user_id)
        .eq("github_repo", repoName)
        .eq("github_pr_number", pr.number)
        .select("id, repo_id, issue_ids");
      if (error) throw new Error(error.message);
      if (!rows || rows.length === 0) return ignored("not a Septune pull request");

      for (const row of rows as { repo_id: string; issue_ids: string[] }[]) {
        if (Array.isArray(row.issue_ids) && row.issue_ids.length) {
          const { error: issueError } = await db
            .from("issues")
            .update({ status: issueTo })
            .eq("user_id", inst.user_id)
            .in("id", row.issue_ids)
            .eq("status", issueFrom);
          if (issueError) throw new Error(issueError.message);
        }
        // Le compteur du dépôt se recalcule, il ne se décrémente pas : rejouable sans dériver.
        const { count } = await db
          .from("pull_requests")
          .select("id", { count: "exact", head: true })
          .eq("repo_id", row.repo_id)
          .in("status", OPEN_STATUSES);
        if (typeof count === "number") {
          await db.from("repositories").update({ open_pull_requests: count }).eq("id", row.repo_id);
        }
      }
      return { status: 200, body: { ok: true, status, updated: rows.length } };
    }
    return ignored(String(headers.event));
  } catch (e) {
    console.error("[github] webhook failed:", e instanceof Error ? e.message : e);
    return { status: 500, body: { error: "webhook failed" } };
  }
}
