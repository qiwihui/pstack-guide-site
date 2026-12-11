---
title: "Développement parallèle et revue de code multi-angles"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie III · Collaboration parallèle, livraison et équipe"
chapter: "12"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/09-parallel-work-and-code-review.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/09-parallel-work-and-code-review.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Développement parallèle et revue de code multi-angles

Lorsqu'une seule IA écrit du code selon un unique axe de réflexion, elle choisit souvent la mauvaise structure dès la première étape ou corrige une erreur immédiate tout en manquant des effets de bord en aval. Répartir le travail entre des agents indépendants exécutés en parallèle révèle plus tôt les angles morts de conception.

Ce guide porte sur la conception parallèle et l'auto-revue avant livraison sur votre propre branche, en couvrant six outils `pstack`. Utilisez `/arena` pour mettre en concurrence des implémentations et en fusionner le meilleur, `/swarm` pour exécuter des contrôles par lots en parallèle, et `/interrogate` pour une revue contradictoire fondée uniquement sur des preuves. Utilisez `/blast-radius` pour vérifier les frontières d'impact cachées, `/no-comments` avec `comment-sicko` pour supprimer les commentaires qui masquent un mauvais code, et `/typescript-best-practices` pour resserrer les contraintes de typage. Pour relire la PR d'un coéquipier ou traiter des fils de revue externes, consultez [Review teammates' PRs and handle human review threads](./10-review-others-prs-and-threads.md).

## Scénario 1 : Mettre en concurrence des implémentations et fusionner le meilleur (`/arena`)

Lorsqu'un module n'admet pas de solution standard unique, comme la refactorisation d'un middleware d'authentification ou la conception d'une file de reprise de tâches, `/arena` offre une voie plus sûre qu'une passe de génération unique. Il définit d'abord une **grille d'évaluation** (rubric), soit un petit ensemble de critères d'acceptation notés objectivement. Plusieurs modèles implémentent ensuite le changement indépendamment dans des espaces de travail isolés, puis un juge inter-modèles note chaque candidat selon cette grille. Enfin, l'agent principal choisit la branche de base la plus claire et y greffe à la main les bonnes idées des autres candidats.

```text
/arena Conçois une couche de validation d'idempotence pour le flux de remboursement de commande. Elle doit gérer la déduplication concurrente et les callbacks de paiement hors ordre, et inclure des tests unitaires autonomes. Chaque candidat doit d'abord exposer ses compromis de conception, puis noter et fusionner selon l'extensibilité et la clarté des frontières.
```

**Ce que vous verrez ensuite** :

1. **Définir la grille et isoler les espaces de travail** : l'agent liste 3 à 6 critères notables et applique `separate-before-serializing-shared-state`, attribuant à chaque candidat son propre worktree Git ou répertoire de sortie afin que les éditions n'écrasent pas d'état partagé.
2. **Implémenter en parallèle et noter de façon croisée** : les agents candidats démarrent simultanément et consignent les approches alternatives qu'ils ont écartées. Une fois terminés, des agents juges en lecture seule notent chaque point de la grille et recommandent une branche de base.
3. **Greffer le meilleur et vérifier** : l'agent principal lit chaque branche, choisit la plus simple à maintenir et y copie manuellement une ou deux idées fortes issues des autres candidats. Si les candidats convergent largement, il adopte directement le consensus. S'ils divergent trop fortement, il resserre les exigences et relance. Il termine en exécutant les tests sur le code final.

## Scénario 2 : Découper la couverture et exécuter des tâches par lots en parallèle (`/swarm`)

`/arena` répond à la question de savoir qui écrit le mieux une tâche donnée. `/swarm` traite les cas où de nombreux contrôles similaires ou sous-tâches indépendantes prennent trop de temps dans un seul fil. Vous pouvez découper le travail en fragments disjoints, par exemple par répertoire ou point de terminaison, ou faire concourir plusieurs agents selon une règle de sélection fixée à l'avance telle que `first pass`, `rank all` ou `best-of`.

