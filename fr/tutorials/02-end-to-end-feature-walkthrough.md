---
title: "Parcours complet d'une fonctionnalité de bout en bout, du contexte à la PR fusionnée"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie I · Prise en main et principes"
chapter: "02"
canonical_html: "https://pstack.qiwihui.com/fr/tutorials/02-end-to-end-feature-walkthrough.html"
markdown_url: "https://pstack.qiwihui.com/fr/tutorials/02-end-to-end-feature-walkthrough.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Parcours complet d'une fonctionnalité de bout en bout, du contexte à la PR fusionnée

Après avoir réussi votre première tâche sur un point de terminaison unique, l'étape suivante consiste à appliquer `pstack` à une véritable fonctionnalité multi-modules. L'erreur la plus courante sur les chantiers plus vastes est de demander à l'IA d'écrire du code tout de suite. Sans contexte aligné ni interactions testées, toutes les modifications s'accumulent dans une seule immense PR difficile à relire et facile à casser.

Ce tutoriel suit un exemple concret du début jusqu'à la PR fusionnée : ajouter une règle d'escalade automatique et de réaffectation pour les tickets de support en retard et non pris en charge. Vous parcourrez cinq étapes pour voir comment les phases de `pstack` s'enchaînent de bout en bout, avec des liens vers les guides pratiques dédiés si vous souhaitez approfondir certaines options.

## Étape 1 : Aligner le contexte, le code source et les décisions passées

Avant de toucher à une fonctionnalité multi-modules, alignez quatre faits avec l'agent : ce dont vous avez discuté auparavant, comment le code s'exécute aujourd'hui, pourquoi il a été conçu ainsi et si l'agent comprend réellement votre objectif.

Quatre commandes en lecture seule assurent chacune un rôle précis ici : `/recall` recherche les discussions récentes et le contexte persistant ; `/how` envoie un sous-agent en lecture seule pour tracer le flux d'exécution actuel et les types clés ; `/why` inspecte l'historique des commits et les fils de PR en séparant les faits des hypothèses ; `/in-your-own-words` fait reformuler l'objectif simplement par l'agent.

```text
/recall notre discussion de la semaine dernière sur la refactorisation du routage des tickets, et combine-la avec ce nouveau besoin : nous voulons ajouter l'escalade et la réaffectation automatiques pour les tickets en retard et non pris en charge. Utilise d'abord /how pour expliquer la machine à états actuelle des tickets et le pipeline de distribution. Utilise ensuite /why pour vérifier pourquoi seule la réaffectation manuelle existe aujourd'hui et si les déclencheurs automatiques ont été volontairement bloqués. Enfin, utilise /in-your-own-words pour reformuler l'objectif tel que tu le comprends. N'écris pas encore de code.
```

**Ce que vous verrez ensuite** :

1. L'agent résume les discussions récentes, puis remonte depuis le point d'entrée de distribution pour montrer le flux d'exécution actuel, les types centraux et les frontières entre modules.
2. Pour les choix de conception historiques, il cite de vrais commits ou fils de PR. Lorsqu'aucune raison n'a été enregistrée, il indique « non consigné dans l'historique » plutôt que d'inventer une histoire.
3. Enfin, il reformule l'objectif et le périmètre en quelques phrases. Confirmez que le résumé correspond à votre intention avant de passer à la conception.

Pour approfondir le traçage de code inconnu et l'analyse du rayon d'impact, consultez [Comprendre un code inconnu, la propriété du code et l'historique de conception](../how-to/02-understand-unfamiliar-code.md).

## Étape 2 : Explorer avec un prototype jetable et figer les interfaces

N'écrivez pas de code de production tant que la conception reste ouverte. Utilisez le Playbook `prototype` pour construire un **prototype jetable** dans un répertoire temporaire (omettez les frameworks de production, les abstractions et les tests unitaires ; placez les options concurrentes derrière un seul interrupteur, collectez des captures d'écran ou des journaux pour trancher, puis supprimez-le). Une fois la direction choisie, faites appel à `/architect` pour fixer les formats de données et les interfaces entre modules.

