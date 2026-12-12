"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, GitMerge } from "lucide-react";
import type { PullRequestStatus } from "@/types";
import { GithubIcon } from "@/components/brand/github-icon";
import { createPullRequest } from "@/lib/data/actions";

/**
 * "Open pull request" flow. When `issueId` is provided (PR preview of an issue's
 * fix), the button runs the createPullRequest server action: a real pull request on
 * GitHub when `mode` is "live", a saved preview otherwise (nothing is sent to GitHub),
 * a refusal when the repository's level forbids writing ("blocked"). On an existing
 * PR it links out to GitHub.
 */
export function PrActionBar({
  status,
  url,
  issueId,
  mode = "preview",
}: {
  status: PullRequestStatus;
  url: string | null;
  issueId?: string;
  mode?: "live" | "preview" | "blocked";
}) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "creating" | "created">(
    issueId ? "idle" : "created",
  );
  const [error, setError] = useState<string | null>(null);
  const live = mode === "live";

  if (status === "merged") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-violet/30 bg-violet/10 px-4 py-3 text-sm text-violet">
        <GitMerge className="size-4" />
        Merged into the default branch.
      </div>
    );
  }

  const create = async () => {
    if (!issueId) return;
    setState("creating");
    setError(null);
    const res = await createPullRequest(issueId);
    if (res.ok) {
      setState("created");
      router.refresh();
    } else {
      setState("idle");
      setError(res.error ?? (live ? "Could not open the pull request." : "Could not save the preview."));
    }
  };

  return (
    <div className="space-y-3">
      <button
        disabled={state === "creating" || (state === "idle" && mode === "blocked")}
        onClick={() => {
          if (state === "idle") void create();
          else if (state === "created" && url) window.open(url, "_blank");
        }}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-molten px-4 text-sm font-medium text-ink transition-colors hover:bg-molten-bright disabled:opacity-70"
      >
        {state === "creating" && <Loader2 className="size-4 animate-spin" />}
        {state === "created" && <Check className="size-4" />}
        {state === "idle" && <GithubIcon className="size-4" />}
        {state === "idle" && (live ? "Open pull request on GitHub" : "Save pull request preview")}
        {state === "creating" && (live ? "Opening on GitHub…" : "Saving preview…")}
        {state === "created" && (url ? "View on GitHub" : "Preview saved (not on GitHub)")}
      </button>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      {state === "created" && (
        <p className="flex items-center gap-1.5 text-xs text-signal">
          <Check className="size-3.5" />
          {url
            ? "Pull request is open and ready for review."
            : "Preview saved in Septune. No branch or pull request was created on GitHub."}
        </p>
      )}
      {state === "idle" && (
        <p className="text-xs text-fg-subtle">
          {live
            ? "Creates a new branch and a pull request on GitHub. Your default branch is never written to."
            : mode === "blocked"
              ? "This repository's modification level doesn't allow writing to GitHub."
              : "Saves this preview in Septune only. Nothing is sent to GitHub."}
        </p>
      )}
    </div>
  );
}
