---
name: rideau-de-lumiere
description: "La recette mesurée d'un hero en aurore, en CSS pur : champ de couleur plein cadre, stries verticales, rideau d'égaliseur masqué par une silhouette calculée, bouton rond en vitre, flèches, panneaux en perspective et écho au pied de page. À utiliser quand une page d'accueil doit porter une matière lumineuse qui tienne sur un téléphone, sans image, sans canevas et sans bibliothèque d'animation. Vérifiée sur terouva.com (octobre 2026)."
version: 1.0.0
license: MIT
metadata:
  auteur: BONDS
  tags: css degrade hero lumiere masque animation
---

# Rideau de lumière

Un hero qui change de couleur du haut vers le bas, traversé de fines stries, avec au centre un mur
de traits lumineux dont les sommets dessinent une courbe. Tout est en CSS. Aucune image, aucun
canevas, aucun flou calculé, aucune bibliothèque. Le résultat tient le LCP mobile sous la seconde.

Les valeurs qui suivent viennent de l'accueil de terouva.com (captures dans `references/`). Les
codes hexadécimaux sont ceux de la référence qu'Hugo avait envoyée : pour un autre projet, ils se
recalculent sur sa palette. La structure, elle, se reprend telle quelle.

Les jetons utilisés ici sont neutres : `--page` pour le fond du site, `--encre` pour le texte,
`--ease` pour la courbe du projet, `--marge` pour la gouttière du cadre.

## Ce qui fait la différence

**Le champ est plein, pas une lueur posée sur du noir.** La version qui échoue met un halo coloré
au centre d'un fond sombre. La version qui marche fait descendre tout le cadre du bleu nuit vers
l'orange, et les traits du rideau ne sont plus que des stries plus claires par-dessus.

**Le rideau est un seul élément masqué deux fois.** Un élément par trait coûterait deux cents nœuds
à repeindre. Ici, une silhouette SVG en escalier découpe l'enveloppe, un motif de barres découpe le
champ de couleur intérieur, et seules des transformations bougent.

**La chaleur arrive en bas.** Le froid en haut, le chaud en bas, et le même geste repris au pied de
page. C'est ce qui donne l'impression d'une aurore plutôt que d'un dégradé.

## Le champ

Un seul `::before`, en `z-index: -1`, sur une section en `isolation: isolate`. L'ordre des couches
compte : le fondu vers la page d'abord, les foyers de couleur ensuite, le dégradé de fond en
dernier.

```css
.halo { isolation: isolate; }
.halo::before {
  content: "";
  position: absolute;
  z-index: -1;
  pointer-events: none;
  /* Remonte derrière le menu et déborde sous les panneaux. */
  inset: -5rem -5% -12% -5%;
  background:
    /* 1. Le retour à la page, sous les panneaux. */
    linear-gradient(to top, var(--page) 0%, var(--page) 3%, transparent 20%),
    /* 2. Le cœur pêche, au centre bas. */
    radial-gradient(30% 20% at 50% 61%, rgb(255 244 234 / 0.95) 0%, rgb(255 200 168 / 0.7) 40%, transparent 80%),
    /* 3. La nappe orange qui tient tout le tiers bas. */
    radial-gradient(85% 34% at 50% 80%, #ffb08c 0%, rgb(252 115 77 / 0.92) 42%, transparent 82%),
    /* 4 et 5. Les deux flancs : orange à gauche, rose à droite. */
    radial-gradient(46% 38% at 0% 78%, #ff5b35 0%, rgb(255 91 53 / 0.8) 42%, transparent 82%),
    radial-gradient(46% 38% at 100% 78%, #ff7389 0%, rgb(255 115 137 / 0.8) 42%, transparent 82%),
    /* 6. Le faisceau cyan, étroit, derrière le titre. */
    radial-gradient(14% 36% at 50% 40%, rgb(205 240 255 / 0.85) 0%, rgb(110 200 255 / 0.5) 48%, transparent 88%),
    /* 7. La masse bleu électrique du milieu. */
    radial-gradient(58% 42% at 50% 42%, rgb(22 142 236 / 0.95) 0%, rgb(12 100 212 / 0.65) 48%, transparent 86%),
    /* 8. Le fond, huit arrêts, de la nuit à la pêche. */
    linear-gradient(180deg, #030814 0%, #071a40 14%, #0b3a80 30%, #0e5cc0 45%,
                    #3d7fd6 56%, #c98a9a 66%, #ff8a5c 78%, #ffa47e 88%);
  animation: derive 22s var(--ease) infinite alternate;
}
@keyframes derive {
  from { transform: translate3d(-2%, 0, 0) scale(1); }
  to   { transform: translate3d(2%, -3%, 0) scale(1.06); }
}
```

