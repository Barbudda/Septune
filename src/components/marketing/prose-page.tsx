import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Le gabarit des pages de lecture (ADR 0012) : la tête de l'accueil et de
 * /pricing (titre en deux voix, un paragraphe ; au-dessus, le lien vers la page parente quand il y en a une), puis un corps
 * en colonne où les objets (tableaux, code, listes de liens) sont délimités
 * par des panneaux. Les styles vivent dans le bloc « Articles » de globals.css.
 */

/** Un titre d'article est une phrase : on la coupe au premier « : », sans rien changer au texte. */
function splitTitle(title: string): [string, string | null] {
  const i = title.indexOf(": ");
  return i > 0 ? [title.slice(0, i + 1), title.slice(i + 1)] : [title, null];
}

export function ProsePage({
  label,
  title,
  intro,
  meta,
  children,
}: {
  /** Le lien vers la page parente, au-dessus du titre. Jamais un simple mot : un repère qui ne mène nulle part n'apprend rien au lecteur. */
  label?: ReactNode;
  title: string;
  intro?: string;
  /** Une ligne de dates et de repères sous le paragraphe. */
  meta?: ReactNode;
  children: ReactNode;
}) {
  const [statement, soft] = splitTitle(title);
  return (
    <section className="sec pb-16 pt-36 md:pb-20 md:pt-44">
      <div className="container-rf">
        <header className="article-head">
          {label && <p className="sec-label">{label}</p>}
          <h1 className="sec-title article-title">
            {statement}
            {soft && <span className="soft">{soft}</span>}
          </h1>
          {intro && <p className="sec-body">{intro}</p>}
          {meta && <div className="article-meta">{meta}</div>}
        </header>
        <div className="article">{children}</div>
      </div>
    </section>
  );
}

/** Un bloc de l'article : le h2 (Fraunces, sans repère au-dessus) et son texte. `panel` le pose sur une surface. */
export function ProseBlock({
  heading,
  panel,
  accent,
  children,
}: {
  heading: string;
  panel?: boolean;
  accent?: boolean;
  children: ReactNode;
}) {
  return (
    <section>
      <h2>{heading}</h2>
      {panel ? (
        <div className={cn("panel article-panel article-prose", accent && "panel-accent")}>{children}</div>
      ) : (
        <div className="article-prose">{children}</div>
      )}
    </section>
  );
}

/** Un bloc de code : la surface d'un panneau, la légende en sans. `wrap` coupe les lignes longues au lieu de défiler. */
export function CodeBlock({ children, label, wrap }: { children: string; label?: string; wrap?: boolean }) {
  return (
    <figure className="code-fig">
      {label && <figcaption>{label}</figcaption>}
      <pre className="code-block" data-wrap={wrap ? "" : undefined} tabIndex={0}>
        <code>{children}</code>
      </pre>
    </figure>
  );
}

/** Un tableau dans son panneau ; `wide` (trois colonnes de texte) défile sur mobile au lieu de s'écraser. */
export function TablePanel({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="panel table-panel">
      <table className={cn("article-table", wide && "min-w-[40rem]")}>{children}</table>
    </div>
  );
}

export type LinkRow = {
  href: string;
  title: ReactNode;
  note?: ReactNode;
  /** Un lien hors du site : s'ouvre normalement, flèche en diagonale. */
  external?: boolean;
};

/** Une liste de liens : des lignes cliquables dans un seul panneau. */
export function LinkRows({ items }: { items: LinkRow[] }) {
  return (
    <ul className="panel article-rows">
      {items.map((item, i) => {
        const inner = (
          <>
            <span className="min-w-0">
              <span className="article-row-title">{item.title}</span>
              {item.note && <span className="article-row-note">{item.note}</span>}
            </span>
            {item.external ? (
              <ArrowUpRight aria-hidden className="article-row-arrow size-4" />
            ) : (
              <ArrowRight aria-hidden className="article-row-arrow size-4" />
            )}
          </>
        );
        return (
          <li key={`${item.href}-${i}`}>
            {item.external ? (
              <a href={item.href} rel="noopener" className="article-row">
                {inner}
              </a>
            ) : (
              <Link href={item.href} className="article-row">
                {inner}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Un index : chaque entrée est une carte-panneau, un titre et une phrase. */
export function CardGrid({ items }: { items: { href: string; title: ReactNode; note?: ReactNode }[] }) {
  return (
    <ul className="article-cards">
      {items.map((item) => (
        <li key={item.href} className="flex">
          <Link href={item.href} className="panel article-card w-full">
            <span className="article-card-title">{item.title}</span>
            {item.note && <span className="article-card-note">{item.note}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
