import { NextResponse } from "next/server";
import { fetchRawPage, probeSiteFiles, stripTags } from "@/lib/agents/crawl";
import { aiViewReport, textBlocks } from "@/lib/audit/ai-view";
import { clientIp, createRateLimiter, parsePublicUrl } from "@/lib/net/public-endpoint";

/**
 * The free AI view behind /tools/ai-view: one page and its robots.txt, read
 * without running JavaScript. As with the noindex checker, the visitor asks
 * for this one page, so it's fetched even where robots.txt keeps SeptuneBot
 * out; robots.txt is still read to report what each crawler may do.
 */

export const runtime = "nodejs";
export const maxDuration = 30;

const limited = createRateLimiter(30);

export async function POST(req: Request) {
  let body: { url?: unknown } | null = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const url = parsePublicUrl(body?.url);
  if (!url) return NextResponse.json({ error: "Enter a valid http(s) URL." }, { status: 400 });
  if (limited(clientIp(req))) {
    return NextResponse.json({ error: "That's a lot of checks for one hour. Try again a bit later, or run the free CLI (github.com/Barbudda/septune) for unlimited ones." }, { status: 429 });
  }

  try {
    const [site, page] = await Promise.all([
      probeSiteFiles(url, { sitemaps: false, tls: false, light: true }),
      fetchRawPage(url),
    ]);
    // fetchPage tags a PDF, an image or a feed instead of parsing it.
    if (page.html.startsWith("<!-- fetch-error: non-HTML")) {
      return NextResponse.json({ error: "That address isn't an HTML page. Paste the URL of a page people read." }, { status: 422 });
    }
    return NextResponse.json(aiViewReport(url, page, textBlocks(page.html, stripTags), site));
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    const error = /private|internal|not allowed|blocked/i.test(msg)
      ? "That address isn't a public website."
      : "Couldn't reach that page. Check the URL and that the site is online.";
    return NextResponse.json({ error }, { status: 502 });
  }
}