Les quatre nombres qui comptent :

| Valeur | Rôle | Ce qui se passe si on la change |
|---|---|---|
| `inset: -5rem` en haut | le champ passe derrière le menu | à `0`, le menu flotte sur une bande sombre et la copie se voit |
| faisceau à `14% 36%` | la colonne de lumière derrière le titre | plus large, il délave le titre et le contraste tombe |
| huit arrêts sur le fond | la descente du froid au chaud | à quatre arrêts, on voit les bandes |
| `scale(1.06)` sur 22 s | la lumière vit | au-delà de 1,1, le bord du champ entre dans le cadre |

## Les stries

Deux `repeating-linear-gradient` à 90 degrés, et un masque vertical qui les rend discrètes au
sommet et franches au milieu. Le premier motif fait 26 px et porte trois traits de largeurs
inégales, clairs et sombres mêlés ; le second fait 97 px et porte une bande large. Les deux pas
ne sont pas multiples l'un de l'autre, ce qui évite le moirage.

```css
.stries {
  position: absolute;
  inset: -5rem -3% 0;
  z-index: -1;
  pointer-events: none;
  background:
    repeating-linear-gradient(90deg,
      transparent 0 4px,
      rgb(255 255 255 / 0.13) 4px 5px,
      transparent 5px 11px,
      rgb(175 225 255 / 0.1) 11px 13px,
      transparent 13px 17px,
      rgb(0 10 40 / 0.16) 17px 19px,
      transparent 19px 26px),
    repeating-linear-gradient(90deg,
      transparent 0 37px,
      rgb(255 255 255 / 0.06) 37px 61px,
      transparent 61px 97px);
  mask-image: linear-gradient(to bottom,
    rgb(0 0 0 / 0.35) 0%, rgb(0 0 0 / 0.75) 38%, #000 66%, rgb(0 0 0 / 0.5) 100%);
  animation: glisse 26s ease-in-out infinite alternate;
}
@keyframes glisse {
  from { transform: translateX(-1.2%); }
  to   { transform: translateX(1.2%); }
}
```

Les traits sombres (`rgb(0 10 40 / 0.16)`) sont aussi importants que les clairs : sans eux, la
texture éclaircit le champ au lieu de le graver.

## Les étoiles

Onze `radial-gradient` ponctuels dans le haut du cadre, sur le `::after` de la même section, qui
scintillent en six secondes. Trois tailles, deux teintes, des positions irrégulières.

```css
.halo::after {
  content: "";
  position: absolute;
  inset: 0 0 45% 0;
  z-index: -1;
  background-image:
    radial-gradient(1.5px 1.5px at 7% 38%, rgb(255 255 255 / 0.9), transparent),
    radial-gradient(1px 1px at 13% 62%, rgb(255 255 255 / 0.7), transparent),
    radial-gradient(1.5px 1.5px at 31% 70%, rgb(143 211 255 / 0.8), transparent),
    /* … onze au total, positions irrégulières … */
    radial-gradient(1px 1px at 96% 52%, rgb(255 255 255 / 0.55), transparent);
  animation: scintille 6s ease-in-out infinite alternate;
}
@keyframes scintille {
  from { opacity: 0.45; }
  to   { opacity: 1; }
}
```

## Le rideau d'égaliseur

Le cœur de la recette. Une seule `div`, masquée deux fois.

### La silhouette, calculée une fois côté serveur

