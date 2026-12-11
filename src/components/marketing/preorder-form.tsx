"use client";

import { useActionState } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { preorderAction, type PreorderState } from "@/lib/preorder/actions";

export function PreorderForm({ plan, planName, source }: { plan: "pro" | "studio"; planName: string; source: string }) {
  const [state, action, pending] = useActionState<PreorderState, FormData>(preorderAction, { status: "idle" });

  if (state.status === "done") {
    return (
      <div role="status" className="flex items-start gap-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ultramarine/10 text-ultramarine">
          <Check aria-hidden className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[17px] font-semibold text-fg">
            {state.already ? "You were already on the list" : "You're on the list"}
          </p>
          <p className="mt-1.5 text-[15px] leading-relaxed text-fg-muted">
            We&apos;ll email <span className="break-all text-fg">{state.email}</span> once, the day {planName} opens.
            Nothing is charged before you check out.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="source" value={source} />
      {/* Honeypot: hidden from people and screen readers, filled by bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label htmlFor="preorder-email" className="sr-only">
        Your email
      </label>
      <div className="url-field border border-border max-sm:h-auto max-sm:flex-col max-sm:items-stretch max-sm:gap-2 max-sm:rounded-3xl max-sm:p-2">
        <input
          id="preorder-email"
          type="email"
          name="email"
          autoComplete="email"
          required
          placeholder="you@company.com"
          className="min-w-0 flex-1 bg-transparent max-sm:h-11 max-sm:flex-none max-sm:px-3 text-[15px] text-navy placeholder:text-navy/70 focus:outline-none"
        />
        <button type="submit" disabled={pending} className="btn-lime h-11 shrink-0 px-5 disabled:opacity-60 sm:px-6 max-sm:w-full">
          {pending ? "Sending…" : `Reserve ${planName}`}
        </button>
      </div>
      {state.status === "error" && (
        <p role="alert" className="flex items-start gap-3 rounded-2xl bg-danger/10 px-4 py-3 text-[15px] leading-relaxed text-danger">
          <TriangleAlert aria-hidden className="mt-1 size-4 shrink-0" />
          <span>
            {state.error}
            {state.contact && (
              <>
                {" "}Write to{" "}
                <a href={`mailto:${state.contact}`} className="underline underline-offset-2">
                  {state.contact}
                </a>{" "}
                and we&apos;ll add you by hand.
              </>
            )}
          </span>
        </p>
      )}
    </form>
  );
}
