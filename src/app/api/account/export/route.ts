import { NextResponse } from "next/server";
import { buildExport } from "@/lib/account-settings/core";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Everything the signed-in user owns, as one JSON file. Rows are read with
 * the user's own session, so RLS decides what belongs to them; tokens,
 * embeddings and secrets are stripped by buildExport. The Google refresh
 * token is never read, only the date of the connection.
 */
const TABLES: { name: string; columns: string; owner: "id" | "user_id" }[] = [
  { name: "profiles", columns: "id, name, email, workspace_name, plan, created_at", owner: "id" },
  { name: "agent_settings", columns: "*", owner: "user_id" },
  { name: "repositories", columns: "*", owner: "user_id" },
  { name: "audits", columns: "*", owner: "user_id" },
  { name: "issues", columns: "*", owner: "user_id" },
  { name: "pull_requests", columns: "*", owner: "user_id" },
  { name: "memories", columns: "id, kind, repo_id, title, content, metadata, created_at", owner: "user_id" },
  { name: "monitors", columns: "*", owner: "user_id" },
  { name: "monitor_checks", columns: "*", owner: "user_id" },
  { name: "gsc_page_stats", columns: "*", owner: "user_id" },
  { name: "report_shares", columns: "id, audit_id, created_at, revoked_at", owner: "user_id" },
  { name: "support_tickets", columns: "*", owner: "user_id" },
  { name: "support_messages", columns: "id, ticket_id, author, body, created_at", owner: "user_id" },
];

const ROW_CAP = 20_000;

export async function GET() {
  if (!isSupabaseConfigured) return NextResponse.json({ error: "Accounts aren't available on this server." }, { status: 404 });
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return NextResponse.json({ error: "Sign in to export your data." }, { status: 401 });

  const tables: Record<string, unknown[]> = {};
  const unavailable: string[] = [];
  for (const t of TABLES) {
    const { data: rows, error } = await supabase.from(t.name).select(t.columns).eq(t.owner, user.id).limit(ROW_CAP);
    if (error) unavailable.push(t.name);
    else tables[t.name] = rows ?? [];
  }

  // The connection row has no user policy (server-only): ask for the date alone.
  let googleConnectedAt: string | null = null;
  const admin = createAdminClient();
  if (admin) {
    const { data: g } = await admin.from("gsc_connections").select("connected_at").eq("user_id", user.id).maybeSingle();
    googleConnectedAt = (g?.connected_at as string | undefined) ?? null;
  }

  const body = buildExport({
    exportedAt: new Date().toISOString(),
    account: { id: user.id, email: user.email ?? null },
    tables,
    googleConnectedAt,
    unavailable,
  });
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="septune-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "no-store",
    },
  });
}
