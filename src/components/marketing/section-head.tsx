import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/*
 * L'en-tête de toute section sous le hero (ADR 0012). Deux niveaux : le titre,
 * un paragraphe. Pas de sur-titre : le repère « / … » au-dessus de chaque
 * section se lisait comme un gabarit (retour d'Hugo du 2026-12-11), et le titre
 * dit déjà de quoi parle la section.
 */
export function SectionHead({
  id,
  title,
  soft,
  children,
  className,
}: {
  id: string;
  title: string;
  soft?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("max-w-3xl", className)}>
      <h2 id={id} className="sec-title">
        {title}
        {soft && <span className="soft"> {soft}</span>}
      </h2>
      {children && <p className="sec-body">{children}</p>}
    </div>
  );
}
