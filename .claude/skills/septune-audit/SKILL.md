---
name: septune-audit
description: Auditer le SEO technique par la mesure plutôt qu'à la main, avec le MCP Septune (outil d'Hugo, sans clé ni IA) - 69 règles mesurées (au 2026-11-04) en 8 catégories, audit d'un site ou d'une page, comparaison production / préproduction pour attraper une régression avant le push, patchs en diff unifié par framework, audit des robots IA et génération de llms.txt. À utiliser avant toute mise en ligne, avant un push qui touche aux routes, métadonnées, robots ou sitemap, et quand on demande un audit SEO technique, un llms.txt ou « est-ce que les IA peuvent lire mon site ».
---

# Audit SEO technique mesuré — MCP Septune

Serveur hébergé : `https://www.septune.dev/api/mcp`, **sans authentification, sans clé, sans IA**.
Vérifié le 2026-10-27. Fiche : entrée `septune` de `core/mcp/servers.json`.

**Pourquoi ce skill prime sur un audit à la main** : la quasi-totalité du SEO technique est
contrôlée par le code et **mesurable**. `seo-technique` et `seo-aeo-best-practices` décrivent quoi
vérifier ; Septune le vérifie, avec la preuve prise sur la page. Un audit mesuré ne se discute pas
et ne s'hallucine pas. Les deux skills restent utiles pour **interpréter** un constat et pour ce
que la mesure ne couvre pas (qualité du contenu, intention, maillage éditorial).

## Les 8 outils

| Outil | Quand | Ce qu'il rend |
|---|---|---|
| `audit_site` | avant une mise en ligne | crawl en largeur, scores par catégorie (0-100), chaque problème avec ses URL, plus les signaux de site : pages orphelines, profondeur de clic, quasi-doublons, suggestions de maillage interne |
| `audit_page` | retouche d'une page | une seule URL, sans crawl — la boucle rapide pendant l'édition |
| `compare_sites` | **avant un push** | les régressions entre une référence et un candidat |
| `get_fix_template` | après un constat mécanique | patch en diff unifié, titre et description de PR, étapes de validation, selon le framework |
| `list_rules` | pour parler le même langage | le catalogue à jour des règles et leurs `ruleId` |
| `seo_docs` | un constat obscur | la base de connaissances : ce que la classe de problème veut dire et pourquoi elle compte |
| `geo_audit` | visibilité dans les IA | quels robots IA `robots.txt` laisse entrer, **recherche et entraînement séparés** |
| `generate_llms_txt` | après la mise en ligne | un `llms.txt` (llmstxt.org) construit depuis le crawl |

**Le serveur hébergé refuse `localhost` et `127.0.0.1`** (« host is not allowed », relevé le
2026-11-04 sur Terouva, retour R112) : il ne peut pas joindre une machine locale. `audit_site`,
`audit_page` et `compare_sites` prennent donc une **URL publique** : production, ou **prévisualisation
de la plateforme** (déploiement Vercel d'une branche poussée). Le serveur hébergé plafonne à 24 pages
par crawl ; au-delà, découper par section.

## Les trois moments

### Pendant le développement

```
audit_page https://<prévisualisation-de-la-branche>/la-page-en-cours
```

Les constats `metadata`, `structure`, `images` et `schema` se corrigent avant d'être enfouis sous dix
commits. Sans prévisualisation, contrôler le HTML local à la main (titre, description, canonique,
`h1`, `og:image`, JSON-LD) en attendant le push.

### Avant un push — la porte anti-régression

C'est l'apport que rien d'autre dans BONDS ne couvre :

```
compare_sites  baselineUrl=https://le-site-en-production.fr
               candidateUrl=https://<prévisualisation-de-la-branche>
```

Sur un projet où la branche de travail n'est pas la branche de production (Terouva : `second/auto`
contre `main`), pousser la branche ne met rien en production et donne une prévisualisation : c'est
le bon candidat. Si aucune URL publique n'existe, la porte se fait par un script local qui compare
page par page statut, `noindex`, canonique, titre, description, `h1`, `og:image` (et son code HTTP),
types JSON-LD, liens internes, `robots.txt` et sitemap ; dire alors dans le verdict que Septune n'a
pas mesuré.

Il rend ce qui a **empiré** : pages devenues en erreur ou redirigées, `noindex` apparu, canonique
changée, `h1` ou description perdus, `robots.txt` ou sitemap modifiés, certificat, et l'écart de
score. Les différences qui ne viennent que de l'environnement — le `noindex` d'une préproduction,
son `robots.txt`, ses canoniques qui pointent vers la production — sont **listées à part et jamais
comptées comme régressions**. C'est ce qui rend l'outil utilisable dans une vraie boucle de dev :
sans cette séparation, chaque préproduction crierait au désastre.

**À passer dès qu'un changement touche les routes, les métadonnées, `robots.txt`, le sitemap ou les
canoniques.** Une refonte graphique qui perd un `h1` par section ne se voit pas à l'œil.

### Avant la mise en ligne

```
audit_site url=https://le-site.fr framework=nextjs maxPages=24
geo_audit  url=https://le-site.fr
```

