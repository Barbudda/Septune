# ADR 0012 : sous le hero, trois niveaux de texte et des panneaux

- **Date** : 2026-12-11
- **Statut** : acceptée. Remplace la partie « Composition » de l'[ADR 0011](0011-accueil-une-histoire-galaxie-gardee.md)
  sous le hero ; le hero et sa galaxie ne changent pas.
- **Origine** : Hugo, le 2026-12-11 : « à part le héros, le reste est moche et incompréhensible » ;
  trop de micro-sous-titres, trop de niveaux de texte, pas de délimitation ni de contraste, trop de
  code. Références données : fanclaw.ai et rushlot.com.

## Contexte

Après l'ADR 0011, tout le bas de page était du texte navy sur le même papier, séparé par des filets
d'un pixel. La frise « où ça casse » (trois colonnes de points) demandait un mode d'emploi, et les
preuves étaient du Markdown et du texte mono. Les deux références partagent une grammaire : un
repère « / … » par section, un titre en deux voix, un paragraphe, puis le produit montré comme une
interface dans de grands panneaux, avec un bloc sombre pour casser le rythme.

## Décision

1. **Trois niveaux de texte par section, pas un de plus** : repère « / … » (14 px, ultramarine),
   titre h2 en deux voix (affirmation en encre, suite en ultramarine), un paragraphe. Écrits une
   seule fois dans `SectionHead` (`src/components/marketing/section-head.tsx`).
   Ceci lève la règle « ni sur-titre, ni mot en couleur » de l'ADR 0011 : un seul repère, une
   seule couleur d'accent, jamais de dégradé.
2. **Les preuves vivent dans des panneaux** (`.panel`, rayon 28 px) et les interfaces montrées dans
   des `.mock` blancs : check de PR, éditeur, message Slack. Les données sortent toujours du moteur
   (`deploy-story/fixture.ts`) ; seul le rendu change, le Markdown brut disparaît.
3. **Une bande navy** (`.band-navy`) au milieu de la page, pour « ce qu'il attrape » : huit cartes,
   chacune avec le point de contrôle qui voit la régression. Elle remplace la frise à points.
4. **La page s'ouvre sur un manifeste** (« You ship. Septune reads every page… ») et trois
   engagements dans un panneau ; elle se ferme sur le ciel du hero, cadré (`.cta-panel`).
5. Le mono ne sert plus qu'aux vraies sorties (chemin de fichier, code, URL saisie).
6. « Ne nous croyez pas sur parole » : trois liens posent la même question à ChatGPT, Claude et
   Perplexity. Aucune réponse n'est écrite par nous.

## Conséquences

- Le bleu n'est plus réservé au premier écran : il revient dans le panneau final, pour fermer.
- Les autres pages marketing adoptent le même système (`.sec`, `SectionHead`, `.panel`), en
  commençant par /pricing.
