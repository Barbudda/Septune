import type { ReactNode } from "react";
import Link from "next/link";
import { BILLING_NOTE, PRICING_TIERS, ROADMAP } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { SectionHead } from "./section-head";

/*
 * Les trois plans, chacun dans son panneau (ADR 0012). Le plan mis en avant
 * garde le même panneau, cerclé d'ultramarine, et lui seul porte le bouton
 * lime : une page, une action principale. Tout le texte vient de PRICING_TIERS.
 */
export function PricingSection({ standalone = false, children }: { standalone?: boolean; children?: ReactNode }) {
  // Sur /pricing le h1 de la page tient lieu de titre : les noms de plan
  // montent d'un niveau pour que le plan du document ne saute pas de rang.
  const PlanHeading = standalone ? "h2" : "h3";
  return (
    <section
      id="pricing"
      aria-label={standalone ? "Plans" : undefined}
      aria-labelledby={standalone ? undefined : "pricing-title"}
      className={cn("sec", standalone && "pt-12 md:pt-14")}
    >
      <div className="container-rf">
        {!standalone && (
          <SectionHead id="pricing-title" label="Pricing" title="Free on your machine." soft="Paid when Septune keeps watch.">
            Audits, the editor agent and the CI gate cost nothing. You pay for Septune checking your production sites
            every day and telling you when a deploy breaks something.
          </SectionHead>
        )}

        <div className={cn("grid gap-5 lg:grid-cols-3", !standalone && "mt-14")}>
          {PRICING_TIERS.map((tier) => {
            const external = /^https?:\/\//.test(tier.ctaHref);
            const ctaClass = cn(tier.highlight ? "btn-lime" : "btn-ghost", "mt-6 w-full justify-center");
            return (
              <div key={tier.id} className={cn("panel flex flex-col p-7 md:p-8", tier.highlight && "panel-accent")}>
                <PlanHeading className="text-[17px] font-semibold text-fg">{tier.name}</PlanHeading>
                <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">{tier.tagline}</p>

                <p className="mt-7 flex items-baseline gap-1.5">
                  <span className="text-5xl font-semibold tracking-tight text-fg tabular-nums">€{tier.priceMonthly}</span>
                  <span className="text-[15px] text-fg-muted">/mo</span>
                </p>

                {external ? (
                  <a href={tier.ctaHref} className={ctaClass}>
                    {tier.cta}
                  </a>
                ) : (
                  <Link href={tier.ctaHref} className={ctaClass}>
                    {tier.cta}
                  </Link>
                )}

                <ul className="dot-list mt-7 space-y-3 border-t border-border pt-7 text-[15px] leading-relaxed text-fg-muted">
                  {tier.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="mt-10 max-w-3xl space-y-3 text-[15px] leading-relaxed text-fg-muted">
          <p>{BILLING_NOTE}</p>
          <p>Not available yet, and not included in any plan until it ships: {ROADMAP.join(", ")}.</p>
          {children}
        </div>
      </div>
    </section>
  );
}
