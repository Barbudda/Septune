import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScoreRing } from "@/components/ui/score-ring";
import { CategoryScores } from "@/components/app/category-scores";
import { SeverityBadge } from "@/components/ui/badge";
import { CATEGORY_META, SEVERITY_META } from "@/lib/seo/constants";
import { getSharedReport } from "@/lib/share/data";
import { formatDate } from "@/lib/utils";
import type { SeoCategory, Severity } from "@/types";

// Un lien révoqué doit répondre 404 tout de suite : jamais de cache.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const report = await getSharedReport(token);
  return {
    title: report ? `SEO report for ${report.siteName}` : "SEO report",
    robots: { index: false, follow: false },
    // Le jeton est dans l'URL : aucun lien sortant ne doit le recevoir en Referer.
    referrer: "no-referrer",
  };
}

const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low"];

/** Lien cliquable seulement pour http(s) : le champ est du texte libre. */
function safeHref(url: string): string | null {
  return /^https?:\/\//i.test(url) ? url : null;
}

export default async function SharedReportPage({ params }: Props) {
  const { token } = await params;
  const report = await getSharedReport(token);
  if (!report) notFound();

  const siteHref = safeHref(report.siteUrl);
  const groups = SEVERITY_ORDER.map((severity) => ({
    severity,
    items: report.issues.filter((i) => i.severity === severity),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="forge-ui min-h-screen">
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:py-14">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-fg-subtle">SEO report</p>
          <h1 className="mt-2 break-words text-3xl font-semibold text-fg">{report.siteName}</h1>
          <p className="mt-2 text-sm text-fg-muted">
            {siteHref ? (
              <a
                href={siteHref}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all underline decoration-border underline-offset-4 transition-colors hover:text-fg hover:decoration-molten"
              >
                {report.siteUrl.replace(/^https?:\/\//i, "")}
              </a>
            ) : (
              <span className="break-all">{report.siteUrl}</span>
            )}
            <span className="text-fg-subtle"> · Audited {formatDate(report.auditedAt)}</span>
          </p>
        </div>
        <ScoreRing score={report.score} size={128} className="shrink-0" />
      </header>

      <Card className="mt-10">
        <CardHeader>
          <CardTitle>Score by category</CardTitle>
          <CardDescription>How each area of the site contributes to the {report.score} overall score.</CardDescription>
        </CardHeader>
        <div className="px-5 pb-5">
          <CategoryScores categories={report.categories} />
        </div>
      </Card>

      <section className="mt-10" aria-labelledby="issues-title">
        <h2 id="issues-title" className="text-lg font-semibold text-fg">
          Issues found
        </h2>

        {groups.length === 0 ? (
          <Card className="mt-4 flex items-center gap-3 p-6">
            <CheckCircle2 className="size-5 shrink-0 text-signal" aria-hidden />
            <p className="text-sm text-fg-muted">No issues found in this audit.</p>
          </Card>
        ) : (
          <div className="mt-4 space-y-8">
            {groups.map((g) => (
              <div key={g.severity}>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-fg-muted">
                  <SeverityBadge impact={g.severity} />
                  <span>
                    {g.items.length} {SEVERITY_META[g.severity].label.toLowerCase()} issue
                    {g.items.length === 1 ? "" : "s"}
                  </span>
                </h3>
                <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface/60">
                  {g.items.map((i, n) => (
                    <li key={`${i.title}-${n}`} className="px-5 py-4">
                      <h4 className="text-sm font-medium text-fg">{i.title}</h4>
                      {i.description && <p className="mt-1.5 text-sm text-fg-muted">{i.description}</p>}
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-fg-subtle">
                        <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 font-medium text-fg-muted">
                          {CATEGORY_META[i.category as SeoCategory]?.label ?? i.category}
                        </span>
                        {i.page && <span className="break-all font-mono">{i.page}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <footer className="mt-14 flex items-center justify-between gap-4 border-t border-border pt-6 text-sm text-fg-subtle">
        <span>Report generated by Septune</span>
        <Link href="/" aria-label="Septune home" className="rounded-md transition-opacity hover:opacity-80">
          <Logo />
        </Link>
      </footer>
    </main>
    </div>
  );
}
