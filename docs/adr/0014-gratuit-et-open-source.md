# ADR 0014 : Septune devient gratuit et open source, sans service hébergé payant

- **Date** : 2026-12-26
- **Statut** : acceptée. Remplace l'ADR 0009 (positionnement) et rend caduque l'ADR 0013 (console
  d'exploitation), dont le code est retiré.
- **Origine** : Hugo, le 2026-12-26 : « notre produit est invendable. Cela devrait devenir un truc
  100 % gratuit, avec un repo GitHub public associé. Quelque chose qui ne me coûte rien et que les
  gens utilisent comme ils veulent. »

## Décision

1. **Un seul dépôt public, sous licence MIT** : `Barbudda/septune` porte le moteur, la CLI,
   l'Action GitHub, le serveur MCP et le site. L'ancien dépôt `rankforge-cli`, qui recevait une
   copie exportée de la CLI, s'archive avec un lien vers celui-ci.
2. **Plus rien ne tourne pour un utilisateur sur nos serveurs, hormis trois outils bornés** :
   l'audit public (3 pages), le vérificateur de noindex et le générateur de llms.txt, limités par
   adresse et par heure. Le serveur MCP hébergé reste fermé par défaut.
3. **Retirés** : comptes et Supabase, Stripe et précommandes, console `/admin`, chat et agents sur
   l'API Anthropic, GitHub App, connexion Search Console, e-mails Resend, cron de surveillance.
   L'historique git garde ce code (dernier commit avant le retrait : `9fdfd13`).
4. **La surveillance passe chez l'utilisateur** : une Action GitHub programmée lance
   `septune watch` contre une base de référence commitée dans son dépôt, et la notification
   d'échec de GitHub tient lieu d'alerte. Recette dans le README.
5. **Hébergement gratuit** : Vercel Hobby, permis dès que le projet n'est plus commercial.
   Seul coût restant possible : le nom de domaine.

## Pourquoi

Le service hébergé coûtait (Vercel Pro obligatoire pour un usage commercial, Supabase, Resend,
appels d'IA) sans client payant en vue. Le moteur déterministe est la partie qui a de la valeur, et
il tourne déjà sur la machine ou dans la CI de l'utilisateur : le donner ne coûte rien.

## Conséquences

- Le paquet npm `septune` doit être publié (jamais fait à ce jour) : sans lui, `npx septune` et
  l'Action échouent. La publication passe par le compte npm d'Hugo.
- Les pages légales ne décrivent plus que la visite du site et l'audit public.
- La mention légale publie encore l'adresse et le téléphone de la micro-entreprise : à revoir par
  Hugo, maintenant que le site ne vend plus rien.
