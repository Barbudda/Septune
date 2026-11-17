# ADR 0009 : Septune se vend comme la garde du déploiement, la surveillance en filet

- **Date** : 2026-11-17
- **Statut** : proposée (à valider par Hugo)
- **Origine** : audit produit et concurrentiel du 2026-11-17 (prompt « Master prompt Septune »).

## Contexte

L'audit a comparé Septune à SEORadar, Little Warden, Conductor (ContentKing), Lumar Protect, Sitebulb,
Screaming Frog, SEOTesting et Ahrefs Always-on Audit (sources : pages tarifs des éditeurs, consultées le
2026-11-17 ; le prix de Lumar n'est pas publié et n'est donc jamais cité).

Faits retenus :

- La surveillance de production seule est encombrée et peu chère : Little Warden dès 24,99 £/mois,
  Ahrefs Always-on Audit dans ses forfaits.
- Le contrôle **avant** déploiement existe chez Lumar Protect (sur devis, grands comptes) et chez SEORadar
  (comparaison staging/production sur le forfait Max à 999 $/mois). Aucun outil trouvé ne fait échouer
  une pull request à un prix de développeur.
- Le code de Septune fait déjà ce que la page promet : CLI, Action, MCP, contrats `septune.yml`,
  surveillance avec alertes e-mail/Slack/Discord/webhook. Ce qui n'existe pas : regroupement par client,
  rapports partagés en ligne, sièges d'équipe, connexion Search Console exposée dans l'app, ouverture de
  PR (simulée dans l'app).

## Décision

1. **Positionnement** : « la pull request qui ferait sortir des pages de Google échoue, puis la production
   est surveillée ». Le contrôle de PR est le différenciateur, la surveillance est ce qui se paie.
2. **Segment principal** : équipes de développement qui déploient souvent (Next.js, Nuxt, Astro, SvelteKit,
   Vite, avec des previews). **Segment secondaire** : freelances et petites agences, servis par Studio, avec
   la liste honnête de ce qui manque encore.
3. **Pas de pivot vers l'IA** (cohérent avec l'ADR 0002) ni vers le multi-framework comme argument : le
   support des frameworks est un prérequis, pas une raison d'acheter.
4. **Accueil** : la zone d'impact, qui répétait les cinq étapes, devient le problème raconté par incidents
   sur le trajet éditeur → PR → production (`lib/seo/regressions.ts`, source partagée avec /pricing). Une
   section « Why Septune » compare les familles d'outils et nomme les deux publics.

## Conséquences

- Hero, galaxie et palette inchangés (ADR 0008) : le message du hero correspondait déjà au positionnement.
- Toute nouvelle ligne de comparaison doit citer une source éditeur datée.
- Feuille de route qui en découle :
  - **P0 lancement** : ouvrir la facturation Pro (`NEXT_PUBLIC_RANKFORGE_BILLING=open`) dès que Stripe est
    prêt en production ; vérifier `RESEND_API_KEY`, `CRON_SECRET`, `CRUX_API_KEY` en production (sans eux,
    alertes e-mail et Core Web Vitals sont muettes) ; aligner `action.yml` de ce dépôt (encore
    « RankForge », `npx rankforge-cli`, 24 pages) sur l'Action publique ou le retirer ; masquer ou étiqueter
    le flux « Pull requests (simulated) » de l'app.
  - **P1 différenciation** : lien de rapport partageable (le premier manque d'une agence), regroupement des
    sites par client, bouton de connexion Search Console dans l'app (le backend existe).
  - **P2** : rapports planifiés en marque blanche, sièges d'équipe, GitHub App qui ouvre de vraies PR.
  - **Acquisition** : mesurer avant d'optimiser. Aucun outil d'analytique n'est installé ; en ajouter un
    sans cookie (et la mention dans la politique de confidentialité) avant toute campagne.
