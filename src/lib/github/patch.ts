/**
 * Du diff unifié que Septune génère à un contenu de fichier, sans rien de réseau.
 *
 * Les modèles de correctifs (deterministic-fix.ts) produisent deux sortes de diffs :
 *   - un fichier NOUVEAU (`--- /dev/null`, que des lignes `+`) : écrit tel quel ;
 *   - une ÉDITION dont le contexte est illustratif (`/* ...existing config... *\/`).
 * Une édition n'est appliquée que si son bloc d'origine (contexte + lignes `-`) se
 * retrouve dans le vrai fichier, UNE fois, à l'indentation près. Un contexte inventé
 * ne se retrouve pas : on refuse plutôt que de deviner où écrire.
 *
 * Les diffs des modèles (en-tête `@@ context @@`) ont un contexte illustratif : le
 * commentaire `/* ...existing config... *\/` y tient la place de « le reste du fichier »,
 * et deux lignes de contexte voisines (`<head>` / `</head>`) encadrent un contenu qu'on
 * ne connaît pas. Ces diffs passent par applyTemplated, plus bas.
 */

export interface HunkLine {
  /** " " contexte, "-" retirée, "+" ajoutée. */
  t: " " | "-" | "+";
  text: string;
}

export interface FilePatch {
  path: string;
  isNew: boolean;
  hunks: HunkLine[][];
  additions: number;
  deletions: number;
  /** Tous les hunks viennent d'un modèle de Septune (`@@ context @@`) : contexte à lire comme des ancres, pas comme un bloc contigu. */
  templated: boolean;
  /** Le diff de ce seul fichier, pour l'afficher dans la PR. */
  diff: string;
}

export type ParseResult = { ok: true; files: FilePatch[] } | { ok: false; error: string };

export const MAX_DIFF_BYTES = 200_000;
export const MAX_FILES = 20;

/** Ce que Septune refuse d'écrire : sortie du dépôt, métadonnées git, workflows CI. */
export function validateRepoPath(path: string): string | null {
  if (!path || path.length > 255) return "empty or too long";
  if (/[\0-\x1f\x7f\\]/.test(path)) return "control or backslash character";
  if (path.startsWith("/") || path.endsWith("/")) return "absolute path or directory";
  const segments = path.split("/");
  if (segments.some((s) => s === "" || s === "." || s === "..")) return "relative segment";
  if (segments.some((s) => s.toLowerCase() === ".git")) return "git metadata";
  if (/^\.github\/workflows(\/|$)/i.test(path)) return "CI workflow";
  return null;
}

/** `excludedPaths` des réglages : un préfixe de dossier ou un motif avec `*` (`**` traverse les dossiers). */
export function isExcludedPath(path: string, patterns: string[]): boolean {
  const p = path.toLowerCase();
  return patterns.some((raw) => {
    const pat = raw.trim().toLowerCase().replace(/^\.?\//, "").replace(/\/+$/, "");
    if (!pat) return false;
    if (!pat.includes("*")) return p === pat || p.startsWith(`${pat}/`);
    const re = pat
      .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\*\*/g, "\u0000")
      .replace(/\*/g, "[^/]*")
      .replace(/\u0000/g, ".*");
    return new RegExp(`^${re}(/.*)?$`).test(p);
  });
}

interface Section {
  path: string;
  isNew: boolean;
  unsupported: string | null;
  hunks: HunkLine[][];
  raw: string[];
  headerSeen: boolean;
  templated: boolean;
}

const fresh = (): Section => ({ path: "", isNew: false, unsupported: null, hunks: [], raw: [], headerSeen: false, templated: true });

