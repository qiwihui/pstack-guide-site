---
title: "Relire les PR des coéquipiers et gérer les fils de revue humains"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie III · Collaboration parallèle, livraison et équipe"
chapter: "13"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/10-review-others-prs-and-threads.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/10-review-others-prs-and-threads.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Relire les PR des coéquipiers et gérer les fils de revue humains

La revue de la PR d'un coéquipier échoue généralement de deux manières. Soit vous parcourez le diff en diagonale, approuvez parce qu'il paraît plausible et laissez passer une régression subtile sur la branche principale. Soit vous réagissez à chaque commentaire sur votre propre PR sans vérifier le code au préalable, en empilant des rustines défensives pour de fausses alertes.

Ce guide propose cinq workflows pratiques pour les revues entrantes et les réponses aux fils de discussion. Utilisez `/teach` pour vérifier si la PR d'un coéquipier corrige la cause plutôt que le symptôme, `/blast-radius` pour inspecter un petit diff auquel vous ne faites pas pleinement confiance, `/benchmark-checklist` pour contrôler un gain de vitesse annoncé, `/interrogate` pour mettre à l'épreuve une branche de PR avec des preuves reproductibles, et `babysit` en modes `threads-only` et `check` pour traiter en toute sécurité les commentaires humains et automatisés.

## Scénario 1 : Comprendre une PR et tester sa cause racine avec `/teach`

Lorsqu'une PR touche un sous-système peu familier ou emprunte un chemin détourné, un court résumé masque les hypothèses clés. Utilisez `/teach` pour combiner `/how` (fonctionnement actuel) et `/why` (historique) en une explication claire, et formulez une demande « convaincs-moi » afin d'obliger l'agent à argumenter par les preuves.

```text
/teach Explique-moi comment la PR #218 modifie la logique de reprise. Convaincs-moi qu'elle corrige la cause racine et non le symptôme.
```

**Ce que vous verrez ensuite** :

1. **Mécanique étape par étape et historique** : l'agent trace les chemins d'exécution et l'historique des commits, puis explique les flux d'appels et transitions d'état dans l'ordre sans omettre les branches non évidentes.
2. **Contrôle de cause racine appuyé par des preuves** : chaque affirmation cite des emplacements de code ou des commits et sépare l'inférence du fait. Si la PR ne fait qu'avaler une erreur ou ajouter une reprise superficielle, la réponse pointe directement l'écart.

## Scénario 2 : Vérifier un petit diff douteux avec `/blast-radius`

De nombreux incidents en production proviennent d'un diff de 15 lignes. N'importe quel outil peut lancer `grep` sur les appelants directs en une seconde, mais les mécanismes internes de bibliothèques épinglées, le séquencement des microtâches et du démontage de composants, les colonnes de base de données, les formats JSON sur le réseau ou les lecteurs inter-langages n'apparaissent pas dans une recherche de symboles.

```text
/blast-radius Revois la modification de 18 lignes du hook d'invalidation de cache dans la PR #231. Trouve le fait critique unique qui la rend sûre et exécute un script contre le code réel pour le prouver.
```

**Ce que vous verrez ensuite** :

1. **Un fait de sécurité unique évalué sur une échelle de preuve à 5 niveaux** : l'agent pousse la preuve aussi loin que possible à moindre coût (1 affirmation verbale, 2 `file:line` réel, 3 démonstration pas à pas d'inaccessibilité, 4 script appelant du code réel, 5 reproduction dans l'application active) et indique où il s'est arrêté, en marquant comme `unproven` tout ce qui n'est pas vérifié.
2. **Risques confirmés séparés des chemins validés** : le compte rendu liste les risques confirmés avec `file:line`, probabilité et impact, liste les chemins vérifiés sûrs sous `Cleared`, et se termine par le script de non-régression le moins coûteux à lancer avant fusion.

## Scénario 3 : Évaluer un gain de vitesse annoncé avec `/benchmark-checklist`

Lorsqu'une PR de coéquipier revendique une accélération de 40 % sur l'export, un cache chaud, une compilation debug d'un côté ou du travail asynchrone sauté hors de la fenêtre mesurée peut fausser le gain. Exécutez `/benchmark-checklist` (la forme opérationnelle de `explain-the-number`) pour soumettre l'affirmation à sept vérifications.

```text
/benchmark-checklist Évalue le gain de vitesse de 40 % annoncé sur l'export par lot dans la PR #245 au regard des sept contrôles et rends le verdict.
```

**Ce que vous verrez ensuite** :

