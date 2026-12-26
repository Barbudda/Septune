/**
 * Corpus de la documentation que l'outil MCP interroge.
 *
 * The corpus is assembled from the SAME single sources of truth as the site
 * itself (rules catalog, FAQs, framework
 * pages, changelog, security/legal copy), so the answers never drift from
 * the product. Chunks are embedded once per server process with the brain's
 * local vectorizer (no API, no model download) and retrieved by cosine
 * similarity. Server-only: never import from client components.
 */
import { embed, cosine } from "@/lib/brain/embed";
import { RULE_PAGES } from "@/lib/audit/rule-docs";
import { FIXABLE_RULE_IDS } from "@/lib/audit/deterministic-fix";
import {
  CHANGELOG,
  FAQS,
  FRAMEWORK_PAGES,
} from "@/lib/seo/content";
import { GUIDES } from "@/lib/seo/guides";

export interface CorpusChunk {
  id: string;
  /** Short human title (shown as the source label in the widget). */
  title: string;
  /** The text the bot grounds on / answers with. */
  text: string;
  /** Where to read more (internal path). */
  url: string;
}

export interface RetrievedChunk extends CorpusChunk {
  score: number;
}

const CONTACT = "hugopoene74@gmail.com";

function buildChunks(): CorpusChunk[] {
  const chunks: CorpusChunk[] = [];

  // ── Product basics ─────────────────────────────────────────────
  chunks.push(
    {
      id: "about",
      title: "What Septune does",
      text: "Septune checks a site's technical SEO at the three moments it breaks: in your editor before you push (the open-source CLI or the Claude Code plugin), on every pull request (a GitHub Action that compares the preview with production, comments the result and fails the check when pages would leave search), and in production (a scheduled GitHub Action in your own repository running septune watch). It is free and open source under the MIT license, with no account. Measurements are deterministic and every finding cites its evidence. Septune never writes to your repository and never promises Google rankings.",
      url: "/",
    },
    {
      id: "how-it-works",
      title: "How it works (three checkpoints)",
      text: "1) Before you push: run npx septune audit http://localhost:3000, or install the Claude Code plugin (/plugin marketplace add Barbudda/septune, then /plugin install septune@septune) so your assistant audits and fixes. 2) In the pull request: add the GitHub Action Barbudda/septune with your preview URL and baseline-url set to production; it comments the changes on the pull request and fails it on critical regressions. 3) In production: schedule a GitHub Action that runs npx septune watch <url> --baseline .septune/baseline.json; a critical regression fails the workflow and GitHub notifies you. 4) Fix from the evidence: every finding lists the affected URLs and likely files, and mechanical ones have a ready patch (septune fix <ruleId>).",
      url: "/#how-it-works",
    },
    {
      id: "security",
      title: "Security model",
      text: "Septune only reads rendered pages, like any crawler, and honours robots.txt. It never writes to your repository: fixes reach your code through your own pull requests. The CLI and the editor agent run on your machine and send nothing to Septune; the GitHub Action uses the job's token only to comment on the pull request; the scheduled production watch runs in your own repository; the public audit and the hosted MCP server fetch public pages only. It never reads your source code or environment secrets.",
      url: "/#security",
    },
    {
      id: "contact",
      title: "Contact",
      text: `For a question the documentation doesn't answer, or a GDPR request, email ${CONTACT}. Septune has no accounts, so there is nothing to delete.`,
      url: "/privacy",
    },
    {
      id: "privacy",
      title: "Privacy (what is stored)",
      text: "Septune has no accounts and no database. The CLI, the GitHub Action and the local MCP server send nothing to Septune. The public audit and the hosted MCP server fetch the pages you point them at and do not store the report; your IP address is held in memory for an hour to limit usage. The website counts visits with Vercel Web Analytics, without cookies, and Vercel hosts it.",
      url: "/privacy",
    },
    {
      id: "terms",
      title: "Terms (short version)",
      text: "Septune is free and open source under the MIT license, provided as is. Only audit sites you are allowed to audit. The hosted audit and MCP server have an hourly limit per address and may change or stop. Review every change before you ship it. No search-ranking outcomes are promised.",
      url: "/terms",
    },
  );

  // ── Every check of the engine (one docs page each) ─────────────
  for (const rule of RULE_PAGES) {
    chunks.push({
      id: `rule:${rule.id}`,
      title: rule.title,
      text: `${rule.title} (ruleId ${rule.id}, category: ${rule.category}, impact: ${rule.impact}). ${rule.summary} What Septune measures: ${rule.measured} Fix: ${rule.fix} ${
        FIXABLE_RULE_IDS.includes(rule.id)
          ? "Septune generates a patch for this check (septune fix or the get_fix_template tool); you or your AI editor apply it."
          : "This check is reported with the affected pages and the evidence; the fix needs a human decision."
      }`,
      url: `/docs/issues/${rule.id}`,
    });
  }

  // ── Framework guides (one problem each) ─────────────────────────
  for (const g of GUIDES) {
    chunks.push({
      id: `guide:${g.framework}:${g.slug}`,
      title: g.h1,
      text: `${g.h1}. ${g.answer.replaceAll("`", "")} ${g.description}`,
      url: `/frameworks/${g.framework}/${g.slug}`,
    });
  }

  // ── FAQs ───────────────────────────────────
  for (const [i, f] of FAQS.entries()) {
    chunks.push({ id: `faq:${i}`, title: f.q, text: `${f.q} ${f.a}`, url: "/#faq" });
  }
  // ── Framework guides ───────────────────────────────────────────
  for (const fw of FRAMEWORK_PAGES) {
    chunks.push({
      id: `fw:${fw.slug}`,
      title: `Technical SEO for ${fw.name}`,
      text: `${fw.name} support: ${fw.blurb} Metadata is handled through ${fw.metaApi}. Mechanical fixes come as ready patches written for ${fw.name}.`,
      url: `/frameworks/${fw.slug}`,
    });
  }

  // ── Changelog (freshness questions: "what's new?") ─────────────
  chunks.push({
    id: "changelog",
    title: "What's new (changelog)",
    text:
      "What's new in Septune: the latest release notes, recent updates and shipped features, newest first. " +
      CHANGELOG.map((e) => `${e.date}, ${e.title}: ${e.notes.join(" ")}`).join(" | "),
    url: "/changelog",
  });

  return chunks;
}

// Embeddings computed once per server process (a few dozen chunks, local
// vectorizer — milliseconds). Lazy so cold paths never pay for it.
let indexed: { chunk: CorpusChunk; vec: number[] }[] | null = null;

function getIndex() {
  indexed ??= buildChunks().map((chunk) => ({
    chunk,
    vec: embed(`${chunk.title}\n${chunk.text}`),
  }));
  return indexed;
}

/** Retrieve the most relevant corpus chunks for a user question. */
export function searchCorpus(
  query: string,
  opts?: { limit?: number; minScore?: number },
): RetrievedChunk[] {
  const q = query.trim();
  if (!q) return [];
  const limit = opts?.limit ?? 4;
  const minScore = opts?.minScore ?? 0.18;
  const qVec = embed(q);
  return getIndex()
    .map(({ chunk, vec }) => ({ ...chunk, score: cosine(qVec, vec) }))
    .filter((c) => c.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