export function parseUnifiedDiff(diff: string, excludedPaths: string[] = []): ParseResult {
  if (Buffer.byteLength(diff) > MAX_DIFF_BYTES) return { ok: false, error: "The diff is too large for an automatic pull request." };
  const lines = diff.split(/\r?\n/);
  while (lines.length && lines[lines.length - 1] === "") lines.pop();

  const sections: Section[] = [];
  // Un objet plutôt que deux variables : TypeScript ne suit pas les affectations faites par begin().
  const st: { cur: Section | null; hunk: HunkLine[] | null } = { cur: null, hunk: null };
  const begin = (): Section => {
    const s = fresh();
    sections.push(s);
    st.cur = s;
    st.hunk = null;
    return s;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.startsWith("diff --git ")) {
      const s = begin();
      s.raw.push(line);
      const m = line.match(/^diff --git a\/(.+) b\/(.+)$/);
      if (m) s.path = m[2]!;
      continue;
    }
    // Un en-tête `--- a/x` + `+++ b/x` (ou /dev/null), qu'un `diff --git` le précède ou non.
    const next = lines[i + 1] ?? "";
    if (/^--- (a\/|\/dev\/null)/.test(line) && /^\+\+\+ (b\/|\/dev\/null)/.test(next)) {
      let s = st.cur;
      if (!s || s.hunks.length > 0 || s.headerSeen) s = begin();
      s.headerSeen = true;
      s.raw.push(line, next);
      if (line.startsWith("--- /dev/null")) s.isNew = true;
      if (next.startsWith("+++ /dev/null")) s.unsupported = "deletes a file";
      else s.path = next.slice(6);
      st.hunk = null;
      i++;
      continue;
    }
    const s = st.cur;
    if (line.startsWith("@@")) {
      if (!s) return { ok: false, error: "The diff is malformed: a hunk comes before any file." };
      st.hunk = [];
      if (!/^@@ context @@\s*$/.test(line)) s.templated = false;
      s.hunks.push(st.hunk);
      s.raw.push(line);
      continue;
    }
    if (st.hunk && s) {
      const c = line[0];
      if (c === "\\") continue; // « No newline at end of file »
      if (c === " " || c === "+" || c === "-") st.hunk.push({ t: c, text: line.slice(1) });
      else if (line === "") st.hunk.push({ t: " ", text: "" });
      else return { ok: false, error: "The diff is malformed: an unexpected line inside a hunk." };
      s.raw.push(line);
      continue;
    }
    if (s) {
      s.raw.push(line);
      if (line.startsWith("new file mode")) s.isNew = true;
      else if (/^(deleted file mode|rename |copy |old mode|new mode|Binary files|GIT binary patch)/.test(line)) {
        s.unsupported = line.split(" ").slice(0, 2).join(" ");
      }
    }
  }

  if (sections.length === 0) return { ok: false, error: "There is no diff to apply." };
  if (sections.length > MAX_FILES) return { ok: false, error: `The diff touches more than ${MAX_FILES} files.` };

  const files: FilePatch[] = [];
  const seen = new Set<string>();
  for (const s of sections) {
    if (!s.path || s.hunks.length === 0) return { ok: false, error: "The diff is malformed: a file without a path or changes." };
    if (s.unsupported) return { ok: false, error: `${s.path}: Septune can't apply a change that ${s.unsupported}. Apply it by hand.` };
    const bad = validateRepoPath(s.path);
    if (bad) return { ok: false, error: `Septune won't write to "${s.path}" (${bad}).` };
    if (isExcludedPath(s.path, excludedPaths)) return { ok: false, error: `${s.path} is in your excluded paths, so Septune won't touch it.` };
    const key = s.path.toLowerCase();
    if (seen.has(key)) return { ok: false, error: `${s.path} appears twice in the diff.` };
    seen.add(key);
    const all = s.hunks.flat();
    files.push({
      path: s.path,
      isNew: s.isNew,
      hunks: s.hunks,
      additions: all.filter((l) => l.t === "+").length,
      deletions: all.filter((l) => l.t === "-").length,
      templated: s.templated,
      diff: s.raw.join("\n"),
    });
  }
  return { ok: true, files };
}

const indentOf = (s: string) => s.match(/^[ \t]*/)![0];

export type ApplyResult =
  | { ok: true; content: string }
  | { ok: false; reason: "mismatch" | "ambiguous" | "no-anchor" | "conflict" | "bad-new-file"; error: string };

/** Contenu d'un fichier nouveau : les lignes `+`, rien d'autre. */
export function newFileContent(patch: FilePatch): ApplyResult {
  const lines = patch.hunks.flat();
  if (lines.some((l) => l.t !== "+")) {
    return { ok: false, reason: "bad-new-file", error: `${patch.path}: the new-file diff has context or removed lines.` };
  }
  return { ok: true, content: `${lines.map((l) => l.text).join("\n")}\n` };
}

