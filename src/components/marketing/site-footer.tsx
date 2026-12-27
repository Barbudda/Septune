import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { legalNoticeReady } from "@/lib/legal";
import { CONTACT_EMAIL } from "@/lib/contact";
import { REPO_URL } from "@/lib/config";

export { CONTACT_EMAIL };

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/#report", label: "Example report" },
      { href: "/#how-it-works", label: "How it works" },
      { href: REPO_URL, label: "Source on GitHub" },
      { href: "/#security", label: "Security" },
    ],
  },
  {
    title: "Frameworks",
    links: [
      { href: "/frameworks/nextjs", label: "Next.js SEO" },
      { href: "/frameworks/nuxt", label: "Nuxt SEO" },
      { href: "/frameworks/astro", label: "Astro SEO" },
      { href: "/frameworks/sveltekit", label: "SvelteKit SEO" },
      { href: "/frameworks/vite-react", label: "Vite + React SEO" },
    ],
  },
  {
    title: "Guides",
    links: [
      { href: "/guides", label: "SEO guides" },
      { href: "/hosting", label: "SEO by host" },
      { href: "/search-console", label: "Search Console statuses" },
      { href: "/ai-crawlers", label: "AI crawlers" },
      { href: "/vs", label: "Compare tools" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/audit", label: "Free SEO audit" },
      { href: "/tools/ai-view", label: "What AI crawlers see" },
      { href: "/tools/noindex-checker", label: "Noindex checker" },
      { href: "/tools/llms-txt-generator", label: "llms.txt generator" },
      { href: "/docs", label: "Docs" },
      { href: "/docs/agent", label: "Agent in your editor" },
      { href: "/changelog", label: "Changelog" },
      { href: "/#faq", label: "FAQ" },
      { href: `mailto:${CONTACT_EMAIL}`, label: "Contact" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-border bg-bg-soft">
      <div className="container-rf relative py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-fg-muted">
              Technical SEO that survives your deploys. Septune checks your
              site in your editor, on every pull request, and in production.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-fg">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) =>
                  l.href.startsWith("mailto:") ? (
                    <li key={l.label}>
                      <a
                        href={l.href}
                        className="text-sm text-fg-muted transition-colors hover:text-fg"
                      >
                        {l.label}
                      </a>
                    </li>
                  ) : (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className="text-sm text-fg-muted transition-colors hover:text-fg"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ),
                )}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex justify-center border-t border-border pt-6 text-sm text-fg-subtle md:justify-start">
          <nav className="flex items-center gap-4" aria-label="Legal">
            <p>© 2026 Septune</p>
            <Link href="/privacy" className="transition-colors hover:text-fg">
              Privacy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-fg">
              Terms
            </Link>
            <Link href="/status" className="transition-colors hover:text-fg">
              Status
            </Link>
            {legalNoticeReady && (
              <Link href="/legal" className="transition-colors hover:text-fg">
                Legal notice
              </Link>
            )}
          </nav>
        </div>
      </div>
    </footer>
  );
}
