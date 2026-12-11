import { Fragment, type ReactNode } from "react";

/*
 * Rend le Markdown du commentaire de PR comme GitHub l'afficherait, pour les
 * seules constructions que diffToMarkdown et pr-comment.mjs écrivent : titre
 * `###`, gras, tableau, `<details>`, `<sub>`, lien et `<code>`. Un rendu serveur
 * sans dépendance : le texte reste lisible par les robots.
 */

const INLINE = /\*\*(.+?)\*\*|\[(.+?)\]\((.+?)\)|<code>(.+?)<\/code>/g;

/** Gras, lien (rendu en texte : un lien sortant n'a rien à faire dans la frise) et code. */
export function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of s.matchAll(INLINE)) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const k = m.index;
    if (m[1] !== undefined) out.push(<strong key={k} className="font-semibold text-fg">{m[1]}</strong>);
    else if (m[2] !== undefined) out.push(<span key={k} className="text-ultramarine">{m[2]}</span>);
    else out.push(<code key={k} className="rounded-sm bg-bg-soft px-1 font-mono text-[0.92em]">{m[4]}</code>);
    last = k + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

const cells = (row: string) =>
  row
    .slice(1, -1)
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, "|"));

export function CommentBody({ markdown, footer }: { markdown: string; footer: string }) {
  const lines = markdown.split("\n");
  const blocks: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (!line.trim()) continue;
    if (line.startsWith("### ")) {
      blocks.push(
        <p key={i} className="text-[14px] font-semibold leading-snug text-fg">
          {inline(line.slice(4))}
        </p>,
      );
    } else if (line.startsWith("|")) {
      const rows: string[][] = [];
      let head: string[] = [];
      for (; i < lines.length && lines[i]!.startsWith("|"); i++) {
        if (/^\|[-|\s]+\|$/.test(lines[i]!)) continue;
        if (!head.length) head = cells(lines[i]!);
        else rows.push(cells(lines[i]!));
      }
      i--;
      blocks.push(
        <table key={i} className="w-full border-collapse font-mono text-[12px] text-fg-muted">
          <thead>
            <tr>
              {head.map((h, k) => (
                <th key={k} className="border-b border-border pb-1.5 pr-3 text-left font-normal text-fg-subtle">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, k) => (
              <tr key={k}>
                {r.map((c, n) => (
                  <td key={n} className="border-b border-border-soft py-1.5 pr-3 align-top last:pr-0 first:w-[1%] first:whitespace-nowrap">
                    {inline(c)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>,
      );
    } else if (line.startsWith("<details><summary>")) {
      const summary = line.replace(/^<details><summary>|<\/summary>$/g, "");
      const items: string[] = [];
      for (i++; i < lines.length && lines[i] !== "</details>"; i++) {
        if (lines[i]!.startsWith("- ")) items.push(lines[i]!.slice(2));
      }
      blocks.push(
        <details key={i} className="group text-[13px] text-fg-muted">
          <summary className="cursor-pointer rounded-sm transition-colors duration-200 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ultramarine">
            {summary}
          </summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[12.5px]">
            {items.map((t, k) => (
              <li key={k}>{t}</li>
            ))}
          </ul>
        </details>,
      );
    } else {
      blocks.push(
        <p key={i} className="text-[13px] leading-relaxed text-fg-muted [overflow-wrap:anywhere]">
          {inline(line)}
        </p>,
      );
    }
  }
  const sub = footer.replace(/^<sub>|<\/sub>$/g, "");
  return (
    <Fragment>
      <div className="space-y-3">{blocks}</div>
      <p className="mt-3 text-[11.5px] leading-relaxed text-fg-subtle">{inline(sub)}</p>
    </Fragment>
  );
}