L'exécution concurrente suit également `separate-before-serializing-shared-state`. Donnez à chaque travailleur son propre fichier, sa propre branche ou son propre répertoire de résultats, et ne fusionnez qu'à la lecture des sorties. Ne sérialisez structurellement l'accès (via un fichier verrou, un écrivain unique ou des phases séquentielles) que lorsqu'une cible d'écriture partagée est un véritable invariant, jamais en vous reposant sur des instructions dans le prompt.

```text
/swarm Vérifie si les 12 points de terminaison d'administration sous src/api/ au commit 8f3a21c appliquent la validation du rôle admin et les limites de pagination. Découpe le travail en 4 fragments de modules en parallèle, et joins une commande de reproduction et la réponse pour chaque défaut trouvé.
```

**Ce que vous verrez ensuite** :

1. **Verrouiller le périmètre et l'ancre de commit** : l'agent fixe les conditions d'achèvement et les règles de regroupement. Lorsqu'une tâche implique une vérification ou une mesure de performance, le prompt consigne le SHA exact du commit Git et les règles d'échantillonnage.
2. **Rendre compte indépendamment** : chaque sous-agent ne renvoie qu'un statut `PASS`, `ISSUES` ou `BLOCKED` accompagné de preuves d'exécution. Lorsqu'il détecte des problèmes, il liste chaque défaut prouvable.
3. **Agréger dans un tableau récapitulatif** : tout résultat auquel manque le SHA du commit ou le périmètre de mesure est renvoyé pour une relance unique. Si ces détails manquent encore, l'agent principal le consigne comme un écart de contrôle plutôt que comme un succès, puis produit un tableau récapitulatif et une liste des anomalies sur une ligne.

## Scénario 3 : Chasse aux bugs contradictoire et analyse d'impact (`/interrogate` et `/blast-radius`)

Avant de fusionner une PR, du code qui « a l'air correct » cache souvent des défauts subtils. `pstack` divise l'auto-revue approfondie avant publication en deux étapes :

- **`/interrogate` (revue contradictoire)** : l'agent reformule d'abord l'intention du changement avec `/in-your-own-words`, puis copie les diffs de branche et les modifications non commitées dans des worktrees séparés. Les agents relecteurs doivent exécuter de vrais tests ou scripts de reproduction pour prouver qu'un défaut brise le comportement attendu. Les remarques de style et suppositions non vérifiées sont écartées.
- **`/blast-radius` (analyse d'impact)** : ce contrôle traque les cassures que `grep` ne peut pas trouver, comme le comportement interne d'une dépendance sous versions épinglées, le séquencement de microtâches asynchrones et de démontage de composants, les colonnes de base de données, les formats réseau JSON ou les lectures et écritures inter-langages. Il identifie le fait critique unique qui garantit la sûreté du changement et exécute un script contre le code réel pour le vérifier.

```text
/interrogate Revois les changements de callback de paiement sur la branche courante par rapport à main, et ne conserve que les défauts reproduits par une commande réelle. Exécute ensuite /blast-radius pour vérifier si les formats de sérialisation et les reprises asynchrones affectent les tâches de réconciliation en aval.
```

**Ce que vous verrez ensuite** :

1. **Ne garder que les preuves reproduites** : `/interrogate` relance chaque commande de reproduction, ne conserve que les constats reproductibles qui violent l'intention, fusionne les constats partageant une même cause racine et indique combien d'hypothèses ont été écartées. Si rien ne casse, il rapporte l'absence de constat vérifié et laisse le code intact.
2. **Remplacer les garanties verbales par des contrôles en direct** : `/blast-radius` précise jusqu'où il a prouvé le fait de sécurité critique (d'une simple affirmation verbale ou ligne de fichier jusqu'à l'exécution d'un script ou la reproduction dans l'application active), sépare les risques confirmés des contrôles validés et joint le script de non-régression le moins coûteux à lancer avant la fusion. Pour les changements étendus, il exécute `/arena` sur plusieurs modèles.

## Scénario 4 : Supprimer les commentaires parasites et resserrer les types TypeScript

