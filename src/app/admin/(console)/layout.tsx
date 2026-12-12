import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/admin/guard";
import { closeConsole } from "@/lib/admin/auth-actions";
import { getOverview } from "@/lib/admin/data";
import { ConsoleNav, type NavItem } from "@/components/admin/nav";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Console", template: "%s · Console" }, robots: { index: false, follow: false } };

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const op = await requireAdmin();
  const overview = await getOverview(op);
  const open = overview.ok ? overview.value.openTickets : undefined;
  const items: NavItem[] = [
    { href: "/admin", label: "Vue d'ensemble", icon: "overview" },
    { href: "/admin/users", label: "Comptes", icon: "users" },
    { href: "/admin/support", label: "Support", icon: "support", count: open },
    { href: "/admin/revenue", label: "Revenus", icon: "revenue" },
    { href: "/admin/system", label: "Système", icon: "system" },
    { href: "/admin/log", label: "Journal", icon: "log" },
  ];
  const linkCls =
    "flex h-9 items-center gap-2 rounded-md px-3 text-sm text-fg-muted transition-colors hover:bg-surface hover:text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-molten";
  return (
    <div data-console className="forge-ui min-h-screen bg-bg lg:flex">
      <aside className="border-b border-border bg-bg-soft lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r lg:p-4">
        <div className="flex items-center justify-between gap-3 px-4 pt-3 lg:block lg:p-0 lg:pb-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-fg">Console Septune</p>
            <p className="truncate text-xs text-fg-subtle" title={op.email}>
              {op.email}
            </p>
          </div>
          <form action={closeConsole} className="lg:hidden">
            <button type="submit" className={linkCls}>
              Fermer
            </button>
          </form>
        </div>
        <ConsoleNav items={items} />
        <div className="mt-auto hidden space-y-1 border-t border-border pt-3 lg:block">
          <Link href="/dashboard" className={linkCls}>
            <ArrowLeft className="size-4" aria-hidden /> Retour à l&apos;app
          </Link>
          <form action={closeConsole}>
            <button type="submit" className={`${linkCls} w-full`}>
              Fermer la console
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
        <div className="mt-10 flex gap-4 border-t border-border pt-4 text-sm lg:hidden">
          <Link href="/dashboard" className={linkCls}>
            Retour à l&apos;app
          </Link>
        </div>
      </main>
    </div>
  );
}
