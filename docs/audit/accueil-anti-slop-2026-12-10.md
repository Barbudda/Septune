# Accueil : audit anti-slop (2026-12-10)

Audit en lecture seule de `src/app/(marketing)/page.tsx` et de ce qu'il affiche. Aucun fichier
source n'a été modifié. Méthode : `CLAUDE.md`, `docs/DESIGN.md`, ADR 0007, 0008 et 0009, skills
`signaux-vibecodes`, `frontend-design`, `landing-page-design`, `ui-slop-audit`, `anti-ui-slop`
(playbook `audit`), `banques-references`, `banque-design`, registre `BONDS/banque/registre.json`
(126 pièces), et `node BONDS/scripts/audit.mjs` (lecture seule) sur le dépôt.

Captures (serveur de dev, Playwright CLI, scène WebGL rendue) dans `.playwright-mcp/` :
`anti-slop-desktop-1440.png` puis `-s01` à `-s12` (un écran de 900 px chacun),
`anti-slop-mobile-375.png` puis `-s01` à `-s19` (812 px chacun). L'accueil fait donc **13 écrans
sur ordinateur et 20 sur téléphone** avant le pied de page.

Note : l'italique était déjà retiré des `h2` au moment des captures (session parallèle) ; le
hero et le dernier appel gardent leur seconde voix en vert-jaune.

---

## 1. Verdict en une phrase par point

1. **Le problème central n'est ni la couleur ni l'italique : c'est que la page raconte cinq
   fonctionnalités au lieu d'une histoire.** Le hero promet « la PR qui ferait sortir des pages
   échoue, puis la prod est surveillée » ; la suite déroule Crawl, PR check, Fix, Monitor, AI
   search, numérotés 01 à 05 comme une suite alors que ce n'en est pas une, puis un tableau
   comparatif, deux publics, un rapport, seize questions.
2. **Dix `h2`, sept sur-titres, deux voix par titre** : la page empile le gabarit de page générée
   (sur-titre + titre en deux voix + paragraphe + nuage de pastilles), section après section.
3. **Le vert-jaune tient neuf rôles**, donc aucun : bouton, moitié du titre, numéros d'étape,
   pastille active, points du tableau, bulle de chat, logo, ligne de terminal, ligne d'horizon.
4. **Le meilleur de la page existe déjà** : le tableau des régressions par moment
   (éditeur / PR / production), la vue « PR check » et le vrai rapport sur septune.dev. La refonte
   les garde et coupe autour.

---

## 2. Inventaire, dans l'ordre du défilement

Légende des verdicts : **garder**, **réécrire**, **fusionner**, **supprimer**. Numéros = signaux
`signaux-vibecodes` (sévérité de ce skill).

### 2.0 Barre de navigation (`site-nav.tsx`)
- **Rôle attendu** : trois ou quatre destinations et rien qui concurrence « Check my site ».
- **Constat** : liens en mono minuscule (`audit docs pricing sign in`), plus une pilule
  « 69 checks » encadrée qui a l'air d'un bouton (capture 1440 et 375). Un chiffre nu en bouton
  (règle « Pas de chiffre nu » de `CLAUDE.md`), et une seconde action principale à côté du champ.
- **Verdict** : réécrire. Pilule supprimée (le nombre de contrôles est dit dans la section
  rapport), liens en Schibsted casse normale ; le mono reste réservé à ce qui est du code.
- **Signaux** : trait 5 de `frontend-design` (mono pour les petites étiquettes), #35 voisin.

