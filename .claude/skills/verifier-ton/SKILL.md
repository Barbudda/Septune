---
name: verifier-ton
description: Vérifie mécaniquement les textes visibles d'un site React/Next contre les mots et tournures interdits par la charte du projet (vocabulaire de marque, tutoiement, emojis, tiret cadratin, « Découvrez », « ce n'est pas X, c'est Y »). Script Node sans dépendance, code de sortie 1 s'il reste un interdit. À utiliser avant chaque livraison d'un projet dont la charte fixe un ton, et dans le volet texte de /bonds audit, en complément de hermes-humanizer.
---

# verifier-ton

La passe humaine (hermes-humanizer, zero-slop) juge la voix ; ce script garantit que les mots que la marque
interdit ne reviennent jamais, même après dix agents. Il ne réécrit rien.

## Utilisation

```
node .claude/skills/verifier-ton/scripts/verifier-ton.mjs . [--json] [--regles=<fichier>]
```

Sans fichier de règles, il applique le socle pas-IA : emojis (#7), tiret cadratin (#9), « Découvrez »,
« ce n'est pas X, c'est Y » (#15). Les règles propres au projet vont dans `ton.regles.json` à la racine :

```json
{
  "dossiers": ["src"],
  "interdits": [
    { "motif": "(?<![\\p{L}-])IA(?![\\p{L}-])", "drapeaux": "gu", "raison": "jamais « IA » côté client" },
    { "motif": "(?<![\\p{L}])défunte?s?(?![\\p{L}])", "drapeaux": "giu", "raison": "dire le prénom" },
    { "motif": "(?<![\\p{L}])(tu|toi|ton|tes)(?![\\p{L}'’])", "drapeaux": "gu", "raison": "on vouvoie" }
  ]
}
```

Brancher ensuite `"lint:ton": "node .claude/skills/verifier-ton/scripts/verifier-ton.mjs ."` dans le
`package.json` du projet.

## Ce qu'il lit, et ses angles morts

- Le texte entre balises JSX et les chaînes d'une seule ligne qui contiennent une espace.
- Il écarte ce qui ressemble à du code (accolades, `=>`, `prop=`, `${…}`, `className`) : c'est ce qui
  évite que `ton="clair"` passe pour du tutoiement (faux positif rencontré sur Solenna).
- Angle mort : un texte fabriqué dans un gabarit `${…}` n'est pas vu. Un tiret cadratin glissé dans
  `` `${a} — ${b}` `` passe ; le chercher aussi avec `grep -rn "—" src`.
- Une seconde passe lit le **code brut** ligne par ligne (`.tsx`, `.css`…) : `italic` ou `font-style: italic`
  y est signalé (signal #47, retour R136). Motifs du projet sous la clé `"code"` de `ton.regles.json`, même
  format que `"interdits"`.
- Socle par défaut élargi : « → » accolé au texte et « A · B » joints par un point médian.
- Bornes de mots écrites à la main (`(?<![\p{L}])`) : `\b` ne connaît pas les lettres accentuées.
