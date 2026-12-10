# ADR 0010 : mesure d'audience par Vercel Web Analytics

- **Date** : 2026-12-10
- **Statut** : acceptée (choix délégué par Hugo le 2026-12-10, « fais les choix techniques »)
- **Origine** : brief `docs/brief/copy-et-autonomie-2026-12-09.md`, chantier C (« bloquant pour apprendre »).

## Contexte

Aucune mesure d'audience avant toute campagne : impossible de savoir si le nouveau hero ou « Reserve »
change quoi que ce soit. Contraintes du projet : pas de cookie (donc pas de bandeau de consentement),
politique de confidentialité à jour, aucune inscription ni achat sans Hugo, pas de dépendance native.

Options pesées :

- **Plausible** : sans cookie, mais payant et nouveau sous-traitant (achat à valider).
- **Umami auto-hébergé** : gratuit, mais une base de plus à héberger et surveiller.
- **Cloudflare Web Analytics** : gratuit, sans cookie, mais compte Cloudflare et nouveau sous-traitant.
- **Vercel Web Analytics** : sans cookie (empreinte de requête remise à zéro toutes les 24 h, d'après
  vercel.com/docs/analytics/privacy-policy, lu le 2026-12-10), hébergé par Vercel qui sert déjà le site.

## Décision

Vercel Web Analytics (`@vercel/analytics`, composant `src/components/site-analytics.tsx`, monté dans le
layout racine). Avant l'envoi, `beforeSend` ne garde que le chemin et les paramètres `utm_*` : `/audit?url=…`
porte le site saisi par le visiteur, et un lien de connexion peut porter un jeton.

La politique de confidentialité gagne une section « Audience measurement » qui liste les données
envoyées, telles que la doc Vercel les décrit.

## Conséquences

- Aucun sous-traitant ajouté, aucun bandeau. Le paquet a été installé avec `--legacy-peer-deps` (conflit de
  peers préexistant, `@remix-run/react` en peer optionnel).
- **À faire par Hugo** : activer Web Analytics dans le tableau de bord Vercel du projet (onglet Analytics,
  « Enable »). Sans ça, le script répond 404 en production et rien n'est compté, sans erreur visible.
- Les événements personnalisés (`track()`, par exemple « audit lancé », « réservation ») dépendent de l'offre
  Vercel du compte : non vérifié, donc pas branchés. À ajouter une fois l'offre confirmée.
- Le quota d'événements gratuit dépend aussi de l'offre : à surveiller dans le tableau de bord.