/**
 * Applique les hunks d'une édition à `original`. Le bloc d'origine (contexte + `-`)
 * est cherché ligne à ligne, indentation ignorée ; il doit se trouver exactement une
 * fois. Les lignes de contexte gardent leur texte réel, les lignes `+` prennent
 * l'indentation du fichier. Fins de ligne (LF/CRLF) et saut final sont conservés.
 */
export function applyEdit(patch: FilePatch, original: string): ApplyResult {
  if (patch.templated) return applyTemplated(patch, original);
  const mismatch = (reason: "mismatch" | "ambiguous" | "no-anchor") =>
    ({
      ok: false,
      reason,
      error:
        reason === "ambiguous"
          ? `${patch.path} matches the template in several places. Apply this change by hand.`
          : `${patch.path} doesn't match the template. Apply this change by hand.`,
    }) as const;

  const eol = original.includes("\r\n") ? "\r\n" : "\n";
  const endsWithNewline = /\n$/.test(original);
  let lines = original.split(/\r?\n/);
  if (endsWithNewline) lines.pop();

  for (const hunk of patch.hunks) {
    const old = hunk.filter((l) => l.t !== "+");
    const anchor = old.findIndex((l) => l.text.trim() !== "");
    if (anchor === -1) return mismatch("no-anchor");

    const want = old.map((l) => l.text.trim());
    const have = lines.map((l) => l.trim());
    const starts: number[] = [];
    for (let s = 0; s + want.length <= have.length; s++) {
      if (want.every((w, k) => have[s + k] === w)) starts.push(s);
    }
    if (starts.length === 0) return mismatch("mismatch");
    if (starts.length > 1) return mismatch("ambiguous");
    const start = starts[0]!;

    const fileIndent = indentOf(lines[start + anchor]!);
    const diffIndent = indentOf(old[anchor]!.text).length;
    const out: string[] = [];
    let k = 0;
    for (const l of hunk) {
      if (l.t === " ") out.push(lines[start + k++]!);
      else if (l.t === "-") k++;
      else if (l.text.trim() === "") out.push("");
      else out.push(`${fileIndent}${" ".repeat(Math.max(0, indentOf(l.text).length - diffIndent))}${l.text.trim()}`);
    }
    lines = [...lines.slice(0, start), ...out, ...lines.slice(start + old.length)];
  }
  return { ok: true, content: lines.join(eol) + (endsWithNewline ? eol : "") };
}

// ── Éditions « modèle » ────────────────────────────────────────────────
//
// Le contexte d'un modèle est illustratif. On le lit comme des ANCRES, résolues dans
// l'ordre sur les vraies lignes :
//   - la première ancre doit être unique dans le fichier, les suivantes uniques après la précédente ;
//   - un commentaire `...existing...` (joker) laisse un trou de contenu inconnu entre deux ancres ;
//   - une ligne qui ferme (`};`, `});`, `</head>`) se résout structurellement : l'accolade ou la
//     balise qui ferme l'ancre ouvrante, pas la première ligne qui lui ressemble ;
//   - les lignes `+` prennent l'indentation du fichier, et se posent juste après l'accolade ouvrante
//     d'un objet, ou juste avant l'ancre suivante (`</head>`), ou après la dernière ancre.
// Au moindre doute (ancre absente ou répétée, clé ou balise déjà là, import à ajouter,
// fins de ligne mêlées), on refuse : « apply it by hand ».

const PLACEHOLDER = /(?:\/\*|<!--|\/\/|#)\s*\.\.\.[A-Za-z][^.]*\.\.\./;
const CLOSER = /^(?:[)\]}]+[;,]*|<\/[A-Za-z][\w-]*>)$/;
const OPEN_TAG = /^<([A-Za-z][\w-]*)(?:\s[^>]*)?>$/;
const BARE_TAG = /^<([A-Za-z][\w-]*)>$/;

interface Item {
  k: "C" | "M" | "A" | "W";
  text: string;
}

