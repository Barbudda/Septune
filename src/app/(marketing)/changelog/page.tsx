import type { Metadata } from "next";
import { ProsePage } from "@/components/marketing/prose-page";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, techArticleSchema } from "@/lib/seo/schema";
import { CHANGELOG } from "@/lib/seo/content";

export const metadata: Metadata = {
  title: "Changelog: from RankForge to Septune",
  description:
    "What shipped in Septune, release by release. Audits, fixes, agents and the site itself.",
  alternates: { canonical: "/changelog" },
};

export default function ChangelogPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Changelog", path: "/changelog" },
        ])}
      />
      {/* Published with the first commit of the site; modified with the newest entry. */}
      <JsonLd
        data={techArticleSchema({
          headline: "Septune changelog",
          description: "What shipped in Septune, release by release.",
          path: "/changelog",
          datePublished: "2026-07-06",
          dateModified: CHANGELOG[0]!.date,
        })}
      />
      <ProsePage
        label="Releases"
        title="Changelog"
        intro="What shipped, newest first. Septune is built in public by a solo founder."
      >
        <ol className="space-y-4">
          {CHANGELOG.map((entry) => (
            <li key={`${entry.date}-${entry.title}`} className="panel release">
              <time dateTime={entry.date}>{entry.date}</time>
              <div>
                <h2>{entry.title}</h2>
                <ul className="dot-list article-prose">
                  {entry.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </ProsePage>
    </>
  );
}
