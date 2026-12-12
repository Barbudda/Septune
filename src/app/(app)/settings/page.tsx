import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { SettingsForm } from "@/components/app/settings-form";
import { AccountSettings } from "@/components/app/account-settings";
import { GithubCard } from "@/components/app/github-card";
import { GscCard } from "@/components/app/gsc-card";
import { getCurrentUser, getCurrentWorkspace } from "@/lib/account";
import { getAgentSettings } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };
// Rendered per request: the GitHub and Search Console cards read the running environment.
export const dynamic = "force-dynamic";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { gsc, github } = await searchParams;
  const [agentSettings, currentWorkspace, user] = await Promise.all([
    getAgentSettings(),
    getCurrentWorkspace(),
    getCurrentUser(),
  ]);
  return (
    <>
      <PageHeader
        title="Settings"
        description="Connections, how far Septune prepares fixes, and your account."
      />

      <GithubCard status={typeof github === "string" ? github : undefined} />

      {isSupabaseConfigured && <GscCard status={typeof gsc === "string" ? gsc : undefined} userId={user.id} />}

      <SettingsForm initial={agentSettings} />

      {/* Workspace */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Workspace</CardTitle>
        </CardHeader>
        <dl className="grid gap-4 px-5 pb-5 sm:grid-cols-3">
          <div>
            <dt className="text-xs uppercase tracking-wide text-fg-subtle">Name</dt>
            <dd className="mt-1 text-sm text-fg">{currentWorkspace.name}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-fg-subtle">Plan</dt>
            <dd className="mt-1 text-sm capitalize text-fg">{currentWorkspace.plan}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-fg-subtle">Seats</dt>
            <dd className="mt-1 text-sm text-fg">{currentWorkspace.seatCount}</dd>
          </div>
        </dl>
      </Card>

      {isSupabaseConfigured && (
        <div className="mt-10">
          <h2 className="mb-4 text-lg font-semibold text-fg">Account</h2>
          <AccountSettings name={user.name} email={user.email} workspaceName={currentWorkspace.name} />
        </div>
      )}
    </>
  );
}