### 2.1 Hero (`page.tsx:161-220`)
- **Rôle** : dire le problème, faire taper une URL. C'est la seule scène « wow » permise.
- **Ce qui marche** : le sous-titre (« One template change can put noindex on your pricing
  page… ») dit exactement le produit ; le champ + « Check my site » est clair ; la carte preuve
  « septune.dev, audited by Septune, 100 » est une vraie preuve (#18 évité).
- **Ce qui sent l'IA** :
  - `HERO` (`page.tsx:50`) : « Ship fast. / Stay indexed. » en deux voix, la seconde en vert-jaune
    (#47, BLOQUANT) ; formule d'affiche (#48) : elle sonne bien, le sous-titre fait le travail.
  - La galaxie (ADR 0008) : sur la capture, on voit une galaxie spirale avec « septune.dev » au
    centre, sans lire que ce sont des pages. Le ciel spatial est un décor d'IA courant et
    **n'illustre pas le problème** (une PR qui fait tomber une page). Elle coûte 102 400 points
    WebGL sur ordinateur (ADR 0007).
  - Trois sorties dans le même bloc : champ, « watch the overview 0:23 » (pastille ronde avec
    bouton lecture), « 3 pages, no signup ».
  - Carte preuve absente du téléphone (`anti-slop-mobile-375.png`) : la preuve disparaît là où
    l'écran est le plus étroit.
- **Verdict** : réécrire. Titre d'une seule voix (taille et place font la hiérarchie). Figure à
  remplacer (§4.4). Vidéo en lien texte discret. Carte preuve visible sous le champ sur
  téléphone.

### 2.2 « The problem » : les régressions par moment (`page.tsx:222-279`)
- **Rôle** : faire comprendre en un regard le différenciateur (trois moments, Septune dans les
  trois).
- **Ce qui marche** : `REGRESSIONS` (`src/lib/seo/regressions.ts:26-34`) est le contenu le plus
  concret de la page, et la piste éditeur / pull request / production est le bon visuel
  (capture `-s01`). À garder.
- **Ce qui sent l'IA** :
  - sur-titre « The problem » (`page.tsx:226`, #46 BLOQUANT) ;
  - titre en deux voix « Every deploy can cost you traffic. / Septune catches it first. »
    (`page.tsx:63`, #47, #48) ;
  - douze pastilles « Where it runs » (`page.tsx:237-243`) : un nuage de technos sans fonction
    dans le parcours ;
  - en-tête « what happened » (`caught-head`, `page.tsx:246`) : étiquette de colonne qui répète
    l'évidence ;
  - les points en vert-jaune sur chaque ligne (`globals.css:1519`) : huit taches d'accent par
    écran ;
  - paragraphe d'intro de 54 mots qui annonce ce que le tableau montre.
- **Verdict** : garder le tableau, réécrire autour. Titre d'une voix, une phrase d'intro, pas de
  pastilles, point « attrapé » en encre pleine (navy) plutôt qu'en vert-jaune. La phrase finale
  (« A tool that only reads production sees the last column ») absorbe le tableau comparatif
  (§2.4).

### 2.3 Les cinq étapes (`page.tsx:119-152`, `281-397`, `product-views.tsx`)
- **Rôle attendu** : montrer **comment** la PR échoue, comment on corrige, et comment la prod est
  surveillée. C'est ici que le visiteur doit se dire « je vois ce qui se passerait chez moi ».
- **Constat** (captures `-s02` à `-s07`, mobile `-s03` à `-s12`) :
  - **Une fausse suite.** `01 Crawl, 02 PR check, 03 Fix, 04 Monitor, 05 AI search`
    (`page.tsx:147-151`) : ce sont des fonctionnalités, pas des étapes. `frontend-design` est
    net : un numéro seulement si le contenu est une séquence. La vraie séquence (éditeur, PR,
    production) est déjà dans §2.2, et les étapes ne la suivent pas.
  - **Cinq titres-slogans en deux voix** : « If Googlebot can't reach it, / it doesn't exist. »,
    « The merge that drops pages / never ships. », « Your AI editor gets the proof. / You get the
    fix. », « Rankings fade slowly. / Pages vanish overnight. », « ChatGPT can't cite / what it
    can't read. » (#47, #48 ×5 ; la troisième frôle #15).
  - **Sur-titres pilules** `step-label` + `step-num` en vert-jaune (`page.tsx:131-134`,
    `globals.css:738-758`) : #46 ×5.
  - **Le panneau bleu collant** (`StoryPanel`) occupe la moitié droite sur 6 écrans ; la fenêtre
    produit en occupe un tiers, le reste est du bleu vide (captures `-s03`, `-s04`, `-s05`) et
    la rangée de pastilles « 01 Crawl … 05 AI search » répète la navigation des étapes.
  - **Exemples faibles ou trompeurs** :
    - *Crawl* : tableau de pages de septune.dev + pastilles de familles de contrôles, qui
      **doublonnent** la carte preuve du hero et la section rapport (le même « 100 / 94 pages »
      apparaît trois fois).
    - *PR check* : bonne vue (titre de PR, check « failing », `/pricing indexable → noindex`
      critique, bouton de merge grisé). C'est l'image du produit. À garder.
    - *Fix* : fausse fenêtre à trois points (#14) titrée « Claude Code », ligne « ✓ … score
      100 » (#16) ; le diff lui-même est utile.
    - *Monitor* : une ligne `your-site.com` puis **quatre lignes « add a site »** de remplissage ;
      l'alerte Slack parle de `blog.your-site.com`, absent de la liste ; et **les trois offres
      tarifaires** sont glissées dans l'étape (`page.tsx:356-382`, #17 relevé par l'audit BONDS).
    - *AI search* : contenu juste mais hors du fil (la promesse est PR + prod) ; il a déjà sa
      page `/ai-crawlers`.
  - Liens mono soulignés à chaque étape (« read every check », « connect your editor », « the
    crawlers behind AI answers », « start free », « reserve studio ») : cinq sorties latérales
    avant d'avoir atteint la preuve.
- **Verdict** : **réécrire en une seule histoire à trois moments** (§4.3). Crawl fusionne dans le
  rapport, AI search sort de l'accueil (FAQ + pied de page), les offres sortent de l'étape.

### 2.4 « Why Septune » : tableau comparatif et publics (`page.tsx:399-483`)
- **Rôle** : répondre à « pourquoi pas sitemend ou Little Warden ».
- **Constat** (captures `-s07`, `-s08`) : sur-titre « Why Septune » (#46) ; titre en deux voix
  qui **redit** le titre de §2.2 (« Most SEO tools look after the deploy. / Septune looks before
  it. ») ; sous-titre « Then it keeps watching after the merge… » ; tableau de cinq lignes dont la
  colonne « when it looks » répète la piste éditeur/PR/production de §2.2. Ensuite deux cartes
  publics avec sur-titres « built for / also for » et pied « plan · Studio » (#46, trait 5 :
  chaînes à point médian).
- **Fait faux à vérifier** : la carte Studio dit « Not there yet: client dashboards, **shared
  report links**, team seats » (`page.tsx:112`) alors que le commit `1cfbdd3` (ce matin) livre le
  rapport partageable par lien public. À confirmer par Hugo (le lien est-il dans Studio ?) puis
  corriger, où que finisse ce texte.
- **Verdict** : **supprimer de l'accueil**. Le comparatif vit dans `/vs/*` (le pied de page a déjà
  « Compare tools ») ; une phrase sous le tableau §2.2 suffit : les moniteurs de production ne
  voient que la dernière colonne, les checkers de PR que celle du milieu, avec un lien
  « compare tools ». Les publics vont sur `/pricing`, où ils aident à choisir une offre.

### 2.5 « A real report » (`page.tsx:485-505`, `own-report.tsx`)
- **Rôle** : la preuve. Le vrai rapport, daté, avec sa note.
- **Constat** (capture `-s09`) : sur-titre « A real report » (#46), titre en deux voix
  (« We ran Septune / on this site. ») ; le rapport est bon : score par famille, la seule
  remarque (pages utilitaires en noindex, voulu), la ligne AI-search, un bouton.
  Le bouton dit « Audit 3 pages of yours, free » : **troisième nom** de la même action
  (« Check my site », « Audit free »). `frontend-design` : une action garde le même nom tout du
  long.
- **Verdict** : garder, et **fusionner Crawl dedans** : la phrase « Septune follows your links,
  your sitemap and robots.txt by Google's rules, then runs 69 checks on every page » devient
  l'intro, les familles de contrôles deviennent les huit barres déjà présentes (elles le sont),
  lien « read every check » conservé une fois. Bouton renommé « Check my site ».

### 2.6 FAQ (`page.tsx:507-538`, `FAQS` dans `src/lib/seo/content.ts:137`)
- **Rôle** : lever les objections (accès au dépôt, écriture dans le code, GitLab, classement).
- **Constat** (capture `-s10`) : 16 questions, sur-titre « Questions » + titre « What people ask
  before they try it. » en deux voix (#46, #47) ; colonne gauche collante avec une **adresse
  gmail personnelle** en clair (via `src/lib/contact.ts`) : à remplacer par une adresse au domaine
  du produit avant lancement (pas une invention : à demander à Hugo).
- **Verdict** : réécrire. Un seul `h2` « Questions » (sans sur-titre) ; garder les 6 à 8 questions
  d'objection, renvoyer le reste vers `/docs` (et retirer du JSON-LD ce qui n'est plus visible :
  `faqPageSchema(FAQS)` doit décrire ce qui est affiché). Icône lucide `Plus` (#2) : un `+` SVG
  maison ou le signe typographique suffit.

### 2.7 Dernier appel (`page.tsx:540-570`)
- **Rôle** : refaire l'action du hero, à l'identique.
- **Constat** (capture `-s11`) : titre en deux voix, la seconde en vert-jaune (#47) ; bouton
  « Audit free » au lieu de « Check my site » ; « no signup · 3 pages free » (trait 5, et ordre
  inverse du hero « 3 pages, no signup »).
- **Verdict** : réécrire : une voix, « Check my site », même ligne d'assurance qu'en haut.

### 2.8 Pied de page et chrome (`site-footer.tsx`, bulle de chat)
- « No ranking promises. Just better technical SEO, shipped as code. » (`site-footer.tsx:114`) :
  #48, et construction « pas X, juste Y » voisine de #15. Remplacer par un fait (ce que Septune
  ne promet pas et pourquoi) ou rien.
- Mot « Septune » géant coupé par le bas : signature de gabarit (pièce `composants/pied-de-page`
  de la banque la propose aussi) ; à garder seulement si on l'assume dans `DESIGN.md`.
- Ancres à mettre à jour quand les sections bougent : `/#features`, `/#how-it-works`,
  `/#security` (`site-footer.tsx:12-15`), `/#faq` (`:48`), et `src/lib/support/corpus.ts:56,62,92`.
- Bulle de chat vert-jaune en bas à droite sur chaque écran : elle concurrence le bouton
  principal (même couleur). La passer en navy.

### 2.9 Mouvement (transversal)
- Chaque `h2` sort d'un flou lettre par lettre (`Letters`, `forge/letters.tsx`) et presque chaque
  bloc a un `data-reveal` décalé (`--d:60…500`). `frontend-design` : les entrées section par
  section sont le défaut qui « se lit comme généré ». Une seule entrée orchestrée : le hero.
  Ailleurs, le texte est là.

### 2.10 Ce que dit l'audit BONDS (`audit.mjs`, extrait « Signaux vibecodés »)
- Accueil : #17 (offres dans l'étape Monitor). Site entier : #2 lucide (app), #14 fenêtres de
  terminal (`product-views.tsx`, `public-audit.tsx`), #23 trame de points (`tour-video.tsx:61`),
  #5 (9 ombres larges), #19 (31 arrondis ≥ 16 px), #16 (5 coches), #1 sur `globals.css:251`
  (verre `.lg` hérité de l'app). Verdict BONDS : 8 BLOQUANT, tous #33 (fichiers cités absents
  de `public/` dans des données d'exemple : `/og-cover.png`, `/hero-dashboard.png`…), hors de cet
  audit.
- **Le détecteur ne voit ni #46 ni #47** : il a rendu l'accueil presque propre alors que les
  sur-titres et les titres en deux voix sont le reproche principal d'Hugo. Suite à donner côté
  BONDS (hors de ce dépôt).

---

## 3. Palette

### 3.1 Ce qui est réellement servi (Grep `globals.css`)
| Jeton | Valeur | Où on le voit |
|---|---|---|
| `--color-paper` | `oklch(93.8% 0.016 268)` | fond de toutes les sections claires |
| `--color-navy` | `oklch(23.2% 0.073 267.1)` | texte |
| `--color-ultramarine` | `oklch(48.1% 0.247 267)` | seconde voix des `h2`, liens, panneau, cercles de score |
| `--color-night` | `oklch(35% 0.175 268)` | haut du ciel |
| `--color-lime` | `oklch(91.1% 0.195 118)` | 9 rôles (§1) |
| `.sky-field` (`globals.css:418-438`) | 7 couches : 4 radiales d'horizon (dont la ligne vert-jaune), **une radiale à la teinte 278** (coin gauche, violet bleuté), une à 245 (coin droit), un linéaire à 5 arrêts de L 35 % à 49 %, chroma 0,175 à 0,24 | hero, panneau des étapes, dernier appel |
| `.sky-field::after` | anneaux `repeating-radial-gradient` | orbites du hero |
| statuts | vert `oklch(47% 0.12 152.9)`, rouge `oklch(48.5% 0.18 27)`, ambre `oklch(49% 0.13 48)` | vues produit |
| hérités de l'app (`globals.css:10-50`) | molten, cyan `#22d3ee`, violet `#a779ff`, pétrole… | redéfinis sous `.forge-ui`, invisibles sur l'accueil |

### 3.2 Pourquoi ça fait « IA »
- **Tout est bleu** : papier bleuté, encre bleu nuit, ciel bleu, liens bleus, panneau bleu. Puis
  un vert acide. C'est la variante claire du cliché n° 2 de `frontend-design` (fond profond + un
  seul accent acide) et du « bleu électrique SaaS » ; le ciel à forte chroma (0,24) avec un coin
  qui tire vers le violet évoque les pages de produits IA de 2024-2025.
- **L'accent n'est plus un accent** : `banques-references` (« deux bases et l'accent
  inattendu ») valide le vert-jaune face au bleu, mais à condition qu'il reste rare. À neuf
  rôles, il devient une deuxième couleur de fond.
- **Deux accents par titre** : navy + ultramarine dans chaque `h2`, navy + vert-jaune dans le hero
  et le dernier appel.
- **Le bleu plein en grands aplats** (panneau des étapes sur 6 écrans, bande finale) répète la
  scène du hero et lui retire son statut de moment unique.

### 3.3 Proposition resserrée (à consigner dans `DESIGN.md`, nouvelle ADR)
- **Bases** : papier un peu moins bleu (`oklch(94% 0.008 265)`, à mesurer), encre `--color-navy`
  inchangée, `--color-fg-muted` inchangé (AA déjà vérifié).
- **Une scène bleue, une seule** : le hero. Ciel ramené à **un linéaire à 2 arrêts `in oklab`**
  sur la teinte 267 (`--color-night` → `--color-ultramarine`) + la ligne d'horizon fine. Supprimer
  les radiales 278 et 245 et les orbites (elles appartiennent à la galaxie, §4.4). Le panneau des
  étapes et la bande finale passent sur papier, avec un filet navy de 1 px.
- **Vert-jaune : un rôle**, le bouton d'action principale (hero et dernier appel). Il quitte le
  titre, les numéros, les points du tableau, la bulle de chat, les pastilles.
- **Ultramarine : un rôle**, les liens (et le champ du hero). Plus aucune seconde voix de titre.
- **Rouge / vert** : seulement à l'intérieur des artefacts produit, là où GitHub et un terminal
  les mettent eux-mêmes (check « failing », ligne supprimée du diff, statut d'alerte).
- **Mono** : seulement pour ce qui est du code ou une sortie du produit. Navigation, étiquettes de
  colonnes et notes en Schibsted.

Résultat attendu : sur un écran donné, au plus une tache de vert-jaune, et le bleu plein
uniquement au premier écran.

---

## 4. Nouveau parcours

### 4.1 Les sections cibles (5 `h2` au lieu de 10)
| # | Section | Ce qu'elle dit, en une phrase | Sortie |
|---|---|---|---|
| 0 | Hero (`h1`) | Un changement de gabarit peut mettre noindex sur votre page de prix ; Septune fait échouer cette PR, puis surveille la prod. | **Check my site** ; carte preuve |
| 1 | Où ça casse | Voici huit régressions réelles et le premier moment qui les voit : éditeur, pull request ou production. | aucune (lecture) ; lien « compare tools » en pied |
| 2 | Une pull request, suivie | La même PR qu'au hero : le check échoue, l'éditeur reçoit le fichier et la ligne, la PR repasse ; une semaine après, une règle CDN que la PR ne pouvait pas voir déclenche l'alerte. | lien « how the pull-request check works » (docs) |
| 3 | Le rapport sur septune.dev | Septune lit un site comme Google (liens, sitemap, robots.txt) et passe 69 contrôles par page : voici le résultat sur ce site. | **Check my site** (même libellé) |
| 4 | Questions | Les 6 à 8 objections : accès au dépôt, écriture dans le code, GitLab, classement, compte. | mail de contact |
| 5 | Dernier appel | La même action qu'en haut, avec la même assurance (3 pages, sans compte). | **Check my site** |

Le prix n'a plus de section : une ligne sous le dernier appel, tirée de `PRICING_TIERS`
(« Free: 1 site, checked weekly. Pro from €{prix}/month. ») et le lien « pricing » de la barre.

### 4.2 Texte supprimé de l'accueil
- Les sur-titres : « The problem », « Why Septune », « A real report », « Questions », « built
  for », « also for », « plan · … », « what happened », et les pastilles `01`…`05` + libellés.
- Les secondes voix de tous les titres (`em: true` dans `HERO`, `IMPACT_TITLE`, `STEPS`, le titre
  « Why », le rapport, la FAQ, le dernier appel).
- Les cinq titres-slogans des étapes (§2.3).
- `WORKS_WITH` (12 pastilles) et les pastilles de familles `FAMILIES` (redites par les barres du
  rapport).
- L'étape Crawl (fusionnée au rapport), l'étape AI search (FAQ + pied de page), les offres dans
  Monitor.
- Toute la section « Why » : titre, sous-titre, tableau `ALTERNATIVES`, `AUDIENCES` (le tableau
  reste dans `/vs`, les publics vont à `/pricing` après correction du « shared report links »).
- La rangée de pastilles `stage-chips` du panneau.
- Le paragraphe d'intro de §2.2 réduit à une phrase.
- La formule du pied de page.

### 4.3 Refonte des cinq étapes : « une pull request, suivie »
**Principe** : un seul incident, le même que le hero (`/pricing` passe en noindex), suivi d'un
bout à l'autre ; puis l'incident que seule la surveillance voit. Le visiteur assiste à ce qui se
passerait chez lui, au lieu de lire cinq promesses.

**Structure** : une frise à trois arrêts, **les mêmes trois arrêts que le tableau §2.2** (pull
request, éditeur, production), reliés par un trait. Pas de numéros : la frise porte l'ordre. Sur
ordinateur, texte à gauche et artefact à droite **dans le flux** (pas de panneau collant, pas de
fond bleu) ; sur téléphone, l'artefact sous le texte, pleine largeur.

| Arrêt | Titre (une voix, dit ce qui arrive) | Corps (≤ 2 phrases) | Artefact montré à la place de l'exemple actuel |
|---|---|---|---|
| Pull request | « The pull request fails before anyone merges. » | La GitHub Action audite la prévisualisation contre la production, page par page, et poste un commentaire. | La vue PR actuelle (déjà bonne), **plus le texte réel du commentaire** produit par la CLI et posté par `pr-comment.mjs` (à générer sur une fixture, pas à réécrire à la main). |
| Éditeur | « Your editor gets the file and the line. » | Le constat arrive dans Claude Code, Cursor, VS Code ou Windsurf par MCP, avec la preuve ; la correction est un patch pour le framework. | Le diff `app/pricing/page.tsx` seul, en bloc de code sur papier, avec son chemin de fichier en légende. **Sans** fenêtre à trois points ni ligne « ✓ » (#14, #16). Puis le check de PR repassé au vert, sur une ligne. |
| Production | « A week later, a CDN rule the pull request never saw. » | Septune relit la production selon l'offre et prévient par e-mail, Slack, Discord ou webhook. | **Une seule alerte**, au format réel des alertes (texte tiré du code d'envoi, pas inventé), sur la régression `X-Robots-Tag: noindex` de `REGRESSIONS` (déjà classée « production »). Supprimer la liste de moniteurs à quatre lignes « add a site ». |

Sous la frise, une ligne : « Septune never writes to your repository and never sees your source
code. » (texte actuel de `#security`, gardé, l'ancre `id="security"` aussi).

Ce que ça règle : la promesse du hero est démontrée dans l'ordre où elle est dite ; la page perd
trois titres, cinq sur-titres, cinq liens latéraux et le panneau bleu ; les exemples ne
doublonnent plus le rapport.

### 4.4 La figure du hero (remise en cause de l'ADR 0008)
La galaxie ne montre pas le problème, et la scène spatiale est un code visuel d'IA. Le moteur
WebGL sait déjà dessiner **le vrai plan de septune.dev en tuiles de pages** (`forge/structures.ts`,
DESIGN.md, ADR 0006). Proposition : le hero montre ce plan, à plat (pas un disque qui tourne),
et **une tuile, `/pricing`, s'éteint et se détache, puis est retenue** au moment où la phrase
« Septune fails that pull request » est lue. Un seul mouvement, joué une fois. Repli statique
(image du plan) sous `prefers-reduced-motion` et sans WebGL2, comme aujourd'hui. Si le coût est
trop haut pour ce lot, solution de repli défendable : le hero sans figure, la vue PR « failing »
en grand à droite des mots (vraie capture du produit, #18), et le ciel réduit à 2 arrêts. À
trancher par Hugo ; dans les deux cas une ADR 0011 remplace la galaxie de l'ADR 0008.

---

## 5. Pièces BONDS retenues (sans copie)

| Chemin | Pourquoi ici |
|---|---|
| `BONDS/banque/composants/processus-etapes` | Structure de frise reliée par un trait, verticale sur téléphone et horizontale sur grand écran : la charpente de §4.3. **Sans** ses numéros (la frise porte l'ordre). |
| `BONDS/banque/motion/trait-svg` | Le trait de la frise (et de la piste §2.2) qui se dessine une fois à l'arrivée : un mouvement qui montre l'ordre des moments, rien d'autre. |
| `BONDS/banque/fonds/grain` | Si le papier paraît plat sans le bleu : un grain CSS léger sur le papier, au lieu de remettre une couleur. Une seule matière de fond. |
| `BONDS/banque/composants/bandeau-cta` | Dernier appel : une phrase, un bouton, les informations pratiques (3 pages, sans compte, prix d'entrée). C'est la forme de §4.1 ligne 5. |
| `BONDS/banque/motion/accordeon` | La FAQ est déjà en `details/summary` ; la pièce donne la hauteur animée avec repli, utile si on raccourcit à 6-8 questions plus longues. Facultatif. |
| `BONDS/banque/tokens/specimen-noir` | Pas pour ses couleurs : pour sa discipline « mono pour les données seulement », qui est la règle §3.3. |

Écartées, et pourquoi :
- `landing-page-design` B5 (titre en dégradé gris) et B11 (bloc-slogan mot par mot, = pièce
  `motion/lecture-progressive`) : ce sont eux-mêmes des signaux de page générée (#4 voisin, #48),
  contraires à la demande.
- `motion/scene-epinglee` et tout panneau collant : c'est ce que §4.3 retire.
- `composants/pied-de-page` (mot géant coupé) : déjà présent, c'est plutôt à retirer qu'à ajouter.
- Le plan de page A2 de `landing-page-design` (bénéfices ×3-5, « how it works » en trois
  étapes, témoignages) : on n'a pas de témoignages réels (règle « témoignages réels ou aucun »),
  et trois bénéfices génériques feraient revenir le gabarit.

---

## 6. Plan d'implémentation, en lots indépendants par fichiers

Préalable : attendre le commit de la session « italique » (elle touche `globals.css`,
`layout.tsx`, `site-footer.tsx`). Libellé unique de l'action : **« Check my site »**.

| Lot | Fichiers (exclusifs) | Contenu | Dépend de |
|---|---|---|---|
| **A. Palette et ciel** | `src/app/globals.css` | `.sky-field` à 2 arrêts teinte 267, retrait radiales 278/245 et orbites ; `.sky-field--panel` supprimé ; `.step-label`, `.step-num`, `.chip`, `.stage-chips` supprimés ; `.caught-stop[data-on]` en navy ; `.marketing h2 em` neutralisé ; papier à mesurer en AA. | italique commité |
| **B. Frise « une PR suivie »** | nouveau `src/components/marketing/deploy-story.tsx` (serveur), `src/components/marketing/product-views.tsx`, `src/components/marketing/views.ts` | Composant serveur à trois arrêts ; artefacts PR / diff / alerte extraits des vues, sans `Window` à trois points, sans ligne « ✓ » ; texte du commentaire et de l'alerte tiré du vrai code (CLI, `pr-comment.mjs`, code d'envoi des alertes). Exporte `DeployStory`. | rien |
| **C. Page d'accueil** | `src/app/(marketing)/page.tsx` | Ordre §4.1 ; suppression des sur-titres, `em`, `STEPS`, `StepBlock`, `ALTERNATIVES`, `AUDIENCES`, `WORKS_WITH`, `FAMILIES` ; intro Crawl dans le rapport ; FAQ à un `h2` ; dernier appel et bouton du rapport en « Check my site » ; `Letters` et `data-reveal` seulement au hero ; ligne prix depuis `PRICING_TIERS` ; garder `id="security"`, `id="faq"`, `id="report"`, poser `id="how-it-works"` sur la frise. | B (import `DeployStory`) |
| **D. Figure du hero** | `src/components/marketing/forge/*` + `docs/adr/0011-*.md` | Plan de pages avec `/pricing` qui tombe, ou retrait de la figure (choix d'Hugo, §4.4) ; plus de région `[data-forge-region]` hors hero. | choix d'Hugo |
| **E. Chrome** | `src/components/marketing/site-nav.tsx`, `src/components/marketing/site-footer.tsx`, `src/lib/support/corpus.ts`, `src/components/support/support-chat.tsx` | Pilule « 69 checks » retirée, liens en Schibsted ; ancres `/#features` → `/#report`, `/#how-it-works` gardé, `/#security` gardé ; formule du pied de page retirée ; bulle en navy. | italique commité (footer) |
| **F. Contenu** | `src/lib/seo/content.ts` (FAQS), `src/lib/contact.ts`, `src/app/(marketing)/pricing/*` | FAQ réduite à 6-8 objections (JSON-LD suit) ; adresse de contact au domaine (à fournir par Hugo) ; publics déplacés sur `/pricing` avec la ligne « shared report links » corrigée. | réponse d'Hugo sur le lien partageable |
| **G. Docs** | `docs/DESIGN.md`, `docs/adr/0011-*.md` (avec D) | Nouveau bloc en vigueur : mot de ton, palette §3.3, règle « une voix par titre, aucun sur-titre », signaux gardés. | A, D |

A, B, D, E, F se lancent en parallèle (fichiers disjoints) ; C après B ; G en dernier.

**Vérifications de fin (bloquantes, `CLAUDE.md`)** : `curl -s localhost:3000 | grep "fails before
anyone merges"` (rendu serveur de la frise) ; captures `audit-desktop-1440.png`,
`audit-tablet-768.png`, `audit-mobile-375.png`, `audit-desktop-1440-full.png` relues ;
Lighthouse (LCP < 2,5 s, CLS < 0,1, AA) ; `compare_sites` du MCP septune production / local
avant le push (ancres et `h2` changent) ; `node BONDS/scripts/audit.mjs` ; relecture visuelle des
#46 et #47 que le détecteur ne voit pas.

---

## 7. Questions pour Hugo
- **La figure du hero** : plan de pages avec `/pricing` qui tombe (le moteur sait le faire), ou
  pas de figure et la vue PR en grand ? Dans les deux cas la galaxie part ; si tu tiens à elle,
  dis ce qu'elle doit raconter pour rester.
- **Le rapport partageable** livré ce matin : fait-il partie de Studio ? La carte « Freelancers »
  dit encore « not there yet ».
- **Une adresse de contact au domaine** existe-t-elle déjà, ou faut-il la créer avant le
  lancement ?
- **Les huit questions de FAQ à garder** : celles que les gens t'ont vraiment posées, si tu en as
  une trace ; à défaut, les objections d'accès et d'écriture au dépôt passent en premier.
