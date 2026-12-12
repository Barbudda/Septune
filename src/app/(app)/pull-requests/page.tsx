import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { PrPreviewNotice } from "@/components/app/pr-preview-notice";
import { PrRow } from "@/components/app/pr-row";
import { StatCard } from "@/components/app/stat-card";
import { EmptyState } from "@/components/ui/misc";
import { GitPullRequest, GitMerge, FileEdit } from "lucide-react";
import { getPullRequests, getRepositories } from "@/lib/data";
import { githubAppConfigured } from "@/lib/github/app";
import { getUserInstallations } from "@/lib/github/status";

export const metadata: Metadata = { title: "Pull requests" };

export default async function PullRequestsPage() {
  const [allPrs, repositories] = await Promise.all([
    getPullRequests(),
    getRepositories(),
  ]);
  const repoName = Object.fromEntries(repositories.map((r) => [r.id, r.name]));
  const prs = [...allPrs].sort(
    (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
  );
  const open = prs.filter((p) => p.status === "open" || p.status === "draft").length;
  const connected = githubAppConfigured() && (await getUserInstallations()).length > 0;
  const merged = prs.filter((p) => p.status === "merged").length;
  const simulated = prs.filter((p) => p.status === "simulated").length;

  return (
    <>
      <PageHeader
        title="Pull requests"
        description={
          connected
            ? "Pull requests Septune opened on GitHub, and the previews it saved for repositories that aren't connected."
            : "Fix previews Septune has generated across your workspace. None is open on GitHub."
        }
      />
      {!connected && (
        <PrPreviewNotice capability={{ kind: "preview", reason: githubAppConfigured() ? "not-connected" : "not-configured" }} />
      )}

      {prs.length === 0 ? (
        <EmptyState
          icon={<GitPullRequest className="size-7" />}
          title="No pull request previews yet"
          description="Run an audit and preview a fix to see what its pull request would contain."
        />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-3 gap-4">
            <StatCard label="Open (preview)" value={open} icon={<GitPullRequest className="size-4" />} />
            <StatCard label="Merged (preview)" value={merged} icon={<GitMerge className="size-4" />} />
            <StatCard label="Simulated" value={simulated} icon={<FileEdit className="size-4" />} />
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-surface/40">
            <div className="divide-y divide-border">
              {prs.map((pr) => (
                <PrRow key={pr.id} pr={pr} repoName={repoName[pr.repoId]} />
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
