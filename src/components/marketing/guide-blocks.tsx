import Link from "next/link";
import type { GuideBlock } from "@/lib/seo/guides";
import { CodeBlock } from "@/components/marketing/prose-page";

export const PROSE_LINK =
  "text-ultramarine underline decoration-ultramarine/40 underline-offset-[5px] transition-colors hover:decoration-ultramarine";

// The guide text format: `code` spans and [label](href) links, nothing else.
const TOKEN = /(`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(TOKEN).map((part, i) => {
        if (part.length > 1 && part.startsWith("`") && part.endsWith("`")) {
          return (
            <code key={i} className="code-chip">
              {part.slice(1, -1)}
            </code>
          );
        }
        const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
        if (link) {
          const [, label, href] = link;
          return href!.startsWith("/") ? (
            <Link key={i} href={href!} className={PROSE_LINK}>
              {label}
            </Link>
          ) : (
            <a key={i} href={href} className={PROSE_LINK}>
              {label}
            </a>
          );
        }
        return part;
      })}
    </>
  );
}

export function GuideBlocks({ blocks }: { blocks: GuideBlock[] }) {
  return (
    <>
      {blocks.map((block, i) => {
        if (block.kind === "p") {
          return (
            <p key={i}>
              <Inline text={block.text} />
            </p>
          );
        }
        if (block.kind === "list") {
          return (
            <ul key={i} className="dot-list">
              {block.items.map((item) => (
                <li key={item}>
                  <Inline text={item} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <CodeBlock key={i} label={block.label} wrap>
            {block.code}
          </CodeBlock>
        );
      })}
    </>
  );
}
