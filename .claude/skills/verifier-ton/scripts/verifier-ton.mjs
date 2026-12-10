#!/usr/bin/env node
// Vérifie les textes visibles d'un projet React/Next contre une liste de mots et tournures interdits.
// Déterministe, sans dépendance. Né de Solenna (2026-11-25).
// Usage : node verifier-ton.mjs <projet> [--regles=<fichier.json>] [--json]
// Règles : <projet>/ton.regles.json si présent, sinon les règles par défaut (pas-IA de BONDS).
// Format : { "dossiers": ["src"], "interdits": [{ "motif": "regex", "drapeaux": "giu", "raison": "…" }] }

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const args = process.argv.slice(2);
if (args.includes("--help")) {
  console.log("Usage : node verifier-ton.mjs <projet> [--regles=<fichier.json>] [--json]");
  process.exit(0);
}
const projet = resolve(args.find((a) => !a.startsWith("--")) ?? ".");
const fichierRegles = args.find((a) => a.startsWith("--regles="))?.slice(9) ?? join(projet, "ton.regles.json");

// Socle commun à tous les projets : les signaux vibecodés qui se lisent dans un texte.
const DEFAUT = [
  { motif: String.raw`(?![©®™])\p{Extended_Pictographic}`, drapeaux: "gu", raison: "emoji (signal #7)" },
  { motif: "—", drapeaux: "gu", raison: "tiret cadratin (signal #9)" },
  { motif: "Découvrez|Discover", drapeaux: "gu", raison: "tic de page générée" },
  { motif: "ce n['’]est pas .{1,40}, c['’]est", drapeaux: "giu", raison: "tournure « ce n'est pas X, c'est Y » (signal #15)" },
  { motif: "→", drapeaux: "gu", raison: "flèche accolée au texte (frontend-design, chrome de gabarit)" },
  { motif: String.raw`\p{L}\s·\s\p{L}`, drapeaux: "gu", raison: "« A · B » : mentions jointes par un point médian (signal #39)" },
];

// Motifs lus dans le code brut, pas dans le texte : ce que le texte visible ne montre pas.
const CODE = [
  { motif: String.raw`\bitalic\b|font-style:\s*italic`, drapeaux: "g", raison: "italique d'accent (signal #47, retour R136)" },
];

const config = existsSync(fichierRegles) ? JSON.parse(readFileSync(fichierRegles, "utf8")) : {};
const regles = [...DEFAUT, ...(config.interdits ?? [])].map((r) => ({ ...r, re: new RegExp(r.motif, r.drapeaux ?? "gu") }));
const dossiers = (config.dossiers ?? ["src"]).map((d) => join(projet, d)).filter(existsSync);

function* fichiers(dir) {
  for (const nom of readdirSync(dir)) {
    const chemin = join(dir, nom);
    if (statSync(chemin).isDirectory()) {
      if (!/^(node_modules|\.next.*|dist|build)$/.test(nom)) yield* fichiers(chemin);
    } else if (/\.(tsx|jsx|ts|js|mdx|css)$/.test(nom) && !/\.(test|spec)\./.test(nom)) yield chemin;
  }
}

// Texte entre balises JSX, et chaînes d'une seule ligne contenant une espace. Le code entre guillemets
// (props, gabarits ${…}, flèches) est écarté : sinon `ton=` ou `tu.x` passent pour du tutoiement.
function textesVisibles(source) {
  const s = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  const out = [];
  for (const m of s.matchAll(/>([^<>{}]*\p{L}[^<>{}]*)</gu)) out.push(m[1]);
  for (const m of s.matchAll(/(["'`])((?:(?!\1)[^\\\n]|\\.)*\s(?:(?!\1)[^\\\n]|\\.)*)\1/gu)) out.push(m[2]);
  return out.filter((t) => !/[{}]|=>|\w=|\$\{|className/.test(t)).filter((t) => /\p{L}{3,}\s+\p{L}{2,}/u.test(t));
}

const code = [...CODE, ...(config.code ?? [])].map((r) => ({ ...r, re: new RegExp(r.motif, r.drapeaux ?? "g") }));
const constats = [];
for (const d of dossiers)
  for (const f of fichiers(d)) {
    const source = readFileSync(f, "utf8");
    // Code : ligne par ligne, commentaires compris exclus grossièrement (une ligne qui commence par // ou *).
    source.split("\n").forEach((ligne, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(ligne)) return;
      for (const r of code) {
        r.re.lastIndex = 0;
        const m = r.re.exec(ligne);
        if (m) constats.push({ fichier: `${relative(projet, f)}:${i + 1}`, mot: m[0], raison: r.raison, extrait: ligne.trim().slice(0, 90) });
      }
    });
    if (f.endsWith(".css")) continue;
    for (const t of textesVisibles(source))
      for (const r of regles) {
        r.re.lastIndex = 0;
        const m = r.re.exec(t);
        if (m) constats.push({ fichier: relative(projet, f), mot: m[0], raison: r.raison, extrait: t.trim().slice(0, 90) });
      }
  }

if (args.includes("--json")) console.log(JSON.stringify(constats, null, 2));
else if (!constats.length) console.log(`Ton : aucun interdit (${regles.length} règles, ${existsSync(fichierRegles) ? "ton.regles.json" : "règles par défaut"}).`);
else {
  console.log(`Ton : ${constats.length} constat(s).\n`);
  for (const c of constats) console.log(`- ${c.fichier} — « ${c.mot} » : ${c.raison}\n    ${c.extrait}`);
}
process.exit(constats.length ? 1 : 0);
