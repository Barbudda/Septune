import Link from "next/link";
import { Info } from "lucide-react";

/** Septune n'ouvre pas encore de PR depuis l'app (aucune GitHub App) : on le dit sur chaque écran concerné. */
export function PrPreviewNotice() {
  return (
    <div
      role="note"
      className="mb-6 flex items-start gap-2.5 rounded-lg border border-amber/30 bg-amber/[0.06] px-4 py-3 text-sm text-fg"
    >
      <Info className="mt-0.5 size-4 shrink-0 text-amber" />
      <p>
        Preview. Septune does not open pull requests from the app yet. To fail a pull
        request today, add the{" "}
        <Link href="/docs/tests" className="underline underline-offset-2 hover:text-molten-bright">
          GitHub Action
        </Link>
        .
      </p>
    </div>
  );
}
