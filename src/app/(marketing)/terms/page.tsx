import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseBlock } from "@/components/marketing/prose-page";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { LEGAL } from "@/lib/legal";
import { CONTACT_EMAIL } from "@/lib/contact";
import { REPO_URL } from "@/lib/config";

/*
 * Depuis le passage en gratuit (2026-12-26) : plus d'abonnement, donc plus de
 * clauses de paiement, de résiliation ni de rétractation. Le code est sous
 * licence MIT ; ces conditions ne couvrent que le site et ses outils hébergés.
 * Rien ici n'est un conseil juridique.
 */

export const metadata: Metadata = {
  title: "Terms of use",
  description: "Septune is free and open source under the MIT license. The few rules for using the website and its hosted audit.",
  alternates: { canonical: "/terms" },
};

const LINK =
  "text-ultramarine underline decoration-ultramarine/40 underline-offset-[5px] transition-colors hover:decoration-ultramarine";

export default function TermsPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Terms", path: "/terms" },
        ])}
      />
      <ProsePage
        title="Terms of use"
        intro="Short version: Septune is free, the code is yours to use under the MIT license, and nothing is guaranteed. Last updated: December 2026."
      >
        <ProseBlock heading="Free and open source">
          <p>
            The CLI, the GitHub Action, the MCP server and this website are
            published under the MIT license. You can use, copy, modify and
            redistribute them, commercially or not, as long as the license notice
            stays with the code. The source is on{" "}
            <a className={LINK} href={REPO_URL}>
              GitHub
            </a>
            .
          </p>
        </ProseBlock>
        <ProseBlock heading="The hosted audit">
          <p>
            The audit on septune.dev and the hosted MCP server are offered for
            free, with a limit on how many audits one address can run per hour.
            Only audit sites you are allowed to audit. They may be slowed down,
            changed or stopped at any time; the CLI keeps working on your own
            machine either way.
          </p>
        </ProseBlock>
        <ProseBlock heading="No guarantees on outcomes">
          <p>
            Septune measures technical SEO issues. It does not and cannot
            promise search-ranking improvements, and nothing on this site
            should be read as such a promise. Review every change before you
            ship it.
          </p>
        </ProseBlock>
        <ProseBlock heading="Liability & contact">
          <p>
            Septune is published by {LEGAL.name}. Full details are in the{" "}
            <Link className={LINK} href="/legal">
              legal notice
            </Link>
            .
          </p>
          <p>
            The software and the website are provided &quot;as is&quot;,
            without warranty of any kind, to the maximum extent permitted by
            law. Questions:{" "}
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
