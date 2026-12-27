import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseBlock } from "@/components/marketing/prose-page";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { LEGAL } from "@/lib/legal";
import { CONTACT_EMAIL } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Privacy policy: no account, nothing stored",
  description:
    "Septune is free and has no accounts. What the website records when you visit or run the public audit, and what the CLI sends (nothing).",
  alternates: { canonical: "/privacy" },
};

const LINK =
  "text-ultramarine underline decoration-ultramarine/40 underline-offset-[5px] transition-colors hover:decoration-ultramarine";

/*
 * Depuis le passage en gratuit (2026-12-26) il n'y a plus de compte, de base
 * de données, de paiement ni d'e-mail : cette page ne décrit que la visite du
 * site, l'audit public et le serveur MCP hébergé. Rien n'est conservé par le
 * code de ces routes (vérifié : aucune écriture, aucun log applicatif).
 */
export default function PrivacyPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Privacy", path: "/privacy" },
        ])}
      />
      <ProsePage
        title="Privacy policy"
        intro="Septune is a free, open-source tool. There is no account to create and no database behind the site. This page says what is still recorded, and by whom. Last updated: December 2026."
      >
        <ProseBlock heading="The CLI, the GitHub Action and the local MCP server">
          <p>
            They run on your machine or in your CI. The pages they read go from
            your site to your machine; nothing is sent to Septune, and the CLI
            has no telemetry. The source is public, so this can be checked.
          </p>
        </ProseBlock>
        <ProseBlock heading="The public audit, the free tools and the hosted MCP server">
          <p>
            When you run the audit or a free tool on septune.dev, or use the hosted MCP
            server, our servers on Vercel fetch the public pages you point them
            at and return the report to you. The report is not stored. Your IP
            address is held in memory for an hour, only to limit how many checks
            one address can run, and is then forgotten.
          </p>
        </ProseBlock>
        <ProseBlock heading="Audience measurement">
          {/* Faits tirés de vercel.com/docs/analytics/privacy-policy, lus le 2026-12-10. */}
          <p>
            septune.dev counts visits with Vercel Web Analytics. It sets no
            cookie and stores nothing in your browser. A visitor is recognised
            by a hash of the incoming request that resets every 24 hours, so a
            visit can&apos;t be followed from one day to the next or to another
            website.
          </p>
          <p>
            What is recorded: the time, the page path, the referring site, an
            approximate location (country, region, city) derived from the
            request, and the browser, system and device type. Before anything
            leaves your browser, Septune strips the address down to its path and
            campaign tags (utm_*), so the URL you type into the audit is never
            sent. The figures are only read as totals.
          </p>
        </ProseBlock>
        <ProseBlock heading="Who processes it">
          <p>
            <strong>Vercel</strong> hosts the site, keeps the request logs any
            web host keeps, and counts visits as described above. No other
            service receives anything from septune.dev. No advertising tracker,
            no resale of data.
          </p>
        </ProseBlock>
        <ProseBlock heading="Contact">
          <p>
            The data controller is {LEGAL.name} (see the{" "}
            <Link className={LINK} href="/legal">
              legal notice
            </Link>
            ). GDPR requests go to{" "}
            <a className={LINK} href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </ProseBlock>
      </ProsePage>
    </>
  );
}
