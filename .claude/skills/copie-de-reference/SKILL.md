---
name: copie-de-reference
description: La méthode pour copier franchement une image de référence envoyée par le client, calque par calque, puis l'étendre à toute la page. À utiliser quand la demande dit « copie », « fais-le ressembler », « exactement comme sur la photo », et qu'une maquette ou une capture accompagne la demande. Couvre l'inventaire préalable, la traduction dans la matière du projet, la fonction donnée au décor, la composition du mobile et la preuve par captures côte à côte. Née de Terouva (octobre 2026).
version: 1.0.0
license: MIT
metadata:
  auteur: BONDS
  tags: direction-artistique copie reference maquette mise-en-page
---

# Copier une référence

Quand une image arrive avec le mot « copie », la demande est littérale. Le travail se juge sur
une capture posée à côté de la maquette, pas sur une intention. Une version prudente qui garde
les habitudes du projet rate la demande, même si chaque décision prise isolément se défend.

Pour s'inspirer librement d'une ambiance sans viser la ressemblance, c'est `creative-direction`
qu'il faut, pas ce skill.

## Ce qui fait la différence

Deux étapes manquent presque toujours, et ce sont elles qui coûtent un aller-retour.

**L'inventaire avant le code.** Sans liste écrite, on copie l'élément le plus visible et on laisse
le reste dans l'ancien style. Sur Terouva, le premier passage avait donné les couleurs au dôme de
barres du centre et gardé la nuit sur tout le reste du hero. Hugo : « il n'y a pas que les barres
qui doivent être colorées, le reste du hero doit suivre le dégradé, exactement comme sur la photo ».

**La page entière, pas le hero.** Une fois le haut juste, le reste de la page garde l'ancienne
direction, et le visiteur voit deux sites cousus. Hugo, le même jour : « étends plus sur la page ce
que tu as fait, je veux tout copier ». Le menu, le pied de page et la vidéo de promotion ont suivi.

## La marche à suivre

### 1. Inventorier la référence, de haut en bas

Avant la première ligne de CSS, écrire la liste des calques dans `DESIGN.md`. L'ordre de lecture va
du fond vers la surface :

| Calque | Ce qu'on note |
|---|---|
| Champ | la couleur du fond sur toute la hauteur, pas seulement sa dominante |
| Texture | grain, stries, trames, bruit |
| Motif central | la forme qui porte le regard |
| Composition | ce qui est centré, ce qui est aux bords, la grille |
| Commandes | boutons, flèches, bascules, et leur matière |
| Chiffres | les nombres posés dans la page et leur alignement |
| Panneaux | les cartes produit, leur nombre, leur inclinaison |
| Menu | sa position, son état actif, son bouton |
| Sous le pli | ce que la capture laisse deviner de la suite |

Cette liste sert deux fois : au moment de coder, et à la livraison, où chaque ligne se coche.

### 2. Viser franchement

Les préférences du projet et le `DESIGN.md` existant passent après la demande. On ne livre pas de
version prudente et on ne demande pas de dérogation. Si une règle du projet tombe, elle se signale
dans le message de livraison, après coup.

### 3. Traduire chaque calque dans la matière du projet

À la même place, avec les moyens du projet :

- **les polices du projet** remplacent celles de la maquette ;
- **le vrai contenu** remplace le faux. Sur Terouva, les trois panneaux portent les six annonces
  réelles de la démonstration, notes et messages compris, et le bouton rond ouvre la vraie
  démonstration ;
- **les règles d'honnêteté tiennent** : pas de faux témoignages (retour R50), pas de statistiques
  inventées pour un produit non sorti (retour R51).

### 4. Donner une fonction à ce qui n'est que décor dans la maquette

Une maquette met des flèches parce que c'est joli. Sur un site livré, une commande qui ne fait rien
se remarque au premier clic. Sur Terouva, les deux flèches rondes font défiler les six exemples
dans les trois panneaux, et les barres du graphique de notes se cliquent.

### 5. Retirer les tics, même quand ils viennent de la maquette

Une référence contient ses propres défauts, et on en ajoute parfois. La mention « France · 2026 »
posée au-dessus du titre venait de nous ; Hugo l'a fait retirer, « typique d'une IA ». Ce qui est
copié se discute, ce qui est ajouté se vérifie contre `signaux-vibecodes`.

### 6. Copier jusqu'au bout de la page

Le hero juste, continuer : menu, sections suivantes, pied de page, et jusqu'à la vidéo de promotion
si le projet en a une. Le pied de page de Terouva reprend le même champ de couleur en bande, sous le
grand logotype.

### 7. Composer le mobile pour lui-même

La maquette n'existe qu'en grand écran. Le petit écran se compose, il ne se déduit pas. Sur
Terouva : le rideau central devient une bande posée entre le texte et les chiffres, les flèches
descendent au-dessus des panneaux avec un compteur, les panneaux s'empilent à plat et perdent leur
perspective.

### 8. Prouver par captures côte à côte

1440 px puis 390 px, l'animation d'entrée terminée (retour R69 : compter deux secondes).
Et mesurer le contraste **au point le plus clair du dégradé derrière chaque texte**, pas sur la
couleur moyenne (retour R74).

## Les trois étapes d'un design mémorable

Hugo a demandé « trois étapes pour avoir un design mémorable ». L'accueil de Terouva les a suivies
dans cet ordre, et l'ordre vaut ailleurs :

1. **La matière.** Le champ de couleur et sa texture. C'est ce qui se voit à trois mètres.
2. **La composition.** Le bouton rond au centre, les chiffres de part et d'autre, les panneaux en
   perspective. C'est ce qui se lit en deux secondes.
3. **La chaleur.** L'orange qui monte au bas du rideau et au pied de page. C'est ce qui reste.

Prises dans le désordre, ces étapes se gênent : une composition posée sur une matière qui va changer
se refait entièrement.

## Pièges déjà payés

- **Copier le motif et laisser le fond.** Retour R99. L'inventaire du point 1 existe pour ça.
- **Décrire une forme en mots sans dire comment on la lit.** Retour R100. « Des traits comme des
  cordes, dans la forme d'une courbe » s'est lu comme six cordes tendues le long de la courbe, alors
  qu'Hugo voulait des traits verticaux dont les sommets dessinent la courbe. Écrire la lecture
  choisie en une phrase dans le message de livraison fait arriver la correction au premier tour.
- **Un fond qui déborde derrière un élément passe devant lui.** Retour R101. Le champ en `inset`
  négatif recouvrait le menu, qui n'avait pas de contexte d'empilement.
- **Un texte blanc sur un faisceau clair.** Retour R102. Une vitre sombre locale sous le texte
  garde la lumière intacte et rend le libellé lisible.
- **Publier la maquette d'un tiers.** Retour R28. Une référence envoyée par le client reste un
  repère interne. Elle ne part ni dans le dépôt public ni dans un livrable.

## Vérifications

- [ ] L'inventaire des calques est écrit dans `DESIGN.md` et chaque ligne est cochée
- [ ] Une capture du résultat et la maquette, côte à côte, à 1440 px
- [ ] La même paire à 390 px, avec une composition pensée pour le petit écran
- [ ] Aucune commande visible ne reste sans effet
- [ ] Le menu, le pied de page et les sections suivantes portent la même direction
- [ ] Le contraste est mesuré au point le plus clair du fond derrière chaque texte
- [ ] La maquette de référence n'est pas publiée