Le code généré par IA laisse souvent une narration du processus, du code mort commenté ou des directives `eslint-disable` et `@ts-ignore` qui masquent de vraies erreurs. Lorsque vous exécutez `/no-comments`, le sous-agent `comment-sicko` analyse les fichiers modifiés ou le diff par rapport à `main` et n'autorise que cinq catégories de commentaires : les en-têtes de licence, les particularités de dépendances externes confirmées via `/why` ou le contexte environnant, `// prettier-ignore` ou les directives purement de formatage, la documentation d'API publique, et les liens vers des tickets ou RFC. Il supprime tout le reste et signale les mauvais contournements par `MUST KILL`.

L'agent principal audite le rapport et bloque les éditions hors périmètre. Si une refactorisation structurelle est nécessaire, il appelle d'abord `/architect` et corrige la cause racine. Lorsqu'il rencontre un commentaire de contrainte du type « ne pas supprimer », il propose d'abord d'encoder la règle dans les types, les tests ou la CI, et ne supprime le commentaire qu'après votre confirmation que le code est intégré.

Pour les fichiers `.ts` et `.tsx`, associez cela à `/typescript-best-practices` afin de détecter les erreurs à la compilation :

- **Unions discriminées** : distinguez les états avec une étiquette `kind` et ajoutez `const _exhaustive: never = x;` dans la branche `default` du `switch` pour que les cas manquants échouent à la compilation.
- **Validation aux frontières** : traitez les entrées externes comme `unknown` et analysez-les au point d'entrée avec une bibliothèque de schémas (telle que `z.infer`) vers des types métier ou des types marqués (branded types), en gardant `any`, `Record<string, unknown>` et les conversions `as` hors des modules internes.
- **Formes valides et tests réels** : utilisez `[T, ...T[]]` pour les tableaux non vides, privilégiez les paramètres objets hors des chemins critiques et remplacez les mocks lourds et `console.log` par des tests réels et des journaux structurés. Pour la liste complète des 16 règles TypeScript, consultez [Specialized reference and glossary](../reference/04-specialized-reference-and-glossary.md).

```text
/no-comments Vérifie les commentaires nouvellement ajoutés et les suppressions de lint sur cette branche. Après le nettoyage, audite les définitions de types dans src/billing/ avec /typescript-best-practices pour supprimer any et les casts as inutiles.
```

**Ce que vous verrez ensuite** :

1. **Éliminer le bruit avant de corriger les causes racines** : `comment-sicko` supprime uniquement les commentaires parasites et marque les contournements `MUST KILL` sans modifier la logique métier. L'agent principal relit le rapport, applique les correctifs minimaux sur la cause racine et récapitule les lignes supprimées, les éléments restaurés et les contraintes à encoder.
2. **Des types plus stricts sans dérive de comportement** : les points d'entrée analysent proprement les entrées externes, les gardes de type trompeuses disparaissent et de vrais tests confirment que le comportement reste inchangé.

## Pièges courants et phrases de recadrage

| Ce que vous observez | Ce que cela signifie réellement | Répondez avec ceci |
| --- | --- | --- |
| `/interrogate` signale des pinaillages de nommage et des risques hypothétiques | La revue a dérivé vers des opinions sans exécuter de commandes | `Suis les règles d'interrogate et écarte chaque point dépourvu d'une commande réelle et d'une sortie en échec.` |
| `/blast-radius` ne liste que des appelants et des assurances verbales | Il a seulement exécuté grep et n'a jamais testé le fait de sécurité caché | `Nomme le fait de sécurité unique sur lequel repose ce changement, puis exécute un script contre le code réel pour le prouver.` |
| `/no-comments` supprime un commentaire et ajoute un contrôle `if` de nullité supplémentaire | Un correctif local a masqué la cause racine signalée par `MUST KILL` | `N'ajoute pas de contrôles de nullité défensifs ni de contournements. Corrige ou refactorise la cause racine signalée par comment-sicko.` |

## Pour aller plus loin

- Relire les PR entrantes, évaluer les gains de performance annoncés et répondre aux fils de revue : [Review teammates' PRs and handle human review threads](./10-review-others-prs-and-threads.md)
- Ouvrir une PR, surveiller la CI et fusionner en toute sécurité après auto-revue : [Ship PRs, babysit CI, and merge safely](./11-pr-shipping-and-babysit.md)
- Consulter l'intégralité des 16 règles TypeScript : [Specialized reference and glossary](../reference/04-specialized-reference-and-glossary.md)
