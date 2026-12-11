import { diffSnapshots, type PageState, type SiteSnapshot } from "@/lib/audit/snapshot";
import { renderAlert } from "@/lib/monitor/alerts";
import { config } from "@/lib/config";

/*
 * Les textes des artefacts de la frise ne sont jamais écrits à la main : ils
 * sortent des fonctions qui produisent les vrais messages, appliquées à une
 * fixture. Si le gabarit d'un message change dans le moteur, l'accueil suit
 * au prochain rendu.
 *
 * - Commentaire de PR : `diffSnapshots` + `diffToMarkdown` (src/lib/audit/snapshot.ts),
 *   ce que la CLI écrit avec `septune diff --markdown` (cli/src/index.ts, emitDiff),
 *   puis la ligne de pied que `pr-comment.mjs` ajoute avant de poster.
 * - Alerte de production : `renderAlert` (src/lib/monitor/alerts.ts), sous la forme
 *   que `sendWebhook` envoie à Slack (`*sujet*` puis le texte).
 *
 * La fixture est le scénario illustratif déjà affiché sur l'accueil (your-site.com,
 * PR #128, score 91 → 84 de l'ancienne vue PR) : aucun chiffre nouveau. Le moteur
 * calcule tout le reste. Trou connu : dans l'Action, le même fichier Markdown
 * reçoit aussi le résumé d'audit (`auditToMarkdown`) ; on ne montre que la partie
 * régression, pour ne pas inventer une liste de constats.
 */

const PROD = "https://your-site.com";
// Forme des URL de prévisualisation Vercel : <projet>-git-<branche>-<équipe>.vercel.app.
const PREVIEW = "https://your-site-git-feat-pricing-v2-your-org.vercel.app";

const page = (path: string, over: Partial<PageState> = {}): PageState => ({
  status: 200,
  title: null,
  description: null,
  canonical: `${PROD}${path === "/" ? "/" : path}`,
  noindexMeta: false,
  noindexHeader: false,
  h1: null,
  ...over,
});

const snapshot = (url: string, overall: number, pages: Record<string, PageState>): SiteSnapshot => ({
  v: 1,
  url,
  origin: new URL(url).origin,
  takenAt: "",
  pagesCrawled: Object.keys(pages).length,
  overall,
  categoryScores: {},
  geoScore: null,
  issues: [],
  pages,
  robots: { status: 200, hash: null, googlebotAllowed: true, aiSearchBlocked: [] },
  sitemap: { present: true, urls: 0 },
  tls: null,
});

const PROD_PAGES = { "/": page("/"), "/pricing": page("/pricing"), "/docs": page("/docs") };

/** Le diff de la PR #128 : la prévisualisation comparée à la production. */
function prDiff() {
  const preview = snapshot(PREVIEW, 84, {
    // Une prévisualisation Vercel envoie X-Robots-Tag: noindex sur tout : le
    // moteur le range en « environnement », jamais en régression.
    "/": page("/", { noindexHeader: true }),
    "/pricing": page("/pricing", { noindexHeader: true, noindexMeta: true }),
    "/docs": page("/docs", { noindexHeader: true, canonical: `${PROD}/docs/start` }),
  });
  return diffSnapshots(snapshot(PROD, 91, PROD_PAGES), preview);
}

/**
 * Une semaine après le merge, une règle CDN ajoute `X-Robots-Tag: noindex`
 * partout (REGRESSIONS, src/lib/seo/regressions.ts, arrêt « production »).
 * Le moniteur compare deux relevés du même hôte, comme monitor/process.ts.
 */
export function productionAlert(): { subject: string; text: string } {
  const before = snapshot(PROD, 91, PROD_PAGES);
  const after = snapshot(PROD, 91, {
    "/": page("/", { noindexHeader: true }),
    "/pricing": page("/pricing", { noindexHeader: true }),
    "/docs": page("/docs", { noindexHeader: true }),
  });
  const d = diffSnapshots(before, after);
  const { subject, text } = renderAlert({
    siteName: "your-site.com",
    siteUrl: PROD,
    level: d.level,
    summary: d.summary,
    changes: d.changes,
    // Même lien que monitor/process.ts : <appUrl>/monitoring#<identifiant du site>.
    link: `${config.appUrl.replace(/\/$/, "")}/monitoring#your-site`,
  });
  return { subject, text };
}

/*
 * Les mêmes diffs, en données plutôt qu'en Markdown : l'accueil (refonte du
 * 2026-12-11) dessine le check de PR et l'alerte comme des interfaces, pas
 * comme du texte brut. Rien n'est écrit à la main : tout sort de diffSnapshots.
 */
export function prSummary() {
  const d = prDiff();
  return { from: d.from.overall, to: d.to.overall, changes: d.changes, environment: d.environment.length };
}

export function productionSummary() {
  const before = snapshot(PROD, 91, PROD_PAGES);
  const after = snapshot(PROD, 91, {
    "/": page("/", { noindexHeader: true }),
    "/pricing": page("/pricing", { noindexHeader: true }),
    "/docs": page("/docs", { noindexHeader: true }),
  });
  return diffSnapshots(before, after);
}
