import { ExternalLink } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GithubIcon } from "@/components/brand/github-icon";
import { githubAppConfigured } from "@/lib/github/app";
import { getUserInstallations, type InstallationRow } from "@/lib/github/status";

const NOTICES: Record<string, { tone: "signal" | "amber" | "danger"; text: string }> = {
  connected: { tone: "signal", text: "GitHub is connected. Repositories on that account can now receive pull requests from Septune." },
  denied: { tone: "amber", text: "GitHub didn't confirm that you have access to this installation, so nothing was connected. You can try again whenever you like." },
  error: { tone: "danger", text: "The GitHub connection didn't complete. Nothing was saved; please try again." },
  taken: { tone: "amber", text: "This GitHub installation is already linked to another Septune account, so it wasn't linked here. Ask that account to disconnect it, or uninstall and reinstall the app." },
};

const NOTICE_STYLE = {
  signal: "border-signal/30 bg-signal/10 text-signal",
  amber: "border-amber/30 bg-amber/10 text-amber",
  danger: "border-danger/30 bg-danger/10 text-danger",
};

/** Où régler l'installation chez GitHub : la page du compte, ou celle de l'organisation. */
function manageUrl(i: InstallationRow): string {
  return i.accountType === "Organization"
    ? `https://github.com/organizations/${encodeURIComponent(i.accountLogin)}/settings/installations/${i.installationId}`
    : `https://github.com/settings/installations/${i.installationId}`;
}

const BUTTON =
  "inline-flex h-10 items-center justify-center rounded-md bg-molten px-4 text-sm font-medium text-ink transition-colors hover:bg-molten-bright focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

/**
 * GitHub connection card for Settings (server component). `status` is the
 * `?github=` value the callback redirects with: connected | denied | error | taken.
 * Three states: not configured on this server, not connected, connected.
 */
export async function GithubCard({ status }: { status?: string }) {
  const configured = githubAppConfigured();
  const installs = configured ? await getUserInstallations() : [];
  const notice = status ? NOTICES[status] : undefined;

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>GitHub connection</CardTitle>
        <CardDescription>
          {configured
            ? "Install the Septune GitHub App to let Septune open pull requests on your repositories. It only ever writes to a new branch, and nothing merges without you."
            : "Septune audits and monitors your sites without GitHub. Connecting a repository, to open pull requests, is not available on this server yet."}
        </CardDescription>
      </CardHeader>
      <div className="space-y-4 px-5 pb-5">
        {notice && (
          <p role="status" className={`rounded-lg border px-3 py-2 text-sm ${NOTICE_STYLE[notice.tone]}`}>
            {notice.text}
          </p>
        )}

        {!configured ? (
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-surface">
              <GithubIcon className="size-5 text-fg" />
            </span>
            <div className="text-sm font-medium text-fg">
              GitHub App <Badge tone="neutral">Not set up</Badge>
              <div className="mt-0.5 text-xs font-normal text-fg-subtle">
                Fixes stay previews: you apply the diff, or fail pull requests with the GitHub Action.
              </div>
            </div>
          </div>
        ) : installs.length === 0 ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-surface">
                <GithubIcon className="size-5 text-fg" />
              </span>
              <div className="text-sm font-medium text-fg">
                GitHub App <Badge tone="neutral">Not connected</Badge>
                <div className="mt-0.5 text-xs font-normal text-fg-subtle">
                  You choose which repositories the app can see during the installation.
                </div>
              </div>
            </div>
            {/* Un lien simple, pas next/link : la route pose un cookie et redirige hors du site. */}
            <a href="/api/github/install" className={BUTTON}>
              Connect GitHub
            </a>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {installs.map((i) => (
                <li key={i.installationId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-surface">
                      <GithubIcon className="size-4 text-fg" />
                    </span>
                    <div className="text-sm font-medium text-fg">
                      {i.accountLogin}{" "}
                      <Badge tone={i.suspendedAt ? "amber" : "signal"}>{i.suspendedAt ? "Suspended" : "Connected"}</Badge>
                      <div className="mt-0.5 text-xs font-normal text-fg-subtle">
                        {i.accountType === "Organization" ? "Organization" : "Personal account"}
                        {i.suspendedAt ? ", suspended on GitHub: resume it there to open pull requests" : ""}
                      </div>
                    </div>
                  </div>
                  <a
                    href={manageUrl(i)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm text-fg-muted transition-colors hover:text-fg"
                  >
                    Manage on GitHub
                    <ExternalLink className="size-3.5" />
                  </a>
                </li>
              ))}
            </ul>
            <a href="/api/github/install" className="inline-block text-sm text-molten-bright underline underline-offset-2">
              Add another account or organization
            </a>
          </>
        )}
      </div>
    </Card>
  );
}
