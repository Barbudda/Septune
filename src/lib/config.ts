/**
 * Configuration du site. Septune est gratuit et sans compte : plus de mode
 * « live », plus de clé d'API, il ne reste que l'origine du site et l'adresse
 * du dépôt public.
 */

/**
 * Resolve and normalize the absolute site origin. `new URL(...).origin`
 * validates the env var and strips trailing slashes/paths so every concat
 * site (sitemap, robots, canonicals, JSON-LD) gets a clean origin. Fails
 * loudly at build/prerender time if production would ship localhost URLs.
 */
function resolveAppUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000");
  // Tolerate a bare domain (a very common paste, e.g. "my-app.vercel.app"):
  // add a scheme rather than crashing the whole build with `Invalid URL`.
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let origin: string;
  try {
    origin = new URL(withScheme).origin;
  } catch {
    throw new Error(
      `[config] NEXT_PUBLIC_APP_URL is not a valid URL: "${raw}". Use e.g. https://your-app.vercel.app`,
    );
  }
  if (
    process.env.NODE_ENV === "production" &&
    typeof window === "undefined" &&
    new URL(origin).hostname === "localhost"
  ) {
    // Fires on Vercel too — a localhost app URL there ships wrong canonical/OG
    // URLs. (A local `next build` is fine; it just won't be crawled.)
    console.warn(
      "[config] appUrl resolved to localhost in a production build — set NEXT_PUBLIC_APP_URL to your deployed URL.",
    );
  }
  return origin;
}

export const config = {
  // Absolute site origin used for metadataBase, canonicals, sitemap, robots
  // and JSON-LD. Prefer the explicit env var; fall back to the Vercel
  // production host so absolute URLs are correct on deploy even if the var
  // is missing; finally localhost for dev. Never ship localhost to crawlers.
  appUrl: resolveAppUrl(),
} as const;

/** Le dépôt public : CLI, Action, serveur MCP et ce site, sous licence MIT. */
export const REPO_URL = "https://github.com/Barbudda/septune";

/** La recette de surveillance gratuite, dans le README du dépôt. */
export const WATCH_URL = `${REPO_URL}#watch-production-for-free`;

/**
 * La CLI ne passe pas par npm : chaque release GitHub porte l'archive septune.tgz,
 * que npm et npx installent directement depuis son URL.
 */
export const CLI_TGZ = "https://github.com/Barbudda/septune/releases/latest/download/septune.tgz";
export const CLI_INSTALL = `npm install -g ${CLI_TGZ}`;
