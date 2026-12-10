---
name: banque-design
description: "Pioche dans la banque de BONDS (dossier banque/ avec thèmes de tokens, motion, composants, fonds procéduraux, médias générés) au lieu de réécrire un hero, un reveal au scroll, un menu, un grain ou une transition. Chaque pièce est un dossier vanilla à copier, réglable par variables CSS et attributs data-bq-*. À utiliser dès qu'un site a besoin d'une animation, d'une section, d'un fond, d'une palette ou d'une courbe d'easing, et avant d'écrire du CSS ou du JS d'animation à la main."
---

# Banque de design

La banque vit dans `$BONDS_HOME/banque/` (par défaut `C:\Users\hugo8\OneDrive\Desktop\BONDS\banque\`).
Elle contient des pièces finies, déjà conformes à la checklist pas-IA : on les **copie et on les
règle**, on ne les réécrit pas.

## Trouver une pièce

1. Lire `banque/registre.json` (généré) : chaque pièce a `id`, `titre`, `resume`, `tags`,
   `fichiers`, `api`, `reglages`, `reduced_motion`. Chercher par tag ou par mot du résumé.
2. Pour voir les pièces : proposer à Hugo d'ouvrir `banque/index.html` (galerie avec démos
   vivantes, sélecteur de thème, code à copier).
3. Lire le `README.md` de la pièce retenue avant de l'intégrer : balisage attendu, réglages,
   variantes, intégration React.

## L'intégrer

1. Copier les fichiers listés dans `meta.json.fichiers` dans le projet (par exemple
   `src/styles/bq/` et `public/bq/`, ou `src/lib/bq/`). Garder le nom de fichier : il permet de
   retrouver la source.
2. Poser le balisage du README. Régler par variables `--bq-<nom>-*` et attributs `data-bq-*`
   plutôt qu'en modifiant le code de la pièce.
3. Brancher les variables du contrat (`--c-fond`, `--c-accent`, `--f-titre`, `--ease-sortie`…)
   sur le `DESIGN.md` du projet : soit en copiant un thème de `banque/tokens/<slug>/tokens.css`,
   soit en définissant ces variables avec les valeurs du projet. Sans elles, chaque pièce tombe sur
   ses replis, cohérents mais génériques.
4. En React ou Next : `useEffect(() => { const r = window.BQ.<nom>.init(ref.current); return () => r.destroy(); }, [])`,
   ou transformer l'IIFE en module (`export { init }`), comme indiqué dans chaque README.
5. Écrire dans `DESIGN.md` du projet quelles pièces viennent de la banque (id) : c'est ce qui
   permet de remonter un correctif dans la banque plus tard.

## Composer un site avec des bouts de plusieurs pièces

Le site ne se construit pas en recopiant un gabarit : on prend des bouts. Les pièces sont faites
pour ça (section « Composer » de `banque/CONVENTIONS.md`).

1. **Partir d'un gabarit comme carte, pas comme modèle.** `banque/gabarits/` montre des pages
   entières assemblées avec des pièces (histoire épinglée, portfolio, vitrine en anneau). Le champ
   `assemble` de leur `meta.json` dit quelles pièces font quoi ; on garde celles qui servent le
   projet, on remplace les autres.
2. **L'horloge commune.** Pour un récit au scroll, une seule `motion/scene-epinglee` pilote les
   autres : les enfants reçoivent `--bq-k` / `--bq-sortie` / `--bq-sx` / `--bq-sy` pour leur CSS, et
   les pièces pilotables (`el.bqPilote.progres(p)` : vidéo au scroll, mots qui sortent du flou,
   flottants, compteurs, carte indicateur…) suivent la progression au lieu de leur propre déclencheur.
3. **Les évènements relient le reste** : `bq:points:actif` (points chauds ↔ liste),
   `bq:panier:ajout` (liste de produits → sélection locale ou vrai panier), `bq:anneau:change`,
   `bq:photos`. Brancher une pièce sur une autre = écouter son évènement, jamais modifier son code.
4. **Emporter les pièces** : dans la galerie, « Ajouter à ma composition » sur chaque pièce, puis
   la commande proposée, ou directement :
   `npm run banque-composer -- --pieces <id,id> --vers <projet>/public/bq --assembler`
   (copie, `bq.css` + `bq.js` assemblés, `BANQUE.md` avec le balisage de chaque pièce,
   `banque-lock.json` pour savoir plus tard si la banque a évolué). Lancer depuis BONDS.

## Avec les photos du client

Les pièces qui montrent un visuel suivent le « Contrat photo » de `banque/CONVENTIONS.md` : elles
prennent une vraie `<img>` / `<picture>` / `<video>`, jamais un fond peint.

1. **Choisir les pièces avec les photos sous les yeux.** Ouvrir `banque/index.html`, bouton
   « Essayer avec mes photos », et sélectionner les photos du projet (`public/images/…`) : toutes
   les démos se remplissent avec elles, réparties selon leur orientation. On voit tout de suite
   quel hero tient avec une photo sombre, quelle galerie supporte des formats mélangés.
2. **Remplacer le visuel de démo par la photo** dans le balisage du README : `src`, `srcset`,
   `sizes`, `width`, `height`, un `alt` qui décrit ce que la photo montre pour ce site,
   `loading="lazy"` hors du premier écran, `fetchpriority="high"` sur la photo du hero.
3. **Cadrer** : `data-bq-point="x% y%"` sur chaque photo dont le sujet n'est pas au centre (la
   démo de `composants/photo` donne la valeur en cliquant sur le sujet).
4. **Texte sur photo** : envelopper dans `composants/photo` (`data-bq-photo`) ou laisser la pièce
   appeler `BQ.photo.mesurer` ; le voile se renforce sur les photos claires. Vérifier 4,5:1 sur la
   photo la plus claire du lot, pas sur la plus belle.
5. **Crédit** : `figcaption` dès que la photo a un auteur ; règle d'image de `docs/PAS-IA.md`.
6. **Poids** : préparer 3 largeurs en AVIF ou WebP (640, 1280, 1920), ou passer par l'optimiseur
   du framework (`next/image` en `fill` dans le cadre de la pièce).
7. **Fonds sur photo** : `fonds/duotone` (photo recolorée aux couleurs du thème), `fonds/tramage`
   et `fonds/ascii` en mode photo, `fonds/grain` par-dessus, quand une série de photos hétérogènes
   doit paraître faite pour le site.

## Règles

- Ne pas empiler : une pièce de motion par intention (une entrée de section, un effet de survol
  signature, une transition). La banque n'est pas une liste de courses.
- Garder le repli `prefers-reduced-motion` de chaque pièce ; ne jamais le supprimer.
- Médias de `banque/media/` : des ambiances pour maquettes. Sur un site livré, la vraie photo
  du client passe devant, ou l'image est créditée « image générée ».
- Une pièce corrigée ou améliorée dans un projet repart dans la banque (même id), puis
  `npm run banque` dans BONDS. Une pièce qui a tourné dans un site livré passe `statut: "vérifié"`.
- Ajouter une pièce : suivre `banque/CONVENTIONS.md` et partir du gabarit `motion/reveal-au-scroll`.
