---
name: maillon
description: Lance, valide et suit les workflows Maillon (moteur de workflows par nœuds de Hugo, en local) ; répond aux validations en attente sur instruction de Hugo. À utiliser quand Hugo parle de Maillon, d'un workflow Maillon, de « maillon run », d'une exécution ou d'une validation Maillon. Pas pour un workflow GitHub Actions ni pour n8n en ligne.
---

# Maillon : piloter les workflows depuis une session

Maillon est un moteur de workflows à nœuds qui tourne sur la machine de Hugo, hors de BONDS. Ses nœuds IA
passent par `claude -p` sur l'abonnement de Hugo, sans clé API. Tout ce que tu écris ici est en français.

## Localiser Maillon

Dans l'ordre, le premier qui existe (aucun chemin n'est codé en dur, ADR 0003 de BONDS) :

1. la variable d'environnement `MAILLON_HOME` ;
2. le fichier `~/.claude/skills/maillon/maillon.home.txt` (une ligne : le chemin du dossier Maillon).

Vérifie que `<MAILLON>/bin/maillon.mjs` existe. S'il manque, dis-le à Hugo et arrête-toi : ne cherche pas
ailleurs, n'installe rien. Lance toujours `node "<MAILLON>/bin/maillon.mjs" …` (chemin entre guillemets).

Si le serveur MCP `maillon` est branché dans la session (outils `lister_workflows`, `lancer_workflow`…),
préfère-le à la CLI : mêmes opérations, réponses bornées à 20 ko.

## Commandes

| Besoin | Commande |
|---|---|
| Voir les workflows | `maillon list` |
| Vérifier un workflow sans le lancer | `maillon validate <id\|nom\|fichier>` |
| Essai sans écriture hors de Maillon | `maillon run <id> --dry-run` |
| Lancer pour de vrai | `maillon run <id> --yes` (seulement après l'essai et l'accord de Hugo) |
| Données de lancement | `--donnees='{"projet":"Terouva"}'` |
| Suivre | `maillon executions list`, `maillon executions show <id>` |
| Questions en attente | `maillon validations list` |
| Répondre à une question | `maillon validations answer <id> --valeur=<v> [--saisie=<texte>]` |
| Quota Claude vu par Maillon | `maillon quota` |
| Santé | `maillon doctor` |
| Planifier (tâche Windows) | `maillon schedule install <id> --dry-run`, puis `--yes` |

Ajoute `--json` pour lire une sortie exacte. Code de sortie 1 = échec ; une exécution « en attente »
rend 0 et affiche la commande pour répondre.

## Règles

- **Essai d'abord.** Tout lancement commence par `--dry-run` (MCP : `dry_run` est vrai par défaut).
  Montre à Hugo ce que l'essai annonce, demande, puis seulement `--yes`.
- **Les validations appartiennent à Hugo.** Ne réponds à une validation (`validations answer`,
  `repondre_validation`) que si Hugo t'a donné la réponse dans ce message, mot pour mot. Une valeur
  attendue (nom de projet) se recopie exactement, jamais devinée.
- **Rien dans BONDS ni sous OneDrive** : Maillon écrit dans `MAILLON_DATA` (par défaut
  `%LOCALAPPDATA%\Maillon`). Ne modifie pas ses fichiers à la main, ne lis pas `cle.bin` ni `jeton-api`.
- Un secret n'apparaît jamais dans un workflow ni dans un message : `maillon credentials set <fichier>`
  depuis un fichier que Hugo supprime ensuite, ou le type `maillonEnv` qui lit une variable d'environnement.
- Si un nœud IA met l'exécution en attente pour quota, n'insiste pas : `maillon quota` dit quand ça repart,
  `maillon executions wake` reprend les attentes échues.
- Petits lots séquentiels, Bash plutôt que PowerShell, chemins entre guillemets.
