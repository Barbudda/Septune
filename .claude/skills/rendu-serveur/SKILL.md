---
name: rendu-serveur
description: "Garantir qu'un site rend son contenu côté serveur, et le prouver. À utiliser au démarrage d'un projet web, avant de choisir un framework ou d'écrire une page, et à chaque fois qu'une page affiche son contenu après coup, qu'un robot ne voit rien, ou qu'une citation par un moteur de réponse manque. Couvre le choix de rendu page par page, la frontière client, la vérification sans JavaScript, et les pièges qui annulent le rendu serveur sans prévenir."
version: 1.0.0
license: MIT
metadata:
  auteur: BONDS
  tags: ssr rendu-serveur seo next astro performance
---

# Rendu serveur

Une page rendue côté client arrive vide puis se remplit. Un navigateur attend, un robot souvent
pas. Google exécute le JavaScript, mais dans une seconde vague de traitement, avec du retard et
sans garantie ; **GPTBot, ClaudeBot, PerplexityBot et les autres moteurs de réponse ne l'exécutent
pas du tout**. Un site dont le contenu n'existe qu'après l'hydratation est invisible pour eux, quel
que soit le travail de référencement fait par ailleurs.

C'est la décision la plus structurante d'un projet, et la plus coûteuse à prendre en retard :
elle se prend avant la première page.

## La règle par défaut

**Tout rend côté serveur. Le client est une exception, nommée et justifiée.**

Concrètement, pour chaque page, choisir dans cet ordre et s'arrêter au premier qui convient :

| Rendu | Quand | Coût |
|---|---|---|
| **Statique** à la construction | le contenu ne dépend ni de l'utilisateur ni de l'instant : accueil, guides, pages légales, articles | le moins cher, le plus rapide, le plus robuste |
| **Serveur à la demande** | le contenu dépend de la requête : résultats filtrés, page personnalisée, données fraîches | un appel serveur par visite |
| **Serveur puis flux** | une partie est lente (appel externe, calcul) : le reste de la page part tout de suite | la complexité d'un `Suspense` bien posé |
| **Client** | l'état n'a de sens que dans le navigateur : éditeur, carte interactive, lecteur, formulaire vivant | invisible pour un robot, à ne jamais mettre autour du contenu |

Le réflexe à corriger : rendre une page entière côté client **parce qu'un seul bouton a besoin
d'un état**. On descend la frontière jusqu'au bouton.

## Next.js App Router

Le défaut du App Router est déjà le bon : un composant est serveur tant que personne n'écrit
`"use client"`. Les règles qui comptent :

- **`"use client"` se pose le plus bas possible.** Sur la feuille, pas sur la page. Tout ce qui
  est importé sous cette directive bascule avec elle, y compris le contenu rédactionnel.
- **Un composant client peut recevoir des enfants serveur.** C'est la sortie de secours quand un
  conteneur a besoin d'état mais pas son contenu :

```tsx
// Accordion.tsx — client, parce qu'il ouvre et ferme
"use client";
export function Accordion({ titre, children }: { titre: string; children: React.ReactNode }) { … }

// page.tsx — serveur : la réponse reste dans le HTML
<Accordion titre="Quel est le délai de préavis ?">
  <ReponseRedigeeCoteServeur />
</Accordion>
```

- **Les données se lisent dans le composant serveur**, avec `await`, pas dans un `useEffect`. Un
  `useEffect` qui appelle une API est un contenu que personne d'autre que le navigateur ne verra.
- **`generateMetadata`** pour les titres, descriptions et images sociales : les métadonnées
  posées par du JavaScript client n'existent pas pour un robot.
- **Ce qui force le rendu dynamique sans le dire** : lire `cookies()`, `headers()` ou
  `searchParams` dans une page la retire du rendu statique. C'est parfois voulu, souvent subi.
  Le vérifier à la construction : la sortie de `next build` marque chaque route en statique ou
  en dynamique, et c'est la seule source de vérité.

## Astro

`output: "static"` par défaut, les îlots pour l'interactif, `client:visible` plutôt que
`client:load` quand l'élément est sous le pli. C'est le choix le plus sûr pour un site de contenu,
et le plus difficile à abîmer par accident.

## Les quatre pièges qui annulent le rendu serveur

1. **La révélation au défilement.** Un bloc en `opacity: 0` qui n'apparaît qu'au défilement est
   bien dans le HTML, mais il sort blanc à l'impression, dans un export PDF et dans toute capture
   non défilante. Prévoir `@media print` et `prefers-reduced-motion` (retour R101 côté Terouva).
2. **La bannière de consentement qui masque tout.** Un voile qui empêche le rendu du contenu tant
   qu'on n'a pas cliqué cache la page aux robots comme aux humains pressés.
3. **Le contenu dans un composant client « pour la commodité ».** Une FAQ dépliante dont les
   réponses vivent dans l'état React : le balisage `FAQPage` déclare alors des réponses que la
   page n'affiche pas, et c'est un signalement en audit.
4. **Les polices et les images qui décalent la page.** Le HTML arrive au bon moment, mais le CLS
   le gâche. `font-display: swap`, dimensions explicites sur les images, et une mesure.

## La vérification, qui vaut mieux qu'une intention

Trois contrôles, dans l'ordre, et aucun ne demande d'outil payant :

```bash
# 1. Ce que voit un robot : le HTML brut, sans exécuter une ligne de JavaScript.
curl -s https://exemple.fr | grep -c "une phrase du corps de la page"
#    0 veut dire que le contenu n'est pas dans le HTML.

# 2. Ce que voit un robot de moteur de réponse, qui s'annonce comme tel.
curl -s -A "GPTBot" https://exemple.fr | wc -c

# 3. La page sans JavaScript, dans un vrai navigateur.
#    Avec le MCP Playwright : désactiver le script, charger, capturer.
```

Et sur un projet équipé par BONDS, le MCP Septune le fait en une fois : `audit_site` marque les
pages dont le contenu n'apparaît qu'après exécution, et `geo_audit` dit quels robots de moteurs
de réponse `robots.txt` laisse entrer.

**Le critère de fin** : une phrase prise au milieu de chaque page importante se retrouve dans le
HTML brut. Si elle n'y est pas, la page n'est pas rendue côté serveur, quoi qu'en dise le
framework.

## Ce qui ne relève pas de ce skill

Le choix du framework, le maillage interne, les données structurées et les requêtes cibles vivent
ailleurs : `seo-technique`, `ai-seo`, `septune-audit`, `recherche-mots-cles`. Ce skill ne traite
que d'une chose : le contenu est-il dans le HTML, et comment le prouver.