Puis `get_fix_template ruleId=<la règle>` pour les problèmes mécaniques, et correction à la main
pour ceux qui demandent du jugement — réécrire un titre, choisir une ancre. **Ce partage est
voulu** : l'outil mesure, la session juge. C'est la doctrine de BONDS et celle de Septune
(`docs/adr/0001` de RankForge).

## Les règles, par catégorie (relevé du 2026-10-27, 62 règles ; `list_rules` fait foi)

Connaître les `ruleId` permet de citer un constat sans le paraphraser, et de demander le bon patch.

**`indexing` (24 règles)** — la catégorie la plus fournie, et la seule qui peut faire disparaître
un site. Critiques : `indexing-noindex`, `indexing-robots-unavailable`,
`indexing-robots-blocks-google`. Élevées : `indexing-canonical-mismatch`,
`indexing-canonical-target-invalid`, `indexing-canonical-multiple`, `indexing-hreflang-invalid`,
`indexing-duplicate-content`, `indexing-broken-page`, `indexing-soft-404-site`,
`indexing-https-certificate`, `indexing-host-duplicate`, `indexing-http-not-redirected`,
`indexing-robots-blocks-pages`. Puis `indexing-canonical-missing`, `indexing-meta-refresh`,
`indexing-sitemap-hygiene`, `indexing-robots-html`, `indexing-robots-format`, `indexing-soft-404`,
`indexing-redirect-chain`, `indexing-html-lang-missing`, `indexing-sitemap-gaps`,
`indexing-noindex-utility`.

**`performance` (8)** — `perf-viewport-missing` et `perf-mixed-content` (élevées),
`perf-core-web-vitals`, `perf-slow-ttfb`, `perf-render-blocking`, `perf-oversized-images`,
`perf-viewport-no-width`, `perf-heavy-html`.

**`metadata` (7)** — `meta-title-missing` (élevée), `meta-title-duplicate`,
`meta-description-missing`, `meta-title-length`, `meta-description-duplicate`,
`meta-og-image-missing`, `content-keyword-alignment`.

**`internal-linking` (7)** — `link-orphan-pages` (élevée), `link-deep-pages`,
`link-broken-internal`, `link-broken-external`, `link-malformed`,
`link-missing-internal-opportunities`, `link-generic-anchors`.

**`structure` (6)** — `structure-h1-missing`, `structure-thin-content`,
`content-keyword-stuffing`, `structure-h1-multiple`, `structure-heading-skip`,
`content-readability`.

**`images` (4)** — `img-alt-missing`, `img-dimensions-missing` (décalage de mise en page),
`img-legacy-format`, `img-lazy-missing`.

**`schema` (3)** — `schema-missing`, `schema-invalid`, `schema-website-missing`.

**`framework` (3)** — `framework-sitemap-missing`, `framework-robots-missing`,
`framework-robots-no-sitemap`. Frameworks reconnus : `nextjs`, `nuxt`, `astro`, `sveltekit`,
`remix`, `vite-react`, `mdx`, `static`.

`list_rules` rend le catalogue à jour : il grandit (55 règles avant le 2026-10-27, 62 le 2026-10-27, 69 le 2026-11-04). Le
relire plutôt que se fier à cette page si un `ruleId` manque.

## Croisements dans BONDS

- **`img-dimensions-missing`** recoupe la barre CLS de `CLAUDE.base.md` : une image sans dimensions
  déclarées est la première cause de décalage de mise en page.
- **`geo_audit`** mécanise ce que `ai-seo` et `seo-vagues-sourcees` demandent à la main : la
  distinction entre robots de **recherche** (OAI-SearchBot, PerplexityBot) et robots
  d'**entraînement** (Google-Extended, ClaudeBot) est une décision commerciale, pas technique —
  laisser entrer les premiers, arbitrer les seconds avec le client.
- **`generate_llms_txt`** remplace la rédaction manuelle du `llms.txt` de `seo-vagues-sourcees`.
- **`link-missing-internal-opportunities`** donne le maillage interne que `seo-vagues-sourcees`
  construit à la main après chaque vague de pages.
- Ce que Septune **ne fait pas** : les mots-clés, les volumes, la concurrence. Pour ça,
  `recherche-mots-cles`, `ecart-concurrentiel` et `semrush-mcp`.

## Pièges

- **Le serveur hébergé plafonne à 24 pages.** Un site de 120 pages s'audite par sections, ou avec
  le CLI en local quand il sera publié.
- **`npx septune` n'existe pas encore sur npm** (404 au 2026-10-27), malgré le badge du README de
  RankForge. Ne pas l'écrire dans un guide client tant que ce n'est pas publié : la voie sûre est
  le MCP hébergé.
- **Un score de 100 ne dit rien du contenu.** Septune mesure ce qu'une machine peut mesurer. Une
  page vide de sens peut afficher 100/100 — c'est `/bonds audit`, `metriques-seo` et la lecture
  humaine qui jugent le reste.
- **`ignoreRobots` est réservé à ses propres sites.** Ne jamais l'activer sur le site d'un tiers.
