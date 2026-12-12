import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { RepoCard } from "@/components/app/repo-card";
import { Card } from "@/components/ui/card";
import { FrameworkBadge } from "@/components/ui/misc";
import { GithubIcon } from "@/components/brand/github-icon";
import { ConnectRepoButton } from "@/components/app/connect-repo-dialog";
import { getRepositories } from "@/lib/data";

export const metadata: Metadata = { title: "Sites" };

const NO_CLIENT = "none";

export default async function RepositoriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const all = await getRepositories();
  const { client: rawClient } = await searchParams;
  const filter = typeof rawClient === "string" ? rawClient : null;

  // Clients, A to Z; "No client" only matters once at least one site has one.
  const clients = [...new Set(all.map((r) => r.clientName).filter((c): c is string => Boolean(c)))].sort((a, b) =>
    a.localeCompare(b),
  );
  const hasClients = clients.length > 0;
  const repositories = !hasClients || !filter
    ? all
    : all.filter((r) => (filter === NO_CLIENT ? !r.clientName : r.clientName === filter));
  const groups: { name: string | null; repos: typeof all }[] = hasClients
    ? [...clients, null]
        .map((name) => ({ name, repos: repositories.filter((r) => (r.clientName ?? null) === name) }))
        .filter((g) => g.repos.length > 0)
    : repositories.length
      ? [{ name: null, repos: repositories }]
      : [];

  return (
    <>
      <PageHeader
        title="Sites"
        description="Every site Septune audits for you, by client if you set one."
        actions={
          <ConnectRepoButton className="inline-flex h-10 items-center gap-2 rounded-md bg-molten px-4 text-sm font-medium text-ink transition-colors hover:bg-molten-bright">
            <Plus className="size-4" />
            Add a site
          </ConnectRepoButton>
        }
      />

      {hasClients && (
        <nav aria-label="Filter by client" className="mb-6 flex flex-wrap gap-2">
          {[
            { label: "All clients", href: "/repositories", active: !filter },
            ...clients.map((c) => ({ label: c, href: `/repositories?client=${encodeURIComponent(c)}`, active: filter === c })),
            { label: "No client", href: `/repositories?client=${NO_CLIENT}`, active: filter === NO_CLIENT },
          ].map((chip) => (
            <Link
              key={chip.label}
              href={chip.href}
              aria-current={chip.active ? "page" : undefined}
              className={`rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                chip.active ? "border-molten/40 bg-molten/10 text-fg" : "border-border text-fg-subtle hover:text-fg"
              }`}
            >
              {chip.label}
            </Link>
          ))}
        </nav>
      )}

      {hasClients && repositories.length === 0 && (
        <p className="mb-6 text-sm text-fg-muted">No site matches this client any more.</p>
      )}

      {groups.map((g) => (
        <section key={g.name ?? "none"} className="mb-8" aria-label={g.name ?? "Sites without a client"}>
          {hasClients && (
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-fg-subtle">
              {g.name ?? "No client"}{" "}
              <span className="font-normal normal-case tracking-normal">({g.repos.length})</span>
            </h2>
          )}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {g.repos.map((repo) => (
              <RepoCard key={repo.id} repo={repo} />
            ))}
          </div>
        </section>
      ))}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Connect new repo card */}
        <Card
          id="connect"
          className="flex flex-col items-center justify-center border-dashed p-8 text-center"
        >
          <span className="grid size-12 place-items-center rounded-xl border border-border bg-surface">
            <GithubIcon className="size-6 text-fg-muted" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-fg">
            Add a site
          </h3>
          <p className="mt-1.5 max-w-xs text-sm text-fg-muted">
            Its address is enough to start auditing. Link a GitHub repository if you want pull requests too.
          </p>
          <ConnectRepoButton className="mt-5 inline-flex h-10 items-center gap-2 rounded-md border border-border px-4 text-sm font-medium text-fg transition-colors hover:border-molten/50 hover:bg-surface">
            <Plus className="size-4" />
            Add a site
          </ConnectRepoButton>
          <p className="mt-3 text-[11px] text-fg-subtle">
            Nothing is written to your code without you.
          </p>
        </Card>
      </div>

      {/* Table view */}
      {repositories.length > 0 && (
      <div className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-fg">All sites</h2>
        </div>
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface/70 text-left text-xs uppercase tracking-wide text-fg-subtle">
              <tr>
                <th className="p-4 font-medium">Site</th>
                {hasClients && <th className="hidden p-4 font-medium md:table-cell">Client</th>}
                <th className="p-4 font-medium">Framework</th>
                <th className="hidden p-4 font-medium md:table-cell">Pages</th>
                <th className="p-4 font-medium">Score</th>
                <th className="hidden p-4 font-medium sm:table-cell">Issues</th>
                <th className="hidden p-4 font-medium sm:table-cell">PRs</th>
              </tr>
            </thead>
            <tbody>
              {repositories.map((repo) => (
                <tr
                  key={repo.id}
                  className="border-t border-border transition-colors hover:bg-surface/50"
                >
                  <td className="p-4">
                    <Link
                      href={`/repositories/${repo.id}`}
                      className="font-medium text-fg hover:text-molten-bright"
                    >
                      {repo.fullName}
                    </Link>
                  </td>
                  {hasClients && <td className="hidden p-4 text-fg-muted md:table-cell">{repo.clientName ?? ""}</td>}
                  <td className="p-4 text-fg-muted">
                    <FrameworkBadge framework={repo.framework} />
                  </td>
                  <td className="hidden p-4 tabular-nums text-fg-muted md:table-cell">
                    {repo.pages}
                  </td>
                  <td className="p-4">
                    {repo.lastAuditAt ? (
                      <span className="font-semibold tabular-nums text-fg">{repo.score}</span>
                    ) : (
                      <span className="text-fg-subtle">Not audited</span>
                    )}
                    {repo.scoreDelta !== 0 && (
                      <span className={`ml-1 text-xs ${repo.scoreDelta > 0 ? "text-signal" : "text-danger"}`}>
                        {repo.scoreDelta > 0 ? "+" : ""}
                        {repo.scoreDelta}
                      </span>
                    )}
                  </td>
                  <td className="hidden p-4 tabular-nums text-fg-muted sm:table-cell">
                    {repo.openIssues}
                  </td>
                  <td className="hidden p-4 tabular-nums text-fg-muted sm:table-cell">
                    {repo.openPullRequests}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </>
  );
}
