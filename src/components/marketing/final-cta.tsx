import { REPO_URL } from "@/lib/config";

/*
 * Le dernier appel des pages de contenu : le même panneau que celui de
 * l'accueil (.cta-panel sur le ciel du hero), même champ d'URL, même bouton.
 */
export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="relative z-10 pb-16 md:pb-24">
      <div className="container-rf">
        <div className="cta-panel on-blue">
          <div aria-hidden className="sky-field" />
          <div className="relative grid gap-10 px-6 py-14 md:px-14 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-end lg:gap-16">
            <h2 id="cta-title" className="cta-title">
              Make your next deploy <span className="text-on-blue-muted">SEO-safe.</span>
            </h2>
            <form action="/audit" method="get">
              <label htmlFor="cta-url" className="sr-only">
                Your site&apos;s URL
              </label>
              <div className="url-field">
                <input
                  id="cta-url"
                  name="url"
                  type="text"
                  inputMode="url"
                  autoComplete="url"
                  spellCheck={false}
                  required
                  placeholder="your-site.com"
                  className="min-w-0 flex-1 bg-transparent font-mono text-[15px] text-navy placeholder:text-navy/70 focus:outline-none"
                />
                <button type="submit" className="btn-lime h-11 shrink-0 px-6">
                  Check my site
                </button>
              </div>
              <p className="mt-4 text-[15px] text-on-blue">
                No signup, nothing to pay. The whole tool is{" "}
                <a href={REPO_URL} className="underline decoration-white/50 underline-offset-4 hover:decoration-white">
                  open source on GitHub
                </a>
                .
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
