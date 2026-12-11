import Link from "next/link";
import { Check } from "lucide-react";
import { PreorderForm } from "@/components/marketing/preorder-form";
import { PRICING_TIERS } from "@/lib/pricing";
import type { PreorderPlan } from "@/lib/preorder/core";

const TEXT_LINK =
  "text-fg underline decoration-ultramarine/40 underline-offset-[6px] transition-colors duration-200 hover:text-ultramarine hover:decoration-ultramarine";

/** The pre-order form and the plan it is for: rendered for Pro on the server, for the chosen plan in the browser. */
export function PreorderView({ plan, source }: { plan: PreorderPlan; source: string }) {
  const tier = PRICING_TIERS.find((t) => t.id === plan)!;
  const other = PRICING_TIERS.find((t) => t.id === (plan === "pro" ? "studio" : "pro"))!;

  return (
    <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-16">
      <div>
        {/* Tête : le repère, le h1 en deux voix, un paragraphe */}
        <p className="sec-label">/ Reserve</p>
        <h1 className="sec-title">
          Reserve Septune<span className="soft"> {tier.name}</span>
        </h1>
        <p className="sec-body">
          Payments open soon. Leave your email and we&apos;ll write once, the day {tier.name} opens, with a link to
          start. Nothing is charged now, and you can still say no then.
        </p>

        <div className="panel relative mt-10 p-5 md:p-8">
          <PreorderForm plan={plan} planName={tier.name} source={source} />
          <p className="mt-4 text-[14px] leading-relaxed text-fg-muted">
            We use this address only to tell you when {tier.name} opens. Ask us to delete it anytime; see the{" "}
            <Link href="/privacy" className={TEXT_LINK}>
              privacy policy
            </Link>
            .
          </p>
        </div>

        <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-fg-muted">
          Meanwhile the free plan works today: unlimited audits from the CLI and your editor, the pull-request check,
          and one site watched every week.{" "}
          <Link href="/signup" className={TEXT_LINK}>
            Start free
          </Link>
          .
        </p>
      </div>

      <div className="panel p-7 md:p-9">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-2xl leading-tight text-fg [--title-tracking:-0.015em]">{tier.name}</h2>
          <p className="font-display text-4xl leading-none text-fg">
            €{tier.priceMonthly}
            <span className="font-sans text-[15px] text-fg-muted">/mo</span>
          </p>
        </div>
        <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">{tier.tagline}</p>
        <ul className="mt-6 space-y-3 border-t border-border pt-6 text-[15px] leading-relaxed text-fg-muted">
          {tier.features.map((f) => (
            <li key={f} className="flex gap-3">
              <Check aria-hidden className="mt-1 size-4 shrink-0 text-ultramarine" />
              {f}
            </li>
          ))}
        </ul>
        <p className="mt-6 border-t border-border pt-5 text-[14px] text-fg-muted">
          Looking for {other.name.toLowerCase() === "studio" ? "more sites" : "fewer sites"}?{" "}
          <Link href={`/preorder?plan=${other.id}&source=${encodeURIComponent(source)}`} className={TEXT_LINK}>
            Reserve {other.name} (€{other.priceMonthly}/mo)
          </Link>
        </p>
      </div>
    </div>
  );
}
