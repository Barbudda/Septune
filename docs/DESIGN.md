# Septune, direction artistique

## Site marketing (en vigueur depuis le 2026-12-11)

Décisions : [ADR 0012](adr/0012-sections-en-panneaux-trois-niveaux.md) sous le hero,
[ADR 0011](adr/0011-accueil-une-histoire-galaxie-gardee.md) pour le hero, après
l'[audit anti-slop](audit/accueil-anti-slop-2026-12-10.md). Les directions précédentes sont dans les
ADR 0003 à 0008. Depuis l'ADR 0013, l'application, la connexion et la
console portent la même charte ; le verre liquide décrit plus bas n'est plus que l'historique.

**Mot de ton : la preuve.** On montre ce qui arrive (la pull request, le fichier, l'alerte, le
rapport) au lieu de le promettre.

### Couleur

Jetons de `@theme` (`globals.css`), redéfinis sous `.forge-ui`.

| Jeton | Valeur | Rôle |
|---|---|---|
| `paper` / `paper-deep` | `oklch(94% 0.008 265)` / `oklch(90.8% 0.012 266)` | fond des pages (jamais blanc pur), blocs de code |
| `navy` | `oklch(23.2% 0.073 267.1)` | encre, filet du dernier appel, bulle de chat |
| `night` | `oklch(35% 0.175 268)` | haut du ciel |
| `ultramarine` / `ultramarine-deep` | `oklch(48.1% 0.247 267)` / `oklch(41% 0.208 267)` | liens, focus, pied du ciel |
| `lime` | `oklch(91.1% 0.195 118)` | **l'action principale, rien d'autre**, sous texte navy |
| `on-blue` / `on-blue-muted` | `oklch(92.7% 0.035 273.3)` / `oklch(87.6% 0.061 273.8)` | texte sur le ciel |

- Texte secondaire : `oklch(40.2% 0.06 267.7)` puis `oklch(47.5% 0.05 267.1)` ; cartes
  `oklch(98.4% 0.006 270)`. Contrastes calculés en commentaire dans le CSS.
- Rouge, vert et ambre : seulement dans les sorties du produit (check de PR, diff, alerte, rapport).
- Le bleu plein n'apparaît qu'au premier écran : `.sky-field`, linéaire à deux arrêts `in oklab`
  (`night` vers `ultramarine`) et une ligne d'horizon fine.

### Typographie

- **Fraunces** pour les titres, **Schibsted Grotesk** pour le texte et la navigation.
- **JetBrains Mono** pour le code et les sorties du produit. Pas pour habiller une étiquette.
- **Trois niveaux par section** (ADR 0012) : repère « / … », titre en deux voix (encre puis
  ultramarine), un paragraphe. Composant `SectionHead`. Pas d'italique, pas de dégradé de texte.

### Composition et mouvement

- Densité aérée. Hero (galaxie, mots dessous, preuve en haut à droite), puis : le manifeste et
  trois engagements en panneau, une page cassée vue trois fois (PR, éditeur, production) dans un
  grand panneau, la bande navy « ce qu'il attrape », le rapport réel, les questions, le ciel cadré.
