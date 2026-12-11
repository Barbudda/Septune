import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/*
 * L'en-tête de toute section sous le hero (ADR 0012). Trois niveaux, pas un de
 * plus : le repère « / … », le titre en deux voix, un paragraphe. Écrit ici une
 * fois pour qu'aucune section ne rajoute un sur-titre ou un sous-titre de plus.
 */
export function SectionHead({
  id,
  label,
  title,
  soft,
  children,
  className,
}: {
  id: string;
  label: string;
  title: string;
  soft?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("max-w-3xl", className)}>
      <p className="sec-label">/ {label}</p>
      <h2 id={id} className="sec-title">
        {title}
        {soft && <span className="soft"> {soft}</span>}
      </h2>
      {children && <p className="sec-body">{children}</p>}
    </div>
  );
}
