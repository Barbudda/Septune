---
name: token-economy
description: Économie de tokens du projet. À utiliser pour travailler efficacement (plan mode, /compact, sous-agents, sortie plafonnée) et pour générer/rafraîchir .claude/CODEMAP.md. Invoquer quand le contexte se remplit ou que l'archi change.
---

# Économie de tokens

Le contexte est la ressource rare. Applique :
1. **CODEMAP d'abord** : lis `.claude/CODEMAP.md` ; n'ouvre/grep le repo que si nécessaire.
2. **Plan mode** avant toute tâche multi-fichiers (plan court, puis exécuter).
3. **`/compact`** proactivement ; relance `/context` pour voir où partent les tokens.
4. **Sous-agents** pour l'investigation (contexte isolé) ; ne ramène que la conclusion.
5. **Sortie plafonnée** : plages de lignes précises, jamais de `cat`/logs entiers.
6. **Réponses concises** : pas de récap, pas de code recopié inutilement.

## Rafraîchir la CODEMAP
Quand l'architecture change : relis la structure et mets à jour `.claude/CODEMAP.md`
(chemin → rôle en une ligne) pour que les prochains tours lisent la carte au lieu de scanner.

## Chantier en sessions : « make it, upgrade it »
Leçon de Guéthary (2026-11-11) : chaque couloir refaisait toute la preuve (Lighthouse, trace fps CPU ×4,
cinq captures, curl, audit Impeccable, sous-agent motion-designer), le chef relisait les captures, et une
direction refusée par Hugo (rack détouré) avait déjà été vérifiée et polie. La même vérif payée 4 à 5 fois.
1. **Make it** : un couloir de construction s'arrête à build + typecheck + **une** capture desktop et
   **une** mobile, regardées une fois. Pas de Lighthouse, de trace perf, d'audit ni de sous-agent, sauf blocage.
2. **Montrer tôt** : la première capture d'une signature visuelle part chez Hugo avant tout polissage ;
   un refus ne coûte alors que le « make it ».
3. **Upgrade it** : **une seule** passe QA à la fin, sur tout le site (Sonnet medium) : Lighthouse, fps,
   mouvement réduit, `/bonds audit`, trois paliers. Elle ne rend que les échecs ; les corrections vont à
   une seule session.
4. **Chef** : ne revérifie pas ce qu'une session a vérifié ; lit le compte rendu (6 lignes) et une capture
   seulement quand Hugo doit trancher. Messages aux sessions en 5 lignes max.
5. **Modèle selon le risque** : Opus là où le goût décide (DA, signature) ; Sonnet low/medium ailleurs ;
   effort high = exception justifiée.
6. **Un correctif, un endroit** : un bug dans un fichier partagé se corrige une fois par le chef, les
   couloirs sont prévenus en une ligne.
7. **Briefs** : renvoyer aux fichiers, ne jamais recopier leur contenu ; « fini quand » en 3 points max.
8. **Chef qui corrige lui-même** (leçon de Chomper, 2026-11-11) : une mesure par page touchée, pas trois ;
   pas de mesure « avant » sur les pages non touchées ; un doute d'environnement (panneau navigateur
   masqué, port pris) se note en une ligne et ne s'enquête pas. Preuve = build + un contrôle ciblé, en fin
   de lot.
