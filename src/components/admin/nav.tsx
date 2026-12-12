"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Euro, Gauge, LifeBuoy, ScrollText, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = { overview: Gauge, users: Users, support: LifeBuoy, revenue: Euro, system: Activity, log: ScrollText } as const;

export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  /** Nombre à afficher à côté (demandes ouvertes). */
  count?: number;
}

export function ConsoleNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Console" className="flex gap-1 overflow-x-auto px-3 py-2 lg:flex-col lg:overflow-visible lg:p-0">
      {items.map((it) => {
        const Icon = ICONS[it.icon];
        const active = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 shrink-0 items-center gap-2.5 rounded-md px-3 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-molten",
              active ? "bg-elevated font-medium text-fg" : "text-fg-muted hover:bg-surface hover:text-fg",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            {it.label}
            {it.count !== undefined && it.count > 0 && (
              <span className="ml-auto rounded-full bg-molten px-1.5 text-xs font-semibold tabular-nums text-ink">
                {it.count}
                <span className="sr-only"> ouverte{it.count > 1 ? "s" : ""}</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