/** Texte sans chaînes ni commentaires : les crochets qui restent sont les vrais. Les chaînes `'` et `"` s'arrêtent en fin de ligne. */
function maskLines(lines: string[], from: number, to: number): string[] {
  let block = false;
  let tpl = false;
  const out: string[] = [];
  for (let i = from; i <= to && i < lines.length; i++) {
    const s = lines[i]!;
    let q = tpl ? "`" : "";
    let r = "";
    for (let j = 0; j < s.length; j++) {
      const c = s[j]!;
      const n = s[j + 1];
      if (block) {
        if (c === "*" && n === "/") (block = false), j++;
        r += " ";
      } else if (q) {
        if (c === "\\") j++;
        else if (c === q) (q = ""), (tpl = false);
        r += " ";
      } else if (c === "/" && n === "/") break;
      else if (c === "/" && n === "*") (block = true), j++, (r += " ");
      else if (c === '"' || c === "'" || c === "`") (q = c), (tpl = c === "`"), (r += " ");
      else r += c;
    }
    out.push(r);
  }
  return out;
}

/** Ligne où se referme ce que la ligne `open` laisse ouvert, ou -1. */
function closingLine(lines: string[], open: number): number {
  const masked = maskLines(lines, open, lines.length - 1);
  let depth = 0;
  for (let i = 0; i < masked.length; i++) {
    for (const c of masked[i]!) depth += "([{".includes(c) ? 1 : ")]}".includes(c) ? -1 : 0;
    if (i === 0 && depth <= 0) return -1;
    if (i > 0 && depth <= 0) return depth === 0 ? open + i : -1;
  }
  return -1;
}

/** Clés de premier niveau d'un corps d'objet ; `risky` quand une clé peut venir d'ailleurs (spread, clé calculée). */
function topLevelKeys(lines: string[], from: number, to: number): { keys: Set<string>; risky: boolean } {
  const text = maskLines(lines, from, to).join("\n");
  const keys = new Set<string>();
  let risky = false;
  let depth = 0;
  let member = "";
  const flush = () => {
    const m = member.trim();
    member = "";
    if (!m) return;
    if (m.startsWith("...") || m.startsWith("[")) return void (risky = true);
    const k = m.match(/^(?:async\s+|get\s+|set\s+)?([A-Za-z_$][\w$]*)\s*(?::|\(|$)/);
    if (k) keys.add(k[1]!);
  };
  for (const c of text) {
    if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) depth--;
    if (c === "," && depth === 0) flush();
    else member += c;
  }
  flush();
  return { keys, risky };
}

const indentOf2 = (s: string) => s.match(/^[ \t]*/)![0];

/** Le pas d'indentation du fichier : tabulation, ou le plus petit retrait en espaces (2 à 8). */
function indentUnit(lines: string[]): string {
  if (lines.some((l) => l.startsWith("\t"))) return "\t";
  let min = Infinity;
  for (const l of lines) {
    const n = indentOf2(l).length;
    if (n > 0 && l.trim() !== "" && !l.trim().startsWith("*")) min = Math.min(min, n);
  }
  return " ".repeat(Number.isFinite(min) ? Math.min(8, Math.max(2, min)) : 2);
}

