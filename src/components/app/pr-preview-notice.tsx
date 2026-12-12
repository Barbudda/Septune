import Link from "next/link";
import { Info, GitPullRequest } from "lucide-react";
import type { AgentMode } from "@/types";
import type { PrCapability } from "@/lib/github/status";

const ACTION = (
  <Link href="/docs/tests" className="underline underline-offset-2 hover:text-molten-bright">
    GitHub Action
  </Link>
);

/**
 * Ce que « Create pull request » fera, dit sur chaque écran concerné : une vraie PR sur
 * GitHub quand le dépôt est relié par l'App, sinon un aperçu enregistré, avec la raison.
 * `capability` absent = l'App n'est pas branchée (texte d'origine).
 */
export function PrPreviewNotice({ capability, level }: { capability?: PrCapability; level?: AgentMode }) {
  if (capability?.kind === "live") {
    return (
      <div
        role="note"
        className="mb-6 flex items-start gap-2.5 rounded-lg border border-signal/30 bg-signal/[0.06] px-4 py-3 text-sm text-fg"
      >
        <GitPullRequest className="mt-0.5 size-4 shrink-0 text-signal" />
        <p>
          This repository is connected through the Septune GitHub App. Opening the pull request creates a new
          branch and a {level === "draft_pr" ? "draft " : ""}pull request on GitHub. Nothing is merged without you.
        </p>
      </div>
    );
  }
  let text: React.ReactNode;
  switch (capability?.kind === "preview" || capability?.kind === "blocked" ? capability.reason : "not-configured") {
    case "no-repo":
      text = (
        <>
          Preview. This site has no repository attached, so no pull request can be opened. Apply the diff by hand,
          or fail a pull request with the {ACTION}.
        </>
      );
      break;
    case "not-connected":
      text = (
        <>
          Preview. Install the Septune GitHub App on this repository&apos;s account from Settings to open the pull
          request on GitHub. Until then, only this preview is saved.
        </>
      );
      break;
    case "suspended":
      text = <>Preview. The GitHub App installation is suspended on GitHub, so nothing can be opened until it is resumed.</>;
      break;
    case "level":
      text = (
        <>
          This repository&apos;s modification level doesn&apos;t allow writing to GitHub, so Septune won&apos;t open a
          pull request. Raise the level on the repository page to enable it.
        </>
      );
      break;
    default:
      text = (
        <>
          Preview. Septune does not open pull requests from the app yet. To fail a pull request today, add the{" "}
          {ACTION}.
        </>
      );
  }
  return (
    <div
      role="note"
      className="mb-6 flex items-start gap-2.5 rounded-lg border border-amber/30 bg-amber/[0.06] px-4 py-3 text-sm text-fg"
    >
      <Info className="mt-0.5 size-4 shrink-0 text-amber" />
      <p>{text}</p>
    </div>
  );
}
