# Brief : texte du site et autonomie commerciale de Septune

- **Date** : 2026-12-09
- **Origine** : discussion avec le conseiller (lecture seule). Aucun code n'a été touché, rien n'est commité.
- **Sources** : texte en ligne de www.septune.dev et /pricing lu le 2026-12-09 ; passation du vault
  (`02 - État & Roadmap.md`) ; ADR 0009 ; prix concurrents revérifiés le 2026-12-10.
- **Statut** : propositions. Hugo valide avant toute modification du site.

## 1. Où en est le produit

Utilisable aujourd'hui : CLI, MCP local, contrats `septune.yml`, audit public 3 pages, comptes Supabase,
monitoring avec alertes (e-mail, Slack, Discord, webhook). Stripe est codé mais éteint.
Simulé : l'ouverture de PR dans l'app. Partiel : Search Console (backend sans bouton), MCP hébergé (fermé
sans variable d'env). Absent : regroupement par client, rapport partageable, sièges, analytics.

**Aucun abonnement ni API Claude requis** : le cœur est déterministe. Un LLM n'aurait de sens que pour un
« fix » assisté futur (ADR 0002 : pas de pivot IA).

## 2. Ce qu'il reste pour être autonome et vendable

Bloquant pour encaisser :
1. Vérifier en production `RESEND_API_KEY`, `CRON_SECRET`, `CRUX_API_KEY` (sans eux : alertes e-mail et Core
   Web Vitals muettes, sans erreur visible).
2. Passer Stripe en production et ouvrir `NEXT_PUBLIC_RANKFORGE_BILLING=open`. Le site dit « Pre-order » et
   « Pro and Studio open soon » : à remplacer le jour de l'ouverture.
3. Masquer ou étiqueter l'écran « Pull requests (simulated) » (promesse trompeuse tant que la GitHub App n'existe pas).
4. Aligner `action.yml` du dépôt (« RankForge », `npx rankforge-cli`, 24 pages) sur l'Action publique, ou le retirer.

Bloquant pour apprendre :
5. Analytics sans cookie + mention dans la politique de confidentialité, avant toute campagne.

