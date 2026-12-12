import { NextResponse } from "next/server";
import { githubEnv } from "@/lib/github/app";
import { MAX_WEBHOOK_BYTES, handleGithubWebhook } from "@/lib/github/webhook";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * GitHub → Septune. URL à renseigner dans l'App : https://www.septune.dev/api/github/webhook,
 * avec GITHUB_WEBHOOK_SECRET pour secret. La signature se calcule sur le corps brut :
 * on le lit tel quel, sans l'interpréter avant, et on refuse tout ce qui dépasse la borne.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lit le corps en s'arrêtant dès que la borne est franchie : un faux envoi géant ne remplit pas la mémoire. */
async function readBounded(req: Request, max: number): Promise<string | null> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > max) return null;
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function POST(req: Request) {
  const env = githubEnv();
  const db = createAdminClient();
  if (!env || !db) {
    return NextResponse.json({ error: "GitHub isn't configured: the App keys and SUPABASE_SECRET_KEY are required." }, { status: 503 });
  }
  const raw = await readBounded(req, MAX_WEBHOOK_BYTES);
  if (raw === null) return NextResponse.json({ error: "payload too large" }, { status: 413 });
  const res = await handleGithubWebhook(
    raw,
    { signature: req.headers.get("x-hub-signature-256"), event: req.headers.get("x-github-event") },
    { db, secret: env.webhookSecret },
  );
  return NextResponse.json(res.body, { status: res.status });
}
