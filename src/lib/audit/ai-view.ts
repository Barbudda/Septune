import type { CrawledPage } from "./types";
import { botAllowed, jsonLdTypes } from "./geo";
import { isAppShell } from "./engine";

/**
 * What a crawler that doesn't run JavaScript gets from one page: the text in
 * the HTML the server sent, in reading order, and which crawlers robots.txt
 * lets in. No browser is involved, so the report never claims a page is
 * complete: it shows what arrived and the visitor compares with their screen.
 */

export interface TextBlock {
  /** 1-6 for a heading, "li" for a list item, "p" for anything else. */
  kind: 1 | 2 | 3 | 4 | 5 | 6 | "li" | "p";
  text: string;
}

/** "no" is measured (Vercel and MERJ, December 2024), "yes" is the vendor's own documentation. */
export type RunsJs = "no" | "yes" | "unknown";

export interface CrawlerView {
  bot: string;
  feeds: string;
  runsJs: RunsJs;
  /** null: robots.txt couldn't be read, so there is no answer to give. */
  allowed: boolean | null;
}

export type AiViewVerdict = "readable" | "thin" | "empty" | "refused";

export interface AiViewReport {
  url: string;
  finalUrl: string;
  statusCode: number;
  verdict: AiViewVerdict;
  words: number;
  title: string | null;
  description: string | null;
  links: number;
  schemaTypes: string[];
  blocks: TextBlock[];
  /** The page has more text than `blocks` shows. */
  truncated: boolean;
  crawlers: CrawlerView[];
}

const CRAWLERS: Omit<CrawlerView, "allowed">[] = [
  { bot: "OAI-SearchBot", feeds: "ChatGPT search", runsJs: "no" },
  { bot: "GPTBot", feeds: "OpenAI model training", runsJs: "no" },
  { bot: "ClaudeBot", feeds: "Anthropic model training", runsJs: "no" },
  { bot: "Claude-SearchBot", feeds: "Claude search", runsJs: "unknown" },
  { bot: "PerplexityBot", feeds: "Perplexity answers", runsJs: "no" },
  { bot: "Googlebot", feeds: "Google, AI Overviews included", runsJs: "yes" },
  { bot: "Bingbot", feeds: "Bing and Copilot", runsJs: "yes" },
];

/** Under this, a page is either tiny or waiting for its scripts. Same bar as isAppShell. */
const THIN_WORDS = 50;
const MAX_BLOCKS = 200;
const MAX_CHARS = 14_000;

const BLOCK_TAGS =
  "address|article|aside|blockquote|br|button|caption|dd|details|div|dl|dt|fieldset|figcaption|figure|footer|form|header|hr|label|legend|main|nav|ol|option|p|pre|section|select|summary|table|tbody|td|tfoot|th|thead|tr|ul";

/** The visible text of raw HTML as blocks. `toText` strips tags and decodes entities. */
export function textBlocks(html: string, toText: (s: string) => string): { blocks: TextBlock[]; truncated: boolean } {
  const body = html.match(/<body[\s\S]*?<\/body>/i)?.[0] ?? html;
  const lines = body
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|template|svg|head)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/\s+/g, " ")
    // One line per block; the kind travels in front of it behind a control character.
    .replace(/<h([1-6])\b[^>]*>/gi, "\n\u0001$1")
    .replace(/<li\b[^>]*>/gi, "\n\u0002")
    .replace(/<\/(h[1-6]|li)>/gi, "\n")
    .replace(new RegExp(`</?(${BLOCK_TAGS})\\b[^>]*>`, "gi"), "\n")
    // Two links side by side are two menu entries, not one word.
    .replace(/<\/a>(?=<a\b)/gi, "</a> ")
    .split("\n");

  const blocks: TextBlock[] = [];
  let chars = 0;
  // A tag nested in the heading or item (<li><p>…) puts its text on the next line.
  let pending: TextBlock["kind"] | null = null;
  for (const line of lines) {
    let kind: TextBlock["kind"] | null = pending;
    let rest = line;
    if (line.startsWith("\u0001")) {
      kind = Number(line[1]) as TextBlock["kind"];
      rest = line.slice(2);
    } else if (line.startsWith("\u0002")) {
      kind = "li";
      rest = line.slice(1);
    }
    // What's left is inline: removed without a space, as the DOM reads it. A
    // headline animated letter by letter (<span>S</span><span>h</span>) stays a word.
    const text = toText(rest.replace(/<[^>]+>/g, "")).trim();
    if (!text) {
      pending = kind;
      continue;
    }
    pending = null;
    if (blocks.length >= MAX_BLOCKS || chars + text.length > MAX_CHARS) return { blocks, truncated: true };
    blocks.push({ kind: kind ?? "p", text });
    chars += text.length;
  }
  return { blocks, truncated: false };
}

export function aiViewReport(
  requestedUrl: string,
  page: CrawledPage,
  text: { blocks: TextBlock[]; truncated: boolean },
  site: { robotsTxt?: string; robotsStatus?: number },
): AiViewReport {
  const refused = page.statusCode >= 400;
  const verdict: AiViewVerdict = refused
    ? "refused"
    : isAppShell(page) || page.wordCount === 0
      ? "empty"
      : page.wordCount < THIN_WORDS
        ? "thin"
        : "readable";

  const path = (() => {
    try {
      const u = new URL(page.url);
      return u.pathname + u.search;
    } catch {
      return "/";
    }
  })();
  // No answer or a server error: crawlers decide on their own, we don't guess.
  const status = site.robotsStatus ?? 0;
  const robotsKnown = status > 0 && status < 500;

  return {
    url: requestedUrl,
    finalUrl: page.url,
    statusCode: page.statusCode,
    verdict,
    words: refused ? 0 : page.wordCount,
    title: page.title || null,
    description: page.metaDescription || null,
    links: page.links.length,
    schemaTypes: [...new Set(jsonLdTypes(page))],
    blocks: refused ? [] : text.blocks,
    truncated: refused ? false : text.truncated,
    crawlers: CRAWLERS.map((c) => ({ ...c, allowed: robotsKnown ? botAllowed(site.robotsTxt ?? "", c.bot, path) : null })),
  };
}