À vérifier (je ne l'ai pas contrôlé) : CGU et politique de confidentialité en ligne, adresse de support,
e-mail transactionnel de bienvenue, parcours d'annulation, facture Stripe conforme.

Différenciation ensuite (P1) : lien de rapport partageable, sites regroupés par client, bouton « Connecter
Search Console ». P2 : rapports en marque blanche, sièges, GitHub App qui ouvre de vraies PR.

## 3. Analyse du texte actuel

**Ce qui marche, à garder**
- H1 « Ship fast. Stay indexed. » : court, rythmé, promet un bénéfice.
- « Rankings fade slowly. Pages vanish overnight. » : le meilleur ressort émotionnel du site (la perte brutale).
- « If Googlebot can't reach it, it doesn't exist. » et « Free to audit. Paid to keep watch. » : nets.
- Honnêteté sur ce qui manque (Search Console, white-label, sièges) : rare et crédible, à conserver.

**Ce qui est faible**
- La balise title « automated technical SEO checks for every deploy » décrit une catégorie, pas un risque.
- Le sous-titre empile trois verbes abstraits (« crawls like Google, blocks, watches ») sans scène concrète.
- Les H3 (« Your pages stay in Google. », « You hear about it before your users do. ») sont des bénéfices
  génériques que n'importe quel outil pourrait écrire. « Your code stays yours. » est obscur : de quoi s'agit-il ?
- Le hero n'a aucun incident précis. La peur (le Vendredi soir, le lundi à plat) est sous-exploitée alors que
  c'est le moteur d'achat d'un garde-fou.
- « 69 checks » dans le menu : un chiffre nu (règle du projet : un chiffre doit être suivi de sa phrase).
- /pricing avance six limites de pages différentes (3, 24, 25, 500, 100, 250). Exact, mais l'utilisateur
  retient « combien de pages je peux auditer ? » et n'a pas de réponse en une ligne.
- CTA « pre-order pro » : « pre-order » évoque un produit physique ; frein et flou sur ce qu'on achète.
- « Fixes take minutes, not an afternoon » : affirmation de vitesse sans preuve visible.

## 4. Hooks proposés (à valider, texte du site en anglais)

Règle : ne promettre que ce que le code détecte, au bon point de contrôle (`src/lib/seo/regressions.ts`).
La PR attrape un noindex de template ou une canonical perdue. Un en-tête CDN, un robots.txt en 500 ou un
404 ne se voient qu'en **production**. Pas de « ce n'est pas X, c'est Y », pas de tiret cadratin, pas d'emoji.

**Hero recommandé**
- H1 (garder) : « Ship fast. Stay indexed. »
- Sous-titre : « One template change can put noindex on your pricing page. Septune fails that pull request,
  then keeps checking production every day. » (« every day » : plans payants ; Free = hebdomadaire, à préciser à côté)
- CTA : « Check my site », sous le champ : « 3 pages, no signup ».

**H1 de remplacement à tester** : « The deploy that deindexes you should never merge. »

**Titres d'incident** (section « The problem » et H3), tirés de la liste réelle :
- « A template change sets noindex on /pricing. The check fails before the merge. »
- « A refactor drops the canonical from 40 pages. You see it in the pull request. »
- « A CDN rule noindexes every page. You hear about it at the next check. »
- « robots.txt answers 500 and Google stops crawling. Septune is watching production. »
Les incidents sont des scénarios illustratifs : ne jamais les présenter comme des cas clients.

**Autres**
- « Your code stays yours. » : dire ce que ça recouvre (audits en local) ou supprimer.
- « Pre-order Pro » → « Reserve Pro, €19/month » + « Nothing is charged before you check out. »
- /pricing, première ligne : « Audit up to 500 pages free from your machine. Paid plans watch your live sites every day. »

## 5. Concurrence (revérifiée le 2026-12-10, pages éditeurs)

| Outil | Prix d'entrée | Contrôle avant déploiement |
|---|---|---|
| [Little Warden](https://littlewarden.com/pricing) | 34,99 £/mois | non (appel API après mise en ligne) |
| [SEORadar](https://seoradar.com/pricing/) | 199 $/mois | staging vs production sur l'offre à 999 $ |
| [Lumar Protect](https://www.lumar.io/platform/protect/) | sur devis | oui, CI/CD |
| [Conductor](https://www.contentkingapp.com/support/staging-and-testing-environments/) | non publié | staging ; CI non vérifié |
| [Ahrefs](https://ahrefs.com/pricing) | 119 € (Lite, avec Always-on) | pas de CI/PR vu |
| [Sitebulb Cloud](https://sitebulb.com/pricing/) | dès 95 £/mois | crawl de staging ; CI non vérifié |
| [Screaming Frog](https://www.screamingfrog.co.uk/seo-spider/pricing/) | 245 €/an (extrait de recherche) | CLI scriptable, pas clé en main |

**Changement important** : de petits outils font aujourd'hui échouer des PR sur des régressions SEO, parfois
gratuitement : [sitemend](https://github.com/SurendharVr/sitemend), [SEOCode](https://github.com/marketplace/seoguard)
(12 installations), [Seolyticize](https://seolyticize.com/), [Relay](https://github.com/PlaybookMediaLLC/relay-seo-check).
Maturité et date de sortie non vérifiées. La phrase de l'ADR 0009 « aucun outil trouvé ne fait échouer une PR à un
prix de développeur » **n'est plus vraie** : à corriger dans l'ADR et dans la section « Why Septune » du site.

**En ligne, à corriger** : `src/app/(marketing)/page.tsx` ligne 83 affirme « Nobody runs a full crawl on every
pull request. » Lumar Protect et les outils ci-dessus rendent cette phrase indéfendable.

Différenciation défendable (avis, à confronter à ces outils) : la PR **et** la surveillance de production dans le
même produit, avec alertes, historique et contrats `septune.yml`.

## 6. Chantiers à confier aux sessions

- **A. Clés et facturation** (technique) : points 1 à 4 de la section 2. Preuve : alerte e-mail reçue en prod, paiement test Stripe.
- **B. Réécriture du texte** (rédaction) : hero, titres de section, CTA, /pricing selon sections 3 et 4,
  avec la skill `copywriting` puis `hermes-humanizer`. Garder le ton, ne rien inventer. Capture avant/après.
- **C. Analytics sans cookie** : choix de l'outil, intégration, mise à jour de la politique de confidentialité.
- **D. P1 différenciation** : lien de rapport partageable en premier (premier manque des agences).

- **E. Positionnement** : essayer sitemend et Seolyticize sur un dépôt test, puis corriger l'ADR 0009 et « Why Septune ».

Ordre conseillé : E (court, il conditionne B), A, puis B en parallèle de C, puis D.