```text
/poteto-mode Pour la configuration de la règle d'escalade sur retard, nous n'avons pas encore tranché entre une table de seuils fixes et une politique à paliers multiples. Construis un prototype jetable à options commutables dans un répertoire temporaire, simule les déclenchements selon les priorités de tickets et partage des captures d'écran pour comparer. Ne modifie pas le code source du projet. Une fois la direction choisie, utilise /architect pour concevoir le modèle de données formel et l'interface du planificateur.
```

**Ce que vous verrez ensuite** :

1. L'agent construit deux variantes commutables dans un répertoire temporaire isolé, exécute des données d'exemple réalistes et partage des captures d'écran ou des journaux de déclenchement tout en marquant le prototype comme servant uniquement à la décision et non fusionnable.
2. Une fois votre option retenue, `/architect` analyse les sous-systèmes concernés et propose des modèles de données et interfaces de planificateur propres.

Pour la conception orientée contrat via README, les arbitrages de prototypage et les détails de `/architect`, consultez [Figer les contrats, l'architecture et les prototypes avant de coder](../how-to/03-design-contracts-and-prototypes.md).

## Étape 3 : Découper en étapes de PR vérifiables avec `multi-phase-plan`

Une fois la conception arrêtée et si le changement dépasse deux ou trois fichiers, utilisez le Playbook `multi-phase-plan` pour découper le travail avant de coder. Ce Playbook exige d'avoir d'abord tranché les questions techniques ouvertes par des prototypes et ne livre que le fichier de plan avant de s'arrêter pour attendre votre validation.

```text
/poteto-mode Découpe la conception confirmée de l'escalade sur retard des tickets en un plan de PR multi-phases. Divise-la en unités petites, indépendantes et fusionnables, précise les dépendances et les trois portes de vérification pour chaque PR, et arrête-toi pour ma confirmation après avoir fourni le chemin du plan.
```

**Ce que vous verrez ensuite** :

1. Le plan s'ouvre sur une vue d'ensemble du changement, les numéros de PR dans l'ordre de fusion et un graphe de dépendances indiquant quelles PR peuvent partir en parallèle, lesquelles dépendent de PR antérieures et le périmètre de fichiers autorisé pour chaque PR.
2. Chaque PR dispose de sa propre section avec un objectif unique, des résultats visibles et trois portes de vérification : tests unitaires (`unit`), vérification en conditions réelles sur l'interface ou la CLI (`live`), et contrôles de performance avec une référence sur `main` et des seuils d'échec (`perf`). Approuvez le plan avant le début de l'implémentation.

## Étape 4 : Implémenter par phases, nettoyer et lancer une revue adversariale

Après approbation, exécutez chaque PR une par une avec le Playbook `feature`. L'agent principal protège les interfaces et les critères d'acceptation, délègue l'écriture du code à des sous-agents, recueille des preuves d'exécution réelle et organise de petits commits. Effectuez deux passes avant de commiter :

- **Éliminer le bruit** : utilisez `/deslop` (du plugin compagnon `cursor-team-kit` ; s'il n'est pas installé, demandez directement de retirer les garde-fous infondés et les modifications hors sujet) et `/unslop` pour resserrer le code et le texte, puis `/no-comments` afin qu'un relecteur indépendant supprime les commentaires superflus et transforme les vraies contraintes en types ou en tests.
- **Revue adversariale** : lancez `/interrogate` pour que différents modèles exécutent des commandes contre le code réel afin de trouver des bugs, en ne retenant que les défauts prouvés par reproduction.

```text
/poteto-mode Exécute la PR-1 du plan (modèle de règle d'escalade et planificateur central). Une fois terminé, vérifie avec de vraies commandes du planificateur, exécute /no-comments pour nettoyer le diff, puis exécute /interrogate en ciblant les déclenchements en double et les cas limites de concurrence. Renvoie les modifications et les preuves de vérification.
```

**Ce que vous verrez ensuite** :

1. L'agent reste dans le périmètre de fichiers et les portes de vérification de PR-1, joint les sorties avant et après de vraies commandes du planificateur et prépare de petits commits.
2. `/no-comments` supprime les commentaires qui se contentent de paraphraser le code et recommande de transformer les avertissements « ne pas modifier » en tests ou en types.
3. `/interrogate` signale les risques réels appuyés par une reproduction en conditions réelles (ainsi que les fausses alertes écartées), prêts pour des corrections priorisées.

Pour les flux complets de revue multi-modèles et d'exécution parallèle, consultez [Développement parallèle et revue de code multi-angles](../how-to/09-parallel-work-and-code-review.md).

## Étape 5 : Ouvrir la PR, surveiller la CI et vérifier avant de fusionner

Une fois les vérifications locales en conditions réelles réussies, passez à la livraison. `opening-a-pr` organise les commits dans un `worktree` isolé (un répertoire de travail Git distinct), nettoie le diff et ouvre une PR prête pour la revue. `babysit` traite dans l'ordre les conflits, les fils de revue et la CI jusqu'à ce que la PR soit prête à fusionner (sans rebaser, forcer le push ni cliquer sur fusionner de sa propre initiative). Pour une pile de PR (chaque PR partant de la précédente), `shipping` envoie un agent de vérification indépendant tester chaque PR sur la surface réelle et fusionne le segment valide de bas en haut.

```text
/poteto-mode Suis opening-a-pr dans un worktree isolé pour ouvrir une PR prête pour la revue pour la phase en cours, puis utilise babysit en mode drive pour résoudre les fils de revue et la CI jusqu'à ce qu'elle soit prête à fusionner. Une fois la pile de PR prête, exécute shipping pour vérifier indépendamment et fusionner de bas en haut.
```

**Ce que vous verrez ensuite** :

1. La PR ouverte n'est pas un brouillon, reste sous les 40 lignes et ne conserve que le contexte utile, les changements, le rayon d'impact et les preuves de vérification.
2. `babysit` écarte les faux positifs bruyants, corrige les vrais problèmes et répond avec les empreintes de commit. En cas de conflit ou de base obsolète, il s'arrête et nomme la branche qui nécessite un rebase.
3. `shipping` ne fusionne pas sur une simple CI verte ; un agent indépendant exécute le parcours utilisateur réel avant de fusionner de bas en haut, en s'arrêtant à la première PR qui échoue à la vérification.

Pour les règles complètes d'ouverture de PR, de traitement des fils et de fusions empilées, consultez [Livrer des PR, surveiller la CI et fusionner en toute sécurité](../how-to/11-pr-shipping-and-babysit.md).

## Comment corriger le tir quand le flux dévie

| Ce que vous observez | Quelle porte a été sautée | Répondez avec ceci |
| --- | --- | --- |
| L'agent propose une conception avant de vérifier le code ou les objectifs actuels | Alignement du contexte et de l'objectif | `Arrêtez la conception pour l'instant. Vérifiez l'état actuel avec /recall, /how et /why, puis reformulez l'objectif avec /in-your-own-words.` |
| L'agent teste des idées dans des répertoires de production avec une architecture complète | Mélange entre prototype jetable et code de production | `L'approche n'est pas encore décidée. Déplacez ceci dans un répertoire temporaire sous forme de prototype activable par interrupteur et ne modifiez pas le code de production.` |
| L'agent commence à modifier le code métier juste après avoir rédigé le plan | Contournement de la porte de pause `multi-phase-plan` | `multi-phase-plan ne livre que le fichier de plan. Annulez les modifications de code et attendez ma confirmation avant de commencer.` |
| Des commentaires superflus subsistent avant le commit, ou une PR est fusionnée directement | Oubli du nettoyage ou de la vérification indépendante | `Exécutez d'abord /no-comments et /interrogate sur le diff, puis lancez une vérification indépendante via shipping avant de fusionner.` |

## Pour aller plus loin

- Apprenez à rédiger des prompts plus précis et à recadrer en une phrase dans [Démarrer `/poteto-mode`, affiner les prompts et recadrer en cours d'exécution](../how-to/01-frame-prompts-and-steer.md).
- Comprenez la logique d'ingénierie derrière la vérification mono-agent avant la mise à l'échelle dans [Pourquoi la vérification précède la mise à l'échelle](../explanation/01-why-verification-precedes-scale.md).
- Approfondissez les tâches quotidiennes de développement et les schémas de refactorisation incrémentale dans [Développer des fonctionnalités et refactoriser en toute sécurité avec `/poteto-mode`](../how-to/05-build-features-and-refactor.md).