Une marche par trait, de hauteur donnée par une cloche à pic serré et à queues longues, plus un
aléa déterministe pour que le sommet vibre. Le calcul se fait au niveau du module, donc une seule
fois au démarrage, et le composant qui le consomme reste un composant serveur.

```ts
const TRAITS_LARGE = 200;   // grand écran
const TRAITS_BANDE = 72;    // la bande mobile

function silhouette(n: number) {
  let d = "M0 100";
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * 2 - 1;                                  // de -1 à 1
    const cloche = 0.24 + 0.76 * Math.exp(-Math.pow(Math.abs(u) / 0.46, 1.6));
    const alea = (((i * 7919) % 101) / 101 - 0.5) * 0.08;               // fixe, donc stable au rendu
    const h = Math.min(1, Math.max(0.06, cloche + alea));
    d += `L${i} ${(100 - h * 100).toFixed(1)}H${i + 1}`;
  }
  return d + `L${n} 100Z`;
}

function masque(n: number) {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${n} 100' preserveAspectRatio='none'>` +
    `<path d='${silhouette(n)}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
```

Les trois constantes de la cloche, et ce qu'elles font :

| Constante | Rôle | Si on la change |
|---|---|---|
| `0.24` | la hauteur du pied, aux bords | à `0`, le rideau se termine en pointe et perd son mur |
| `0.46` | la largeur du pic | plus grand, la courbe s'aplatit en colline |
| `1.6` | la forme des queues | à `2`, on obtient une gaussienne, plus molle |
| `7919` | le pas de l'aléa | un nombre premier évite que le motif se répète visiblement |

### Les deux masques

L'enveloppe porte la silhouette. L'intérieur porte le motif de barres, au pas des marches : un
trait plein sur 42 % de la case, un vide sur le reste.

```css
.rideau {
  position: absolute;
  z-index: -1;
  pointer-events: none;
  mask-image: var(--masque);          /* la silhouette, passée en style inline */
  mask-size: 100% 100%;
  mask-repeat: no-repeat;
  transform-origin: 50% 100%;
  transform: scaleY(0);
  animation:
    leve 1400ms var(--ease) 320ms forwards,
    respire 7s ease-in-out 1800ms infinite alternate;
}
.rideau-fond {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(50% 80% at 50% 100%, rgb(255 230 210 / 0.35) 0%, transparent 70%),
    linear-gradient(to top, rgb(255 255 255 / 0.16) 0%, rgb(150 215 255 / 0.2) 45%, transparent 100%);
}
.rideau-barres {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background:
    radial-gradient(50% 95% at 50% 100%, rgb(255 240 228 / 0.95) 0%, rgb(255 200 165 / 0.6) 36%, transparent 76%),
    linear-gradient(to top, rgb(255 255 255 / 0.85) 0%, rgb(175 224 255 / 0.65) 38%,
                    rgb(120 195 250 / 0.42) 72%, rgb(150 205 255 / 0.22) 100%);
  mask-image: linear-gradient(90deg, #000 0 42%, transparent 42%);
  mask-size: calc(100% / var(--traits)) 100%;   /* le pas des marches */
}
.rideau-lueur {
  position: absolute;
  inset: 0 auto 0 0;
  width: 34%;
  background: linear-gradient(90deg, transparent, rgb(255 255 255 / 0.5) 50%, transparent);
  mix-blend-mode: screen;
  animation: balaie 11s ease-in-out infinite alternate;
}

@keyframes leve    { to { transform: scaleY(1); } }
@keyframes respire { from { transform: scaleY(1); } to { transform: scaleY(1.035); } }
@keyframes balaie  { from { transform: translateX(-70%); } to { transform: translateX(270%); } }
```

Le `--masque` et le `--traits` se passent en style inline sur l'élément, puisqu'ils dépendent du
nombre de traits choisi pour la taille d'écran.

### Les deux emplacements

```css
/* Grand écran : sous le texte, jusque derrière les panneaux qui mordent. */
.rideau--large { top: 63%; bottom: -6rem; left: -2%; right: -2%; }
/* Petit écran : une bande en plein flux, d'un bord à l'autre. */
.rideau--bande { inset: 0 calc(-1 * var(--marge)); }
```

