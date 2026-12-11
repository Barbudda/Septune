import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProsePage, ProseBlock } from "@/components/marketing/prose-page";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { HOST, LEGAL, legalNoticeReady } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Legal notice",
  description: "Who publishes Septune, how to reach them, and who hosts the site.",
  alternates: { canonical: "/legal" },
};

export default function LegalNoticePage() {
  // A guard kept for forks of this code: without a publisher, no page.
  if (!legalNoticeReady) notFound();

  const link = "text-ultramarine underline decoration-ultramarine/40 underline-offset-[5px] transition-colors hover:decoration-ultramarine";
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Legal notice", path: "/legal" },
        ])}
      />
      <ProsePage label="Legal" title="Legal notice" intro="Mentions légales: who publishes this site and who hosts it.">
        <ProseBlock heading="Publisher" panel>
          <p>
            {LEGAL.name}, {LEGAL.status}
            <br />
            {LEGAL.address}
          </p>
          <p>
            Registered in the Registre national des entreprises (RNE) on {LEGAL.registered}.
            <br />
            SIREN {LEGAL.siren} · SIRET {LEGAL.siret} · APE code {LEGAL.ape}
            <br />
            {LEGAL.vat}
          </p>
          <p>
            Contact:{" "}
            <a className={link} href={`mailto:${LEGAL.email}`}>
              {LEGAL.email}
            </a>
            {LEGAL.phone ? ` · ${LEGAL.phone}` : ""}
          </p>
          <p>Publication director: {LEGAL.director || LEGAL.name}</p>
        </ProseBlock>
        <ProseBlock heading="Host" panel>
          <p>
            {HOST.name}, {HOST.address}.{" "}
            <a className={link} href={HOST.url}>
              vercel.com
            </a>
          </p>
        </ProseBlock>
      </ProsePage>
    </>
  );
}