- Surfaces : `.panel` (rayon 28 px, filet, ombre douce venue d'en haut) pour grouper, `.mock` pour
  une interface montrée, `.band-navy` une fois par page pour le contraste.
- Un libellé d'action principal : « Check my site » (lime) ; le secondaire en `.btn-ghost`.
- Deux mouvements, tous deux au premier écran : la galaxie et l'entrée du titre. Le reste est
  immobile. Sous `prefers-reduced-motion`, la galaxie est fixe et le titre affiché d'emblée.
- Pied de page clair, sans mot géant ni formule.

### Règles anti-slop tenues

Pas de dégradé hors du ciel, pas de texte en dégradé, pas d'emoji, pas de tiret cadratin dans
l'interface, pas de « ce n'est pas X, c'est Y », pas de numéros décoratifs ni de rangée de
pastilles, témoignages réels ou aucun.

**Signaux gardés volontairement :** la galaxie (scène spatiale, choix d'Hugo, hero seulement) et les
trois offres de `/pricing`, qui sont les offres réelles.

## Refonte du 2026-10-08 (verre liquide, remplacée par l'ADR 0013)

Périmètre de la première passe : le site marketing. Le tableau de bord hérite des jetons
(couleurs, polices) mais pas encore des compositions.

## Concept : la forge, en verre liquide

Le nom fait le travail : Septune, l'atelier où le chaos SEO d'un site est refondu en structure
propre. Le matériau de la forge, c'est le verre en fusion. Il ne sert pas de décor : c'est la
matière de l'interface elle-même. Chaque surface encadrée (barre de navigation, cartes, onglets,
bulles du chat, boutons, étiquettes, champs) est une plaque de verre liquide posée au-dessus de
la scène.

Décision d'Hugo du 2026-10-08 : **pas d'objet graphique en fond qui gêne la lecture.** Une boule
de verre 3D a été essayée puis retirée. Le style « molten glass » s'applique aux cadres, onglets
et bulles, pas à un élément décoratif.

## Le verre liquide (le matériau)

Références copiées : la démo [molten-glass](https://rubjo.github.io/molten-glass/examples/)
(bord épais qui courbe ce qui passe dessous, centre net, frange chromatique) et les composants
Liquid Glass d'Apple recréés par [kube.io](https://kube.io/blog/liquid-glass-css-svg/) (barre en
pilule, profil de bord « squircle » convexe, réfraction calculée par la loi de Snell).

- **`.lg`** (globals.css, `@layer components`) : teinte chaude translucide sur un fond flouté et
  saturé (`backdrop-filter: blur(16px) saturate(165%)`), arête spéculaire en haut (`inset 0 1px`),
  liseré dégradé de 1 px (clair en haut à gauche, chaud en bas à droite), reflet courbe sur la
  partie haute, et une **lueur de verre en fusion** (orange, très douce) qui se rassemble au bas
  de la plaque. C'est la signature « molten ».
- **`.lg-thin`** : verre plus fin pour les boutons secondaires, champs, bulles de réponse et entrées
  de liste. **`.lg-chip`** : arête de verre sur les étiquettes mono qui gardent leur teinte de sens
  (rouge = problème, vert = validé). **`.lg-molten`** : verre en fusion opaque pour l'action
  principale et les bulles de l'utilisateur, éclairé par le haut, plus sombre à la lèvre.
- **Réfraction réelle** (`src/components/ui/liquid-refraction.ts`) : pour la taille et le rayon
  exacts de l'élément, une carte de déplacement est calculée (bord en squircle convexe, indice 1,5)
  et passée en `backdrop-filter: url(#…)`. Les bords courbent la scène qui passe dessous, le centre
  reste net. Chrome et Edge uniquement ; ailleurs, le matériau CSS seul. Appliquée à la barre de
  navigation, à la carte PR du hero et au panneau du chat.
- Formes : pilules (`rounded-full`) pour la navigation, les boutons, les champs et les étiquettes ;
  `rounded-2xl` pour les plaques ; bulles de chat à coin coupé côté émetteur.
- Accessibilité : texte toujours sur une teinte sombre à 50 % minimum ; `prefers-reduced-transparency`
  et l'absence de `backdrop-filter` rendent des surfaces opaques.

## La scène de fond

Le champ WebGL « code chaos → SEO clarity » et les systèmes de points restent derrière, avec
l'estompage au repos : c'est ce que le verre réfracte et floute. Aucun nouvel objet n'y est ajouté.

## Couleur

Un accent fort, un accent sémantique, des neutres chauds.

| Jeton | Valeur | Rôle |
|---|---|---|
| `bg` | `#0a0908` | graphite chaud, jamais noir bleu |
| `surface` / `elevated` | `#141210` / `#1d1a17` | surfaces opaques (app, replis sans flou) |
| `border` | `#2a2521` | bordures fines, seule séparation des surfaces |
| `fg` / `fg-muted` / `fg-subtle` | `#f3efe9` / `#b4aca2` / `#8f877e` | texte, AA vérifié sur `bg` |
| `molten` | `#ff7a2f` | l'accent unique : actions, liens, focus, chaleur |
| `molten-bright` | `#ff9a5c` | texte d'accent sur fond sombre |
| `ink` | `#170b04` | texte posé sur `molten` (contraste > 7:1) |
| `signal` | `#34e0a1` | uniquement « validé, corrigé, prêt » |

Le bleu électrique est retiré. Le cyan ne vit plus que dans la scène (jetons résolus), les états
actifs des plaques, et le dégradé de la section signature « code chaos → SEO clarity », la seule exception autorisée
au texte en couleur dégradée.

## Typographie

- Titres (h1, h2 du site marketing) : **Fraunces**, axe `opsz` haut, graisse 500, sans
  `SOFT` ni `WONK`. Une serif éditoriale pour un outil de développeur, comme une étiquette de
  fonderie : ça distingue Septune des landing pages en grotesque par défaut.
- Texte et interface : **Schibsted Grotesk**. Remplace Inter (signal n°10).
- Code : **JetBrains Mono**, conservée : c'est la police que les développeurs ont déjà dans leur
  éditeur, et la carte PR doit ressembler à leur outil.

## Mouvement

Le mouvement montre un état, pas une ambiance.

- Les jetons de la scène racontent le scroll. Le verre ne bouge pas : il réfracte ce qui passe
  derrière. Le texte n'a pas d'animation d'entrée.
- Pas de flèche qui glisse au survol (n°25), pas de `hover:scale` (n°28).
- `prefers-reduced-motion` : aucune scène WebGL, rien ne bouge.

## Surfaces et décor

- Toutes les surfaces encadrées du site marketing sont en verre liquide (voir plus haut). Pas de
  carte opaque grise à côté d'une carte en verre : un seul matériau.
- Pas de halo de couleur sous les boutons, pas d'ombre lourde : une ombre de contact sombre et
  diffuse, c'est tout.
- Les blocs de code restent sur `bg-code` opaque, à l'intérieur du verre, pour la lisibilité.

## Signaux vibecodés gardés volontairement

- n°8 verre dépoli : c'est le matériau choisi par Hugo (2026-10-08), tenu sur toutes les surfaces,
  avec une vraie scène derrière à flouter et réfracter, une réfraction calculée et un repli opaque.
- n°19 arrondis : le verre liquide a des formes en pilule et en plaque arrondie, c'est sa forme ;
  deux rayons seulement (`rounded-full`, `rounded-2xl`).

- n°2 icônes lucide : gardées dans l'app, trait et taille fixes ; sur le site marketing, réduites
  aux icônes fonctionnelles (GitHub, chat).
- n°14 fenêtre de terminal : la section éditeur montre une vraie session Claude Code avec les
  vrais outils MCP de Septune, c'est une démonstration du produit, pas un décor.
- n°16 coches : uniquement dans la carte PR, où elles reproduisent les vérifications réelles d'une PR.