Sur petit écran, le rideau descend dans le flux, entre le texte et les chiffres. Aucun texte ne
passe devant, donc aucun problème de contraste.

## Le bouton rond

Posé au sommet du rideau. La vitre est **bleu sombre**, pas claire : en blanc sur le faisceau cyan,
le libellé ne se lisait pas.

```css
.bouton-rond {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 7.25rem;
  height: 7.25rem;
  border-radius: 9999px;
  border: 1px solid rgb(255 255 255 / 0.55);
  background: radial-gradient(circle at 50% 35%, rgb(40 90 170 / 0.55), rgb(8 30 80 / 0.5) 72%);
  backdrop-filter: blur(10px);
  color: var(--encre);
  box-shadow:
    0 0 0 12px rgb(255 255 255 / 0.07),   /* l'anneau */
    0 0 60px rgb(190 230 255 / 0.55);     /* le halo */
  transition: transform 200ms var(--ease), box-shadow 200ms var(--ease);
}
.bouton-rond:hover {
  transform: scale(1.04);
  box-shadow: 0 0 0 16px rgb(255 255 255 / 0.1), 0 0 72px rgb(190 230 255 / 0.7);
}
```

## Les flèches rondes

4,5 rem sur grand écran, 2,75 rem sur petit, en vitre claire. **La classe ne porte pas `display`.**
Hors couche, un `display: inline-flex` dans la classe bat le `hidden` de Tailwind et les grandes
flèches réapparaissent sur mobile (retour R2). L'appelant donne `inline-flex` ou
`hidden lg:inline-flex`.

```css
.fleche-ronde {
  align-items: center;
  justify-content: center;
  flex: none;
  width: 4.5rem;
  height: 4.5rem;
  border-radius: 9999px;
  border: 1px solid rgb(255 255 255 / 0.3);
  background: rgb(255 255 255 / 0.08);
  backdrop-filter: blur(8px);
  transition: transform 200ms var(--ease), background-color 200ms var(--ease);
}
.fleche-ronde:hover  { background: rgb(255 255 255 / 0.18); }
.fleche-ronde:active { transform: scale(0.95); }
.fleche-ronde--petite { width: 2.75rem; height: 2.75rem; background: rgb(8 17 32 / 0.55); }
```

## Les panneaux en perspective

La perspective se pose sur la grille, la rotation sur chaque panneau extérieur, et
`transform-origin` garde le bord intérieur en place. Les trois panneaux sont de largeurs inégales
(4, 5 et 3 colonnes sur douze) pour échapper à la rangée de trois cartes identiques.

```css
@media (width >= 64rem) {
  .panneau-incline--gauche { transform-origin: 100% 50%; transform: rotateY(-10deg); }
  .panneau-incline--droite { transform-origin: 0% 50%;   transform: rotateY(10deg); }
}
/* Le panneau remplit ce qui reste sous sa légende : les trois finissent à la même
   hauteur, sans déborder sur la rangée suivante. */
.panneau-incline { flex: 1 1 auto; display: grid; }
```

L'élément de grille est une colonne en `flex`, la légende en pastille au-dessus et le panneau en
`flex: 1`. Le panneau central flotte de 6 px en 6 secondes.

## L'écho au pied de page

Le même champ, en bande, sous le grand logotype, masqué en fondu vers le haut pour qu'aucune arête
n'apparaisse. C'est ce qui ferme la page sur la même lumière qui l'ouvre.

```css
.aurore-pied::before {
  background:
    radial-gradient(34% 60% at 50% 100%, rgb(255 244 234 / 0.9) 0%, rgb(255 200 168 / 0.6) 40%, transparent 80%),
    radial-gradient(55% 75% at 0% 100%, #ff5b35 0%, rgb(255 91 53 / 0.6) 45%, transparent 82%),
    radial-gradient(55% 75% at 100% 100%, #ff7389 0%, rgb(255 115 137 / 0.6) 45%, transparent 82%),
    radial-gradient(16% 90% at 50% 62%, rgb(205 240 255 / 0.55) 0%, transparent 88%),
    linear-gradient(180deg, var(--page) 0%, #0b3a80 32%, #0e5cc0 52%, #c98a9a 72%, #ff8a5c 88%, #ffa47e 100%);
  mask-image: linear-gradient(to bottom, transparent 0%, #000 34%);
}
```