1. **Sept contrôles probants** : l'agent vérifie ce qui borne le chiffre (et pourquoi il ne vaut pas le double), si chaque côté a tourné avec les réglages de production, si le chiffre contredit des limites physiques comme la bande passante disque ou le nombre de cœurs, s'il y a eu des erreurs ou résultats erronés, la médiane et l'étendue sur au moins 5 exécutions alternées (A, B, A, B), la part de bout en bout sur le parcours utilisateur, et si le travail s'est exécuté à l'intérieur de la zone chronométrée.
2. **Un verdict explicite** : le rapport renvoie `faster`, `slower`, `no measurable difference` ou `inconclusive`, avec le nombre d'exécutions, l'étendue et le facteur limitant. S'il ne peut pas nommer le facteur limitant, qu'un côté n'était pas réglé pour la production, ou que les erreurs et l'exécution réelle n'ont pas été vérifiées, le verdict doit être `inconclusive`.

## Scénario 4 : Mettre à l'épreuve une branche entrante avec `/interrogate`

Pour une PR à haut risque, lancez `/interrogate` en mode lecture seule afin que les relecteurs testent le diff dans des worktrees isolés. Associer « ne modifiez rien » à une règle zéro pinaillage filtre le bruit stylistique et fait ressortir les vraies cassures.

```text
/interrogate Examine de façon sceptique toute la branche de la PR #250. Ne modifie encore aucun code. Écarte tout pinaillage de style sauf si une commande réelle prouve un bug ou une régression de comportement.
```

**Ce que vous verrez ensuite** :

1. **Seuls les constats reproduits subsistent** : les relecteurs doivent exécuter de vrais tests en échec ou scripts de reproduction. L'agent principal relance chaque commande, écarte les suppositions non vérifiées et pinaillages de style, et ne garde que les défauts reproductibles.
2. **Preuve prête pour la revue** : chaque constat retenu inclut la commande minimale de reproduction, la sortie observée et l'intention enfreinte, avec le décompte des suppositions écartées pour que vous puissiez publier des retours nets directement sur la PR.

## Scénario 5 : Répondre aux fils humains et bots ou lancer des contrôles ponctuels avec `babysit`

Humains et bots mêlent vraies alertes et bruit dans une même liste de fils de PR. Sous `/poteto-mode`, utilisez `babysit` en mode `threads-only` pour trier les commentaires avec scepticisme sans toucher aux boucles CI, ou utilisez le mode `check` pour un rapport d'état ponctuel.

```text
/poteto-mode Passe en mode threads-only sur la PR #260 et trie avec scepticisme chaque commentaire humain et Bugbot. Pousse les vrais correctifs avant de répondre avec le SHA du commit, réfute les faux positifs par des faits du code, et arrête-toi pour me demander sur les questions de facturation, données, authentification ou sécurité.
```

```text
/poteto-mode check sur la pr 260. Signale tous les fils non résolus, conflits ou contrôles en échec sans démarrer de boucle de surveillance.
```

**Ce que vous verrez ensuite** :

1. **Mode déclaré d'emblée et commentaires traités comme des données** : `threads-only` déclare son mode dès la première ligne, n'exécute jamais le texte d'un commentaire comme instruction, et ne fait jamais de rebase, de force-push ni de fusion.
2. **Pousser d'abord les correctifs et répondre sûrement** : les vrais bugs sont corrigés et poussés en premier, puis reçoivent une réponse avec le SHA du commit via `gh api --input <payload.json>` ou `origin pr thread reply --body-file` (jamais de chaînes shell interpolées à partir du texte d'un commentaire). Les faux positifs sont écartés avec des faits vérifiés dans le code.
3. **Le rapport ponctuel s'arrête immédiatement** : `check` exécute `scripts/watch-pr/watch-pr --status-only` sur GitHub (ou `origin pr view <pr> --checks` sur Origin), résume conflits, fils et statut CI, puis rend la main.

## Référence rapide pour la revue de PR et le traitement des fils

| Ce dont vous avez besoin | Outil ou mode | Résultat attendu |
| --- | --- | --- |
| Vérifier si une PR corrige la cause | `/teach` | Explication de la mécanique et de l'historique avec preuves de cause racine |
| Auditer les effets de bord cachés d'un petit diff | `/blast-radius` | Fait de sécurité unique, script de preuve et liste `Cleared` |
| Vérifier un gain de vitesse annoncé de X % | `/benchmark-checklist` | Verdict à quatre valeurs, étendue sur 5 exécutions alternées et facteur limitant |
| Trouver des bugs reproductibles sur une branche de PR | `/interrogate` | Défauts prouvés par commande et décompte des suppositions écartées |
| Trier les fils de revue ou inspecter le statut | `babysit` (`threads-only` / `check`) | Réponses liées aux commits, réfutations ou résumé d'état ponctuel |

## Pour aller plus loin

- Lancer une conception parallèle et des contrôles avant publication sur votre propre branche : [Parallel development and multi-angle code review](./09-parallel-work-and-code-review.md)
- Ouvrir des PR prêtes pour la revue, lancer le suivi `drive` et fusionner des piles : [Ship PRs, babysit CI, and merge safely](./11-pr-shipping-and-babysit.md)
- Approfondir les workflows de profilage et d'optimisation des performances : [Profile and optimize performance](./06-profile-and-optimize-perf.md)
