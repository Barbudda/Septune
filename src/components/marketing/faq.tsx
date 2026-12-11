import { CONTACT_EMAIL } from "@/lib/contact";
import { FAQS } from "@/lib/seo/content";
import { SectionHead } from "./section-head";

// Data moved to src/lib/seo/content.ts (single source for the visible FAQ,
// the FAQPage JSON-LD and the support chatbot's RAG corpus). Re-exported so
// existing imports keep working.
export { FAQS };

/*
 * Les questions, même mise en page que l'accueil (ADR 0012) : l'en-tête collé
 * à gauche, la liste ouverte dans un panneau à droite. `title` est la voix
 * d'encre du titre, `soft` sa suite en ultramarine.
 */
export function FaqSection({
  items = FAQS,
  title = "Questions,",
  soft = "answered.",
}: {
  items?: ReadonlyArray<{ q: string; a: string }>;
  title?: string;
  soft?: string;
}) {
  return (
    <section id="faq" aria-labelledby="faq-title" className="sec">
      <div className="container-rf grid gap-12 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHead id="faq-title" label="FAQ" title={title} soft={soft}>
            Something missing? Write to{" "}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="text-[15px] text-fg underline decoration-ultramarine/40 underline-offset-[6px] transition-colors duration-200 hover:text-ultramarine hover:decoration-ultramarine"
            >
              {CONTACT_EMAIL}
            </a>
            .
          </SectionHead>
        </div>
        <div className="panel divide-y divide-border px-6 md:px-8">
          {items.map((item) => (
            <details key={item.q} className="faq-item group">
              <summary className="flex cursor-pointer items-center justify-between gap-6 py-5 text-left text-[17px] font-medium text-fg transition-colors duration-200 hover:text-ultramarine">
                {item.q}
                <span aria-hidden className="faq-plus text-lg leading-none">
                  +
                </span>
              </summary>
              <p className="max-w-2xl pb-6 text-[15px] leading-relaxed text-fg-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
