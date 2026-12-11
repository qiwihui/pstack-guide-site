---
title: "Pourquoi la vérification précède la mise à l'échelle"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie I · Prise en main et principes"
chapter: "04"
canonical_html: "https://pstack.qiwihui.com/fr/explanation/01-why-verification-precedes-scale.html"
markdown_url: "https://pstack.qiwihui.com/fr/explanation/01-why-verification-precedes-scale.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Pourquoi la vérification précède la mise à l'échelle

Lorsqu'on découvre les outils de codage IA, une intuition revient souvent : si un agent écrit du code rapidement, en lancer cinq ou dix en parallèle devrait multiplier la vitesse de livraison. Sans porte de vérification, ajouter davantage d'agents parallèles produit l'effet inverse. On obtient plus de lignes modifiées, ce qui démultiplie le travail manuel de relecture ligne par ligne, de recherche de bugs cachés et de nettoyage de réécritures ratées.

Cette accumulation de corrections manuelles constitue la **dette de revue**. `pstack` adopte une approche mesurée : un débit sans assurance qualité est du gaspillage. Pour aller vite, il faut d'abord fiabiliser la boucle de vérification d'un seul agent. Une fois qu'un agent sait rendre de façon fiable des résultats vérifiables par lui-même, le passage à l'échelle en parallèle multiplie véritablement la vitesse de livraison.

## Le parallélisme met-il à l'échelle la vitesse de livraison ou la dette de revue ?

Supposons que votre équipe doive mettre à jour 30 points de terminaison backend pour qu'ils valident tous les en-têtes d'authentification avec une nouvelle fonction d'analyse. Si vous lancez cinq agents ordinaires en parallèle, chacun survole quelques lignes de contexte, commence à éditer de son côté et rend compte : « Terminé, compilation réussie. » En apparence, vous avez modifié 30 fichiers en cinq minutes. En pratique, vous vous retrouvez avec cinq suppositions incohérentes : certaines omettent la branche de jeton expiré, d'autres ajoutent des contrôles de valeur nulle redondants qui masquent les erreurs, et certaines n'ont jamais envoyé une seule vraie requête.

Une tâche qui devrait prendre 30 minutes se transforme vite en deux heures de revue de code et de débogage en production. `pstack` bloque ce mode d'échec grâce à deux règles. D'abord, toute tâche non triviale démarre en `/poteto-mode`, qui associe un Playbook pour verrouiller les étapes de reproduction, de vérification et de nettoyage. Ensuite, lorsqu'on répartit le travail entre des sous-agents parallèles, on utilise l'agent intégré `poteto-agent` plutôt qu'un sous-agent générique. Avant toute modification, `poteto-agent` lit intégralement `/poteto-mode` et l'index des 24 principes d'ingénierie, de sorte que chaque sous-agent applique le même niveau d'exigence lors de `/swarm` (découpage d'un gros chantier en tranches parallèles par fichiers ou modules) ou de `/arena` (lancement de plusieurs tentatives sur un même brief et fusion des meilleurs éléments ; voir [Développement parallèle et revue de code multi-angles](../how-to/09-parallel-work-and-code-review.md)).

## Remplacer la confiance aveugle dans le modèle par des preuves reproductibles

La première ligne de défense contre un agent qui prend des raccourcis est `prove-it-works` (prouver que le code fonctionne par une sortie d'exécution réelle). Un piège fréquent en développement logiciel consiste à se fier à des **signaux indirects** (des indices laissant penser que quelque chose a changé, au lieu de prouver que la fonctionnalité marche), tels que :

- L'horodatage de modification d'un fichier a été mis à jour, donnant l'impression qu'il a été édité
- Le terminal affiche « compilation réussie » ou « build passed »
- Seuls d'anciens tests unitaires reposant sur des mocks (données de test factices) ont réussi
- L'agent affirme « corrigé et vérifié » dans son résumé

Aucun de ces éléments ne vaut preuve. `prove-it-works` exige de contrôler directement l'artefact réel. Si vous modifiez un point de terminaison API, démarrez le serveur, envoyez une vraie requête et inspectez le corps de la réponse. Si vous modifiez une page, ouvrez l'interface et vérifiez le rendu affiché. Pour contrôler les modifications, vérifiez `git diff`. Si un contrôle échoue, vérifiez si votre méthode de test ou votre environnement correspond à la réalité avant d'incriminer le système lui-même.

Transformez en script toute vérification que vous contrôleriez autrement à l'œil nu. Utilisez `/create-verification-skill` (qui génère une compétence de vérification de bout en bout reproductible pour votre projet ; voir [Créer des compétences de vérification à l'exécution reproductibles pour votre projet](../how-to/07-build-runtime-verification.md)) afin de convertir les contrôles réels de points de terminaison ou d'interface en scripts réexécutables. Que vous lanciez un seul agent ou plusieurs en parallèle, les relecteurs peuvent relancer ces scripts pour comparer avant et après.

## Transformer la répétition manuelle en levier réexécutable

Une fois les critères de vérification établis, la deuxième ligne de défense est `build-the-lever` (construire l'outil avant d'effectuer le travail). Un « levier » désigne ici le plus petit script, générateur ou **codemod** (un script de transformation de code qui réécrit avec précision des arbres syntaxiques en masse) capable d'exécuter ou de vérifier la tâche automatiquement.

