import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Slim mid-page conversion row — catches readers right after the
 * pull-request payoff, and gives mobile (where the nav CTA is hidden) a
 * reachable CTA before the pricing section.
 */
export function MidCta() {
  return (
    <section className="relative py-4">
      <div className="container-rf flex flex-wrap items-center gap-4">
        <Link href="/signup" className="btn-lime h-12 gap-2 px-6">
          Start free
          <ArrowRight className="size-4" />
        </Link>
        <p className="text-sm text-fg-subtle">One site watched for free. No credit card.</p>
      </div>
    </section>
  );
}

/*
 * Le dernier appel de /pricing : le même panneau que celui de l'accueil
 * (.cta-panel sur le ciel du hero), même champ d'URL, même bouton lime.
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
                3 pages, no signup. Or{" "}
                <Link href="/signup" className="underline decoration-white/50 underline-offset-4 hover:decoration-white">
                  start free
                </Link>
                : one site watched, no credit card.
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