const DECLARATION = /^(?:export\s+)?(?:const|let|var|function|class|type|interface)\s+([A-Za-z_$][\w$]*)/;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Ce qu'un ajout ne doit pas dupliquer : [dans le texte ajouté, dans le fichier, nom]. */
const DUPLICATES: [RegExp, RegExp, string][] = [
  [/\bname=["']viewport["']|\bviewport\s*:/, /\bname\s*[=:]\s*\{?["']viewport["']|\bviewport\s*[:=]|generateViewport/i, "a viewport"],
  [/\brel\s*[=:]\s*\{?["']canonical["']/, /\brel\s*[=:]\s*\{?["']canonical["']|\bcanonical\s*:/i, "a canonical"],
  [/\bproperty\s*[=:]\s*\{?["']og:image["']/, /["']og:image["']|\bopenGraph\b/, "an og:image"],
  [/ld\+json/, /["']WebSite["']/, "a WebSite JSON-LD block"],
  [/^Sitemap:/im, /^\s*sitemap\s*:/im, "a Sitemap line"],
];

function applyTemplated(patch: FilePatch, original: string): ApplyResult {
  const fail = (reason: "mismatch" | "ambiguous" | "no-anchor" | "conflict", error: string) => ({ ok: false, reason, error }) as const;
  const byHand = "Apply this change by hand.";
  const mismatch = fail("mismatch", `${patch.path} doesn't match the template. ${byHand}`);
  const refuse = (why: string) => fail("conflict", `${patch.path}: ${why}. ${byHand}`);
  const conflict = (what: string) => refuse(`it already has ${what}, so Septune won't add it again`);

  if (original.includes("\r\n") && /(^|[^\r])\n/.test(original)) return fail("mismatch", `${patch.path} mixes line endings. ${byHand}`);
  const eol = original.includes("\r\n") ? "\r\n" : "\n";
  const endsWithNewline = /\n$/.test(original);
  let lines = original.split(/\r?\n/);
  if (endsWithNewline) lines.pop();

  for (const hunk of patch.hunks) {
    // ── 1. les éléments du hunk
    const items: Item[] = [];
    for (const l of hunk) {
      const blank = l.text.trim() === "";
      if (l.t === " ") {
        if (blank) continue;
        const k = PLACEHOLDER.test(l.text) ? "W" : "C";
        if (k === "W" && items[items.length - 1]?.k === "W") continue;
        items.push({ k, text: l.text });
      } else if (l.t === "-") {
        if (blank || PLACEHOLDER.test(l.text)) return mismatch;
        items.push({ k: "M", text: l.text });
      } else {
        if (PLACEHOLDER.test(l.text)) return mismatch;
        items.push({ k: "A", text: blank ? "" : l.text });
      }
    }
    if (!items.some((i) => i.k === "C" || i.k === "M")) return fail("no-anchor", `${patch.path} doesn't match the template. ${byHand}`);

    // Remplacement d'une balise nue par la même avec des attributs en plus (`<html>` → `<html lang="en">`).
    const attrAdd = new Map<Item, { tag: string; attrs: string }>();
    items.forEach((it, n) => {
      const next = items[n + 1];
      const bare = it.k === "M" ? it.text.trim().match(BARE_TAG) : null;
      if (!bare || next?.k !== "A" || items[n + 2]?.k === "A") return;
      const a = next.text.trim().match(new RegExp(`^<${bare[1]}(\\s[^>]*)>$`, "i"));
      if (a) attrAdd.set(it, { tag: bare[1]!, attrs: a[1]! });
    });

    // `export const metadata: Metadata = {` et `export const metadata = {` (fichier en JavaScript) sont la même ancre.
    const plain = (s: string) => s.trim().replace(/^(export\s+const\s+[\w$]+)\s*:\s*[^=]+=/, "$1 =");
    const matches = (it: Item, line: string) => {
      const t = it.text.trim();
      const l = line.trim();
      if (l === t || plain(l) === plain(t)) return true;
      const tag = t.match(BARE_TAG);
      return Boolean(tag && (it.k === "C" || attrAdd.has(it)) && new RegExp(`^<${tag[1]}(\\s[^>]*)?>$`, "i").test(l) && !l.endsWith("/>"));
    };

    // ── 2. résolution des ancres
    const at = new Map<Item, number>();
    const structural = new Map<Item, Item>(); // fermeture → son ouverture
    let prev: Item | null = null;
    let seenGap = false;
    for (const it of items) {
      if (it.k === "W") {
        seenGap = true;
        continue;
      }
      if (it.k === "A") continue;
      const p = prev ? at.get(prev)! : -1;
      let found: number[];
      if (prev && it.k === "M" && prev.k === "M" && !seenGap) {
        found = p + 1 < lines.length && matches(it, lines[p + 1]!) ? [p + 1] : [];
      } else if (prev && CLOSER.test(it.text.trim()) && isOpener(lines, p)) {
        const t = it.text.trim();
        let close = -1;
        if (t.startsWith("</")) {
          const open = lines[p]!.trim().match(OPEN_TAG);
          if (open && t.toLowerCase() === `</${open[1]}>`.toLowerCase()) close = lines.findIndex((l, i) => i > p && l.trim() === t);
        } else {
          const c = closingLine(lines, p);
          const norm = (s: string) => s.trim().replace(/[;,\s]+$/, "");
          if (c > p && norm(lines[c]!) === norm(t)) close = c;
        }
        found = close > p ? [close] : [];
        if (found.length) structural.set(it, prev);
      } else {
        found = [];
        for (let i = p + 1; i < lines.length; i++) if (matches(it, lines[i]!)) found.push(i);
      }
      if (found.length === 0) return mismatch;
      if (found.length > 1) return fail("ambiguous", `${patch.path} matches the template in several places. ${byHand}`);
      at.set(it, found[0]!);
      prev = it;
      seenGap = false;
    }

    // ── 3. les modifications, calculées sans toucher aux lignes
    const unit = indentUnit(lines);
    const tpl = (it: Item) => indentOf2(it.text).length;
    const render = (group: Item[], ref: Item): string[] => {
      const base = indentOf2(lines[at.get(ref)!]!);
      return group.map((a) =>
        a.text === "" ? "" : base + unit.repeat(Math.max(0, Math.round((tpl(a) - tpl(ref)) / 2))) + a.text.trim(),
      );
    };
    const fileText = lines.join("\n");
    const edits: { start: number; end: number; lines: string[] }[] = [];

    for (let n = 0; n < items.length; ) {
      if (items[n]!.k !== "A") {
        n++;
        continue;
      }
      let m = n;
      while (m < items.length && items[m]!.k === "A") m++;
      const group = items.slice(n, m);
      const addedText = group.map((a) => a.text).join("\n");
      const before = items[n - 1];
      const after = items[m];

      // Une ligne ajoutée qui déclare un nom déjà déclaré, ou un import qu'on ne sait pas fournir.
      for (const a of group) {
        const decl = a.text.trim().match(DECLARATION);
        if (decl && new RegExp(`\\b(?:const|let|var|function|class|type|interface)\\s+${esc(decl[1]!)}\\b|\\bimport\\b[^;]*\\b${esc(decl[1]!)}\\b`).test(fileText)) {
          return conflict(`"${decl[1]}"`);
        }
      }

      if (before?.k === "M") {
        // Remplacement des lignes `-` qui précèdent.
        const ms: Item[] = [];
        for (let k = n - 1; k >= 0 && items[k]!.k === "M"; k--) ms.unshift(items[k]!);
        const start = at.get(ms[0]!)!;
        const end = at.get(ms[ms.length - 1]!)! + 1;
        const add = attrAdd.get(ms[0]!);
        if (add && ms.length === 1) {
          const real = lines[start]!;
          const names = [...add.attrs.matchAll(/([A-Za-z_:][\w:.-]*)\s*=/g)].map((x) => x[1]!);
          if (/\{\s*\.\.\./.test(real)) return refuse("its attributes are spread from a variable, so Septune can't tell what they hold");
          const dup = names.find((a) => new RegExp(`\\s${esc(a)}(?=[=\\s>/])`, "i").test(real));
          if (dup) return conflict(`a ${dup} attribute`);
          edits.push({ start, end, lines: [real.replace(new RegExp(`<${add.tag}`, "i"), (t) => `${t}${add.attrs}`)] });
        } else {
          const oldText = lines.slice(start, end).join("\n");
          if (/^\s*import\s/.test(addedText)) {
            // Un import qu'on modifie : même module, et aucun nom nouveau déjà utilisé ailleurs.
            const mod = (s: string) => s.match(/\bfrom\s+(["'][^"']+["'])/)?.[1];
            if (!mod(oldText) || mod(oldText) !== mod(addedText)) return refuse("the change needs a different import than the one in the file");
            const words = (s: string) => new Set(s.match(/[A-Za-z_$][\w$]*/g) ?? []);
            const known = words(oldText);
            const rest = fileText.replace(oldText, "");
            for (const w of words(addedText)) if (!known.has(w) && new RegExp(`\\b${esc(w)}\\b`).test(rest)) return conflict(`"${w}"`);
          }
          edits.push({ start, end, lines: render(group, ms[0]!) });
        }
        n = m;
        continue;
      }

      // Insertion : après l'accolade ouvrante d'un objet, avant l'ancre suivante, ou après la dernière.
      const prevA = [...items.slice(0, n)].reverse().find((i) => i.k === "C" || i.k === "M");
      const nextA = items.slice(m).find((i) => i.k === "C" || i.k === "M");
      if (/^\s*import\s/m.test(addedText)) return refuse("the change needs an import or a dependency that Septune can't add");
      for (const [when, exists, what] of DUPLICATES) if (when.test(addedText) && exists.test(fileText)) return conflict(what);

      let start: number;
      let ref: Item;
      let insideObject = false;
      if (prevA && nextA && structural.get(nextA) === prevA && maskLines(lines, at.get(prevA)!, at.get(prevA)!)[0]!.trimEnd().endsWith("{")) {
        start = at.get(prevA)! + 1;
        ref = prevA;
        insideObject = true;
      } else if (nextA) {
        start = at.get(nextA)!;
        ref = nextA;
      } else if (prevA) {
        const toEnd = before?.k === "W";
        start = toEnd ? lines.length : at.get(prevA)! + 1;
        ref = prevA;
      } else return fail("no-anchor", `${patch.path} doesn't match the template. ${byHand}`);

      let out = render(group, ref);
      if (insideObject) {
        const from = at.get(prevA!)! + 1;
        const to = at.get(nextA!)! - 1;
        const { keys, risky } = topLevelKeys(lines, from, to);
        const min = Math.min(...group.filter((a) => a.text.trim() && !/^\s*(\/\/|\/\*)/.test(a.text)).map((a) => tpl(a)));
        const added = group.filter((a) => tpl(a) === min).map((a) => a.text.trim().match(/^([A-Za-z_$][\w$]*)\s*:/)?.[1]);
        if (risky && added.some(Boolean)) return refuse("it holds a spread or a computed key, so Septune can't tell whether the key is already set");
        const dup = added.find((k) => k && keys.has(k));
        if (dup) return conflict(`a "${dup}" key`);
        const hasMembers = maskLines(lines, from, to).some((l) => l.trim() !== "");
        const last = [...group].reverse().find((a) => a.text.trim());
        if (hasMembers && last && !last.text.trim().endsWith(",")) return mismatch;
      }
      if (start >= lines.length && out[0] === "" && lines[lines.length - 1]?.trim() === "") out = out.slice(1);
      edits.push({ start, end: start, lines: out });
      n = m;
    }

    // ── 4. application, de la fin vers le début pour garder les index
    edits.sort((a, b) => b.start - a.start);
    for (const e of edits) lines = [...lines.slice(0, e.start), ...e.lines, ...lines.slice(e.end)];
  }
  return { ok: true, content: lines.join(eol) + (endsWithNewline ? eol : "") };
}

/** Une ligne qui laisse un bloc ouvert : accolade, parenthèse, crochet ou balise ouvrante. */
function isOpener(lines: string[], i: number): boolean {
  const masked = maskLines(lines, i, i)[0]!;
  let depth = 0;
  for (const c of masked) depth += "([{".includes(c) ? 1 : ")]}".includes(c) ? -1 : 0;
  return depth > 0 || (OPEN_TAG.test(lines[i]!.trim()) && !lines[i]!.trim().endsWith("/>"));
}

// ── Où chercher le fichier ─────────────────────────────────────────────
const EXTENSIONS: Record<string, string[]> = {
  tsx: ["tsx", "jsx", "js"],
  jsx: ["jsx", "tsx", "js"],
  ts: ["ts", "js", "mjs"],
  mjs: ["mjs", "ts", "js"],
  js: ["js", "ts", "mjs"],
};

/**
 * Les emplacements usuels d'un fichier de modèle (`app/` ou `src/app/`, .tsx ou .jsx ou .js,
 * layouts Astro). Le chemin du modèle vient en premier ; l'appelant n'en retient un autre
 * que si UN SEUL fichier existe et accepte le correctif.
 */
export function candidatePaths(path: string): string[] {
  const variants = [path];
  if (path.startsWith("app/")) variants.push(`src/${path}`);
  if (path === "app.vue") variants.push("app/app.vue");
  const astro = path.match(/^(src\/layouts\/)(?:Layout|Base)\.astro$/);
  if (astro) for (const n of ["Layout", "BaseLayout", "Base", "MainLayout"]) variants.push(`${astro[1]}${n}.astro`);
  const out: string[] = [];
  const add = (p: string) => {
    if (!out.includes(p) && !validateRepoPath(p)) out.push(p);
  };
  for (const v of variants) {
    const m = v.match(/^(.*)\.(tsx|jsx|ts|mjs|js)$/);
    if (m) for (const e of EXTENSIONS[m[2]!]!) add(`${m[1]}.${e}`);
    else add(v);
  }
  return out;
}

/** Le même correctif, pour le fichier réel : les en-têtes du diff affiché portent son vrai chemin. */
export function withPath(patch: FilePatch, path: string): FilePatch {
  if (path === patch.path) return patch;
  const diff = patch.diff
    .split("\n")
    .map((l) => (/^(diff --git |--- a\/|\+\+\+ b\/)/.test(l) ? l.split(patch.path).join(path) : l))
    .join("\n");
  return { ...patch, path, diff };
}
