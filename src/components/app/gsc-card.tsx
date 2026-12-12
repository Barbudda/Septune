import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { gscConfigured } from "@/lib/gsc/api";
import { disconnectSearchConsole } from "@/lib/account-settings/actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { SubmitButton } from "./form-bits";

const NOTICES: Record<string, { tone: "signal" | "amber" | "danger"; text: string }> = {
  connected: { tone: "signal", text: "Search Console is connected. Monitoring checks now show how much traffic each finding puts at stake." },
  disconnected: { tone: "signal", text: "Search Console is disconnected and Google's access was revoked." },
  denied: { tone: "amber", text: "Google access wasn't granted, so nothing was connected. You can try again whenever you like." },
  error: { tone: "danger", text: "The Search Console connection didn't complete. Nothing was saved; please try again." },
};

const NOTICE_STYLE = {
  signal: "border-signal/30 bg-signal/10 text-signal",
  amber: "border-amber/30 bg-amber/10 text-amber",
  danger: "border-danger/30 bg-danger/10 text-danger",
};

/**
 * Search Console connection. Hidden when the server has no Google keys: a
 * customer can't act on that, and the marketing page already explains the feature.
 */
export async function GscCard({ status, userId }: { status?: string; userId: string }) {
  if (!gscConfigured() || !isSupabaseConfigured) return null;
  const admin = createAdminClient();
  let connectedAt: string | null = null;
  let unreadable = !admin;
  if (admin) {
    const { data, error } = await admin.from("gsc_connections").select("connected_at").eq("user_id", userId).maybeSingle();
    if (error) unreadable = true;
    else connectedAt = (data?.connected_at as string | undefined) ?? null;
  }
  const notice = status ? NOTICES[status] : undefined;

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Google Search Console</CardTitle>
        <CardDescription>
          Read-only access to your clicks per page, so Septune can rank findings by the traffic they touch. Disconnect at any time.
        </CardDescription>
      </CardHeader>
      <div className="space-y-4 px-5 pb-5">
        {notice && (
          <p role="status" className={`rounded-lg border px-3 py-2 text-sm ${NOTICE_STYLE[notice.tone]}`}>
            {notice.text}
          </p>
        )}
        {unreadable ? (
          <p className="text-sm text-fg-muted">The connection state can&apos;t be read right now. Please try again in a minute.</p>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-fg">
              Search Console
              <Badge tone={connectedAt ? "signal" : "neutral"}>{connectedAt ? "Connected" : "Not connected"}</Badge>
              {connectedAt && (
                <span className="text-xs font-normal text-fg-subtle">
                  since {new Date(connectedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
                </span>
              )}
            </div>
            {connectedAt ? (
              <form action={disconnectSearchConsole}>
                <SubmitButton tone="outline">Disconnect</SubmitButton>
              </form>
            ) : (
              <a
                href="/api/gsc/connect"
                className="inline-flex h-10 items-center justify-center rounded-md bg-molten px-4 text-sm font-medium text-ink transition-colors hover:bg-molten-bright focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Connect Search Console
              </a>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