Les stries reviennent sur le `::after`, avec un fondu qui démarre plus bas (45 %) pour ne pas
dessiner deux arêtes au même endroit.

## Deux techniques de composant

**Les deux mondes par jetons.** Le site définit ses couleurs sombres par défaut et les redéfinit
dans une classe de portée, `.monde-papier`. Les composants écrivent `text-ink` sans savoir dans
quel monde ils sont rendus, ce qui permet de poser une carte claire sur l'aurore sans une ligne de
plus.

```css
:root        { --encre: #eef3f8; --page: #081120; }
.monde-papier { --encre: #17181a; --page: #f7f3ed; background: var(--page); color: var(--encre); color-scheme: light; }
```

**Un état partagé qui garde la coquille côté serveur.** Les flèches vivent sur les bords du cadre,
les panneaux en bas, et ils doivent montrer le même exemple. Un contexte React forcerait la
coquille entière à devenir cliente. Un petit magasin de module lu avec `useSyncExternalStore` suffit,
avec un instantané serveur fixe pour que le rendu initial soit stable.

```ts
let courant = 0;
const abonnes = new Set<() => void>();
const abonner = (r: () => void) => { abonnes.add(r); return () => { abonnes.delete(r); }; };
const choisir = (i: number) => { courant = (i + TOTAL) % TOTAL; abonnes.forEach((r) => r()); };
const useExemple = () => useSyncExternalStore(abonner, () => courant, () => 0);
```

## Les replis

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
}
@media print {
  .halo::before, .halo::after, .stries, .rideau,
  .aurore-pied::before, .aurore-pied::after { display: none; }
}
```

Le rideau reste levé sous `prefers-reduced-motion` sans règle de plus : l'animation `leve` porte
`forwards`, donc une durée ramenée à 0,001 ms la fige à `scaleY(1)`. À l'impression, champ, stries
et rideau disparaissent, et les jetons sombres repassent en clair pour ne pas noyer la page d'encre.

## Ce que ça coûte

Mesuré sur terouva.com le 31 octobre 2026 :

| Mesure | Valeur |
|---|---|
| Lighthouse accessibilité, bonnes pratiques, SEO | 100 sur mobile et sur ordinateur |
| LCP mobile, processeur ralenti 4 fois | 0,87 s |
| CLS | 0 |
| Images chargées par le hero | aucune |

## Pièges déjà payés

- **Une lueur au lieu d'un champ.** Retour R99. Si le fond reste sombre et qu'un seul motif prend
  les couleurs, la copie se voit immédiatement.
- **Le champ qui remonte passe devant le menu.** Retour R101. L'élément sous lequel le fond déborde
  reçoit `position: relative` et un `z-index` au-dessus, vérifié sur capture.
- **Un texte posé sur le faisceau clair.** Retour R102. Mesurer le contraste au point le plus clair
  du dégradé, et poser une vitre sombre locale sous le texte plutôt que d'assombrir la lumière.
- **`display` dans une classe de composant hors couche.** Retour R2. Les grandes flèches
  réapparaissent sur mobile malgré `hidden`.
- **Un élément par trait.** Deux cents nœuds à repeindre à chaque image. Le double masque fait le
  même dessin avec un seul élément.

## Vérifications

- [ ] Le champ couvre tout le cadre, du menu au bas des panneaux
- [ ] Le menu se lit par-dessus le champ, vérifié sur capture
- [ ] Les sommets du rideau dessinent une courbe, pas une ligne droite ni une pointe
- [ ] Le contraste est mesuré au point le plus clair du dégradé derrière chaque texte
- [ ] Sur petit écran, le rideau est une bande dans le flux et aucun texte ne passe devant
- [ ] Sous `prefers-reduced-motion`, le rideau est levé et rien ne bouge
- [ ] À l'impression, la page sort lisible et sans aplat sombre
- [ ] Le hero ne charge aucune image
