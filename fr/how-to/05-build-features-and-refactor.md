---
title: "Développer des fonctionnalités et refactoriser en toute sécurité avec /poteto-mode"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie II · Développement quotidien et vérification"
chapter: "08"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/05-build-features-and-refactor.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/05-build-features-and-refactor.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Développer des fonctionnalités et refactoriser en toute sécurité avec `/poteto-mode`

Lorsque vous demandez directement à une IA d'ajouter une fonctionnalité ou de nettoyer du code ancien, elle écrit souvent de la logique avant d'avoir fixé les structures de données et les frontières des modules. Les nouvelles fonctionnalités finissent maintenues par des drapeaux booléens, et les refactorisations altèrent discrètement le comportement existant ou laissent des couches de compatibilité derrière elles.

Si les exigences sont encore floues ou si vous avez besoin d'un README appelant, de frontières `/architect` définies en amont ou d'un prototype jetable, terminez d'abord [Verrouiller les contrats, l'architecture et les prototypes avant de coder](03-design-contracts-and-prototypes.md). Une fois la conception arrêtée, ce guide couvre les trois playbooks d'implémentation principaux de `/poteto-mode` : `feature`, `refactoring` et `visual-parity`.

## Scénario 1 : Développer une nouvelle fonctionnalité (`feature`)

Lors du développement d'une fonctionnalité, l'agent principal gère la conception et la vérification tandis que les sous-agents écrivent le code. Le concept clé est la **forme des données** (*data shape*) : encoder l'état métier dans des structures claires plutôt que dans des conditions ad hoc. Utilisez des machines à états explicites au lieu de booléens dispersés, des tables de configuration ou des registres au lieu de longues chaînes de `if/else`, et des modèles typés au lieu de deviner le format des champs à chaque point d'appel. Lorsque vous touchez à des fichiers `.ts` ou `.tsx`, nommez `/typescript-best-practices` dans votre prompt pour charger explicitement les règles TypeScript.

```text
/poteto-mode Ajoutez des règles de cumul de coupons au point de terminaison de paiement e-commerce : autoriser un coupon plateforme et un coupon boutique, exclure les articles marqués en promotion et garder les réponses sans coupon identiques à l'octet près. Confirmez d'abord la forme des données et les frontières des modules, puis implémentez et vérifiez sur le point de terminaison local.
```

**Ce que vous verrez ensuite** :

1. **Confirmer d'abord les frontières et les points de contrôle de débit.** L'agent retrace les sous-systèmes affectés (en invoquant automatiquement `/architect` pour les travaux traversant des frontières afin de verrouiller la forme des données) et liste quatre points de contrôle de parallélisation : les prérequis bloquants, les fichiers ou couches sans conflit, la manière dont l'état mutable partagé est découpé, et la plus petite tranche sûre.
2. **Déléguer l'implémentation isolée à des sous-agents.** Le coordinateur remet aux sous-agents les chemins de fichiers exacts, la forme des données retenue et les vérifications d'acceptation. Lorsque plusieurs implémentations solides sont en concurrence, il les compare via `/arena` et fusionne les meilleures parties.
3. **Vérifier en direct et nettoyer avant de commiter.** Après l'implémentation, il vérifie le comportement sur le vrai point de terminaison ou l'interface utilisateur réelle, supprime le code mort et les commentaires narratifs avant le commit (vous pouvez aussi lancer `/no-comments` pour confier les commentaires à un relecteur indépendant), et organise le diff en petits commits dont chacun compile et se vérifie proprement.

## Scénario 2 : Refactorisation structurelle sans changer le comportement (`refactoring`)

La refactorisation modifie uniquement la structure du code, jamais son comportement externe. Si le nettoyage met au jour une fonctionnalité manquante ou un vrai bug, isolez-le dans une tâche séparée et livrez d'abord le nettoyage structurel. Utilisez `/figure-it-out` pour les restructurations à l'échelle du dépôt, et le playbook `refactoring` pour les refactorisations ciblées du quotidien.

Deux repères régissent ce workflow. Un **verrou de caractérisation** (*characterization pin*) fige le comportement réel actuel à l'aide de tests de caractérisation, d'instantanés de sortie ou de scripts d'équivalence avant de toucher à la structure ; la compilation et le lint statique seuls ne suffisent pas. La **charge de lecture** (*reader load*) mesure le nombre de branches, de sauts et de conditions cachées qu'une personne doit garder en mémoire en lisant le code. Réduire la charge de lecture est l'unique critère d'une refactorisation réussie.

```text
/poteto-mode L'émetteur de notifications mélange la logique d'e-mail, de SMS et de message intégré à l'application dans une même fonction de 400 lignes difficile à maintenir. Séparez-le en canaux distincts sans modifier aucun comportement d'envoi : ajoutez d'abord des tests de caractérisation, supprimez le code inutilisé avant de réorganiser la structure, migrez tous les appelants et supprimez l'ancienne interface en une seule vague, puis prouvez que les sorties correspondent avant et après.
```

**Ce que vous verrez ensuite** :

