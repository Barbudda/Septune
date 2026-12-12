"use client";

import Link from "next/link";
import { LifeBuoy, LogOut } from "lucide-react";
import type { User } from "@/types";
import { UseInEditorButton } from "./use-in-editor";

export function AppTopbar({ user }: { user: User }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-bg/80 px-5 backdrop-blur-xl">
      {/* Mobile brand */}
      <Link href="/dashboard" className="font-semibold tracking-tight lg:hidden">
        Sep<span className="text-fg-muted">tune</span>
      </Link>

      <div className="ml-auto flex items-center gap-2">
        {/* Discoverable entry point to the MCP server — always visible. */}
        <UseInEditorButton variant="ghost" className="hidden sm:inline-flex" />

        <Link
          href="/support"
          className="grid size-9 place-items-center rounded-lg border border-border text-fg-muted transition-colors hover:text-fg lg:hidden"
          aria-label="Support"
          title="Support"
        >
          <LifeBuoy className="size-4.5" />
        </Link>

        <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface/60 py-1 pl-1 pr-3">
          <span aria-hidden className="grid size-7 place-items-center rounded-md bg-molten text-xs font-semibold text-ink">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="hidden text-left sm:block">
            <div className="text-xs font-medium leading-tight text-fg">
              {user.name}
            </div>
            <div className="text-[11px] leading-tight text-fg-subtle">
              {user.email}
            </div>
          </div>
        </div>

        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="grid size-9 place-items-center rounded-lg border border-border text-fg-muted transition-colors hover:text-fg"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="size-4.5" />
          </button>
        </form>
      </div>
    </header>
  );
}