La décision de construire un levier ne dépend pas du nombre de fois où vous répétez une modification. Elle dépend du fait que la tâche soit suffisamment triviale pour être corrigée d'un coup d'œil. Dès qu'un changement dépasse une ou deux lignes évidentes, écrivez un petit outil au lieu d'éditer à la main ou de lancer une douzaine d'agents pour deviner. Suivez trois étapes :

1. **Résoudre d'abord un exemple à la main** : choisissez un fichier ou point de terminaison représentatif, mettez-le à jour sur le chemin réel, testez-le et identifiez les cas limites.
2. **Écrire le plus petit outil idempotent et retester** : transformez ces étapes en un script minimal (sans bâtir de framework lourd), assurez-vous qu'il est **idempotent** (l'exécuter plusieurs fois produit exactement le même résultat) et relancez-le sur votre premier exemple pour prouver qu'il fonctionne.
3. **Ne paralléliser que ce que l'outil ne peut pas couvrir** : lorsque vous avez encore besoin de plusieurs sous-agents pour traiter des lots, inscrivez les étapes exactes, le contrat d'acceptation et les règles de périmètre interdit dans une compétence en lecture seule pour ces sous-agents avant de les lancer en parallèle.

Appliquer ce principe laisse une trace claire dans votre diff : un script réexécutable, un codemod ou un fichier de vérification. Les outils déterministes sont toujours plus fiables que l'ajout d'agents parallèles sur un problème.

## Encoder les leçons répétées dans des garde-fous structurels

Même avec une vérification stricte par tâche, la collaboration sur la durée se heurte à un écueil récurrent : une erreur contre laquelle vous avez mis l'IA en garde la semaine dernière réapparaît dans une nouvelle session ou lors d'exécutions parallèles. Beaucoup d'équipes réagissent en allongeant sans cesse leurs prompts, jusqu'à saturer la fenêtre de contexte, si bien que l'agent finit quand même par ignorer les règles.

`encode-lessons-in-structure` impose une autre réponse. La deuxième fois que vous répétez la même règle dans un prompt, ou que vous corrigez la même catégorie d'erreur, cessez d'ajouter du texte. Déplacez la règle vers un **garde-fou structurel**, comme une règle de linter, une contrainte de typage, une balise de métadonnées, une assertion à l'exécution ou un script de vérification. Après avoir accumulé plusieurs corrections, vous pouvez aussi utiliser `/correct` (qui transforme des corrections répétées en règles de dépôt ou en contrôles automatisés ; voir [Standards d'équipe et compétences personnalisées](../how-to/13-team-standards-and-custom-skills.md)) pour ancrer ces leçons durablement.

Ne conservez des règles textuelles (accompagnées de contre-exemples) que pour les arbitrages qui exigent du contexte et ne peuvent pas être tranchés par une machine. Chaque fois qu'un outil ou un système de types peut imposer une contrainte, remplacez les rappels verbaux par de la structure.

## Comment trois défenses soutiennent un parallélisme fiable

| Principe | Défaillance courante bloquée | Artefact laissé | Apport pour le parallélisme |
| --- | --- | --- | --- |
| `prove-it-works` | Faire passer « compilation réussie » et des résumés verbaux pour du code fonctionnel | Sorties d'exécution réelles ou scripts de vérification réexécutables | Chaque branche fait sa preuve de façon indépendante sans laisser le débogage aux humains |
| `build-the-lever` | Faire traiter des modifications en masse par plusieurs agents à coups d'implémentations incohérentes | Script idempotent minimal, codemod ou compétence en lecture seule | Transforme des tentatives concurrentes aléatoires en exécution par lots déterministe |
| `encode-lessons-in-structure` | Compter sur des prompts toujours plus longs que les agents oublient dans les sessions chargées | Règles de linter, contraintes de types et contrôles à l'exécution | À mesure que l'échelle parallèle grandit, les machines appliquent les règles automatiquement |

Avec ces trois défenses intégrées à `/poteto-mode`, l'exécution parallèle cesse d'être un pari. Vous pouvez lancer `/swarm` pour répartir de grandes refactorisations par tranches, ou lancer `/interrogate` (qui fait relire un diff de manière adversariale par différents modèles et ne remonte que les bugs reproduits ; voir [Développement parallèle et revue de code multi-angles](../how-to/09-parallel-work-and-code-review.md)) pour garantir la qualité de revue. Fiabilisez d'abord la boucle mono-agent, et la mise à l'échelle parallèle deviendra un véritable multiplicateur de vitesse.

## Pour aller plus loin

- Appliquez cette démarche de vérification dès la première étape du travail quotidien dans [Comprendre un code inconnu, la propriété du code et l'historique de conception](../how-to/02-understand-unfamiliar-code.md).
- Mettez en place des contrôles d'exécution reproductibles à l'échelle du projet dans [Créer des compétences de vérification à l'exécution reproductibles pour votre projet](../how-to/07-build-runtime-verification.md).
- Découvrez comment `pstack` gère le routage, le chargement paresseux, les affectations de modèles et l'automatisation sûre dans [Architecture, adaptateurs et automatisation sûre](02-architecture-and-safe-automation.md).
