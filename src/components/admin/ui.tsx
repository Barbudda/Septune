import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Éléments partagés de la console : serveur uniquement, aucun état. */

export function PageTitle({ title, lead, actions }: { title: string; lead?: string; actions?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">{title}</h1>
        {lead && <p className="mt-1 max-w-2xl text-sm text-fg-muted">{lead}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Section({
  title,
  lead,
  children,
  id,
  className,
}: {
  title: string;
  lead?: string;
  children: React.ReactNode;
  id?: string;
  className?: string;
}) {
  const hid = id ? `${id}-titre` : undefined;
  return (
    <section id={id} aria-labelledby={hid} className={cn("mt-10 first:mt-0", className)}>
      <h2 id={hid} className="text-sm font-semibold uppercase tracking-wide text-fg-muted">
        {title}
      </h2>
      {lead && <p className="mt-1 max-w-2xl text-sm text-fg-subtle">{lead}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** Une lecture en échec s'affiche comme une erreur, jamais comme un zéro. */
export function ReadError({ what, error }: { what: string; error: string }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-lg border border-danger/40 bg-danger/10 p-4 text-sm">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
      <div>
        <p className="font-medium text-fg">{what} : lecture impossible.</p>
        <p className="mt-0.5 text-fg-muted">{error}</p>
      </div>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-fg-muted">{children}</p>;
}

type Tone = "neutral" | "ok" | "warn" | "bad" | "accent";
const TONES: Record<Tone, string> = {
  neutral: "border-border bg-surface text-fg-muted",
  ok: "border-signal/30 bg-signal/10 text-signal",
  warn: "border-amber/30 bg-amber/10 text-amber",
  bad: "border-danger/30 bg-danger/10 text-danger",
  accent: "border-molten/30 bg-molten/10 text-molten-bright",
};

export function Pill({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium", TONES[tone])}>
      {children}
    </span>
  );
}

/** Tableau qui défile dans son cadre sans élargir la page. */
export function TableWrap({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    // Un conteneur qui défile doit être atteignable au clavier.
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="overflow-x-auto rounded-lg border border-border bg-surface/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-molten"
    >
      <table className="w-full min-w-max border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export const th = "whitespace-nowrap border-b border-border px-3 py-2 text-xs font-medium uppercase tracking-wide text-fg-subtle";
export const td = "border-b border-border-soft px-3 py-2 align-top text-fg";

export const linkCls =
  "text-fg underline decoration-border underline-offset-4 transition-colors hover:text-molten-bright hover:decoration-molten focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-molten";

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  const cls =
    "inline-flex h-9 items-center gap-1 rounded-md border border-border px-3 text-sm text-fg transition-colors hover:border-molten/60 hover:bg-surface/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-molten";
  const off = "inline-flex h-9 items-center gap-1 rounded-md border border-border-soft px-3 text-sm text-fg-subtle";
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={href(page - 1)} className={cls} rel="prev">
          <ChevronLeft className="size-4" aria-hidden /> Précédent
        </Link>
      ) : (
        <span className={off}>
          <ChevronLeft className="size-4" aria-hidden /> Précédent
        </span>
      )}
      <span className="text-sm text-fg-muted">
        Page {page} sur {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className={cls} rel="next">
          Suivant <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className={off}>
          Suivant <ChevronRight className="size-4" aria-hidden />
        </span>
      )}
    </nav>
  );
}