1. **Verrouiller la référence, puis appliquer `subtract-before-you-add`.** L'agent trace tous les appelants et fige une ligne de base de caractérisation. Avant d'introduire une nouvelle structure, il supprime le code mort, inline les enveloppes minces à usage unique et retire les gardes spéculatives afin que la nouvelle architecture repose sur une base plus simple.
2. **Basculer proprement avec `migrate-callers-then-delete-legacy-apis`.** Lorsqu'il remodèle une interface interne, il migre chaque appelant vers la nouvelle API dans la même vague, met à jour les tests pour vérifier le nouveau contrat, supprime l'ancienne interface ainsi que les tests devenus obsolètes liés aux détails internes au lieu de conserver des couches de compatibilité, et passe en revue les chaînes de caractères et commentaires pour éliminer les noms obsolètes.
3. **Converger avec `outcome-oriented-execution` et prouver l'équivalence.** Lors de réécritures planifiées aux frontières de phase claires, l'agent optimise vers un état final propre et vérifiable plutôt que d'écrire du code de compatibilité jetable pour les étapes intermédiaires (en autorisant des ruptures temporaires bornées et réversibles à l'intérieur des frontières déclarées tout en maintenant des vérifications à fort signal sur les zones touchées et en exécutant une validation statique et d'exécution complète à l'achèvement). Sa réponse finale documente ce qui a changé structurellement, ce qui garantit la référence de départ et comment la charge de lecture a diminué, en annulant toute modification qui ne réduit pas la charge de lecture.

## Scénario 3 : Migration d'interface au pixel près (`visual-parity`)

Lors de la migration d'une ancienne bibliothèque de composants vers un nouveau système de style ou de la refonte de pages frontend, un contrôle à l'œil nu manque facilement un décalage de marge d'un pixel ou d'état interactif. `visual-parity` utilise la comparaison d'image comme unique critère d'acceptation et interdit de modifier les captures d'écran de référence ou les harnais de test simplement pour faire passer les contrôles.

```text
/poteto-mode Migrez les anciens composants modaux et de pagination vers le nouveau système de design tokens. Capturez et verrouillez d'abord les captures d'écran de référence visuelles pour chaque état interactif, migrez les primitives partagées avant de traiter un composant à la fois, et itérez par comparaison d'image jusqu'à ce que la différence de pixels atteigne zéro.
```

**Ce que vous verrez ensuite** :

1. **Verrouiller d'abord les références.** L'agent capture les captures d'écran de référence pour chaque état interactif des anciens composants comme prérequis bloquant et ne modifie jamais ces références ni les scripts de test durant la migration. Si une référence elle-même semble défectueuse, il s'arrête et vous demande confirmation.
2. **Migrer d'abord les primitives partagées, puis traiter un composant à la fois.** Les primitives partagées migrent en premier, suivies des composants individuels (en utilisant des worktrees parallèles lorsqu'ils sont indépendants) itérés avec `/loop` jusqu'à ce que la différence d'image tombe à zéro.

## Dérives fréquentes et corrections rapides

| Ce que vous observez | Ce qui a dérapé | Répondez avec ce message |
| --- | --- | --- |
| L'agent lance de larges éditions multi-fichiers pour la fonctionnalité sans définir les interfaces | Il a sauté la conception des frontières et plongé directement dans le code | `Arrêtez d'écrire du code d'implémentation. Lancez d'abord /architect pour fixer la forme des données et les frontières des modules.` |
| L'agent commence à découper le code avant d'ajouter des tests de comportement | Il manque un verrou de caractérisation et s'est appuyé uniquement sur la compilation ou le lint | `Restaurez d'abord la structure. Suivez le playbook refactoring pour ajouter des tests de caractérisation avant de découper.` |
| Le code refactorisé conserve des enveloppes de redirection et des drapeaux de compatibilité | Il a enfreint `migrate-callers-then-delete-legacy-apis` | `Supprimez les couches de compatibilité et les anciens chemins. Migrez chaque appelant vers la nouvelle interface en une seule vague et retirez les tests obsolètes.` |
| L'agent modifie les captures d'écran de référence ou assouplit les seuils de comparaison pour passer | Il a compromis l'unique critère d'acceptation de `visual-parity` | `Restaurez les captures d'écran de référence et le harnais de test d'origine, puis corrigez le véritable écart de style jusqu'à ce que la différence d'image atteigne zéro.` |

## Pour aller plus loin

- Si la modification traverse des modules ou si des questions de conception restent ouvertes, revenez à [Verrouiller les contrats, l'architecture et les prototypes avant de coder](03-design-contracts-and-prototypes.md).
- Pour vérifier automatiquement les nouvelles fonctionnalités et refactorisations sur votre application en direct, passez à [Créer des compétences de vérification à l'exécution reproductibles pour votre projet](07-build-runtime-verification.md).
- Pour répartir des modules indépendants entre travailleurs parallèles et mener des revues contradictoires avant livraison, lisez [Travail en parallèle, mise en concurrence de solutions et revue contradictoire](09-parallel-work-and-code-review.md).
