import type { Metadata } from "next";
import { Suspense } from "react";
import { PreorderFromQuery } from "@/components/marketing/preorder-from-query";
import { PreorderView } from "@/components/marketing/preorder-view";

export const metadata: Metadata = {
  title: "Reserve Pro or Studio",
  description: "Reserve Septune Pro or Studio: leave your email and we'll write once, the day the plan opens. Nothing is charged now.",
  alternates: { canonical: "/preorder" },
  // A form page that only matters to someone who chose a plan.
  robots: { index: false, follow: true },
};

export default function PreorderPage() {
  return (
    <section className="sec pt-36 md:pt-44">
      <div className="container-rf">
        {/* Static HTML shows Pro; the browser switches to the plan in the link. */}
        <Suspense fallback={<PreorderView plan="pro" source="pricing" />}>
          <PreorderFromQuery />
        </Suspense>
      </div>
    </section>
  );
}
