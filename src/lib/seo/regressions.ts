/*
 * Les régressions SEO que le moteur détecte, et le premier point de contrôle
 * qui les voit. Source unique : l'accueil (bloc « le problème ») et /pricing
 * (ComparisonSection) lisent la même liste, pour qu'une promesse ne dérive
 * jamais d'une page à l'autre. Chaque ligne correspond à une règle réelle du
 * catalogue ou du diff (snapshot.ts, monitor/check.ts) : n'en ajouter une que
 * si le code la détecte.
 */
export type Checkpoint = "editor" | "pr" | "production";

export const CHECKPOINTS: Checkpoint[] = ["editor", "pr", "production"];

export const CHECKPOINT_LABELS: Record<Checkpoint, string> = {
  editor: "In your editor",
  pr: "In the pull request",
  production: "In production",
};

/** Short form for the homepage track, where three labels sit side by side. */
export const CHECKPOINT_SHORT: Record<Checkpoint, string> = {
  editor: "editor",
  pr: "pull request",
  production: "production",
};

export const REGRESSIONS: { what: string; caught: Checkpoint; note?: string }[] = [
  { what: "A template change sets noindex on /pricing", caught: "pr", note: "the check fails before the merge" },
  { what: "A refactor drops the canonical from 40 pages", caught: "pr" },
  { what: "hreflang points at a page that now redirects", caught: "editor" },
  { what: "A CDN rule sends X-Robots-Tag: noindex on every page", caught: "production", note: "at the next check" },
  { what: "robots.txt starts answering 500, so Google pauses crawling", caught: "production" },
  { what: "A page quietly starts returning 404", caught: "production" },
  { what: "The HTTPS certificate expires in 9 days", caught: "production", note: "before it expires" },
  { what: "LCP gets worse for real users after a release", caught: "production", note: "from Chrome UX Report data" },
];
