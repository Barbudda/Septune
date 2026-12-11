import type { ReactNode } from "react";
import { Loader2, TriangleAlert } from "lucide-react";

/*
 * Les deux états que partagent l'audit gratuit et les outils : l'attente et
 * l'échec. Posés dans un panneau comme le résultat, pour que la page ne saute
 * pas quand la réponse arrive. Pas d'état client ici : le composant appelant
 * décide quand les montrer.
 */

const BAR = "h-3 rounded-full bg-paper-deep motion-safe:animate-pulse";

/** L'attente : le message du moteur, puis la silhouette de ce qui va arriver. */
export function ToolLoading({ children, ring = false }: { children: ReactNode; ring?: boolean }) {
  return (
    <div role="status" aria-live="polite" className="panel p-6 md:p-8">
      <div className="flex items-start gap-3">
        <Loader2 aria-hidden className="mt-0.5 size-5 shrink-0 text-ultramarine motion-safe:animate-spin" />
        <p className="text-[15px] leading-relaxed text-fg-muted">{children}</p>
      </div>
      <div aria-hidden className="mt-7 flex items-center gap-6">
        {ring && <div className="size-[5.5rem] shrink-0 rounded-full bg-paper-deep motion-safe:animate-pulse" />}
        <div className="flex-1 space-y-3.5">
          <div className={`${BAR} w-2/5`} />
          <div className={`${BAR} w-full`} />
          <div className={`${BAR} w-4/5`} />
          <div className={`${BAR} w-3/5`} />
        </div>
      </div>
    </div>
  );
}

/** L'échec : ce que le service a répondu, et le formulaire reste au-dessus pour réessayer. */
export function ToolError({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="alert" className="panel flex items-start gap-4 p-6 md:p-8">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-danger/10 text-danger">
        <TriangleAlert aria-hidden className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-[17px] font-semibold text-fg">{title}</p>
        <p className="mt-1.5 break-words text-[15px] leading-relaxed text-fg-muted">{children}</p>
      </div>
    </div>
  );
}
