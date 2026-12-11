# ADR 0011 : l'accueil raconte une histoire, la galaxie reste dans le hero

- **Date** : 2026-12-11
- **Statut** : acceptée. Remplace en partie l'[ADR 0008](0008-ciel-en-degrade-galaxie-interactive.md)
  (elle ne vaut plus que pour le hero) et l'[ADR 0004](0004-images-qui-racontent-et-palette.md) (pied
  de page).
- **Origine** : Hugo, le 2026-12-11 : garder la galaxie WebGL du hero ; le reste est délégué.

## Contexte

L'audit anti-slop BONDS de l'accueil
([rapport](../audit/accueil-anti-slop-2026-12-10.md)) relevait une page de dix titres répétant le
même gabarit (sur-titre, titre à deux voix, panneau bleu), un vert-jaune à neuf rôles, un ciel à
sept couches et des promesses listées au lieu d'être démontrées. Il proposait aussi de remplacer la
galaxie, qui ne montre pas le problème (§ 4.4).

## Décision

1. **La galaxie reste**, dans le hero seulement. Aucune autre figure WebGL sur la page. La
   proposition du § 4.4 (plan de pages dont `/pricing` se détache) n'est pas retenue.
2. **Cinq sections après le hero, une histoire** : où ça casse, une pull request suivie
   (`deploy-story.tsx`, de la PR à la production), le rapport de septune.dev, les questions, le
   dernier appel.
3. **Une voix par titre** : ni sur-titre, ni seconde couleur, ni italique (retiré le 2026-12-10).
4. **Vert-jaune réservé à l'action principale.**
5. **Ciel à deux arrêts** sur la teinte 267, `--color-night` vers `--color-ultramarine`, avec la
   ligne d'horizon. Le dernier appel passe sur papier, sous un filet navy.
6. **Un seul libellé d'action sur l'accueil : « Check my site ».**
7. **Pied de page** : le mot géant et la formule sont retirés.

## Conséquences

- Le panneau collant, les vues produit en fenêtres et l'apparition au scroll (`data-reveal`)
  disparaissent, ainsi que leur CSS. Seul le titre du hero garde son entrée lettre par lettre.
- Le moteur `forge/` ne sert plus qu'au hero.
- La scène spatiale reste un code visuel que l'audit rattache aux pages générées : signal gardé
  volontairement, consigné dans [DESIGN.md](../DESIGN.md).
