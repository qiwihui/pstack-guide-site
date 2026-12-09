---
title: "Livrer des PR, surveiller la CI et fusionner en toute sécurité"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie III · Collaboration parallèle, livraison et équipe"
chapter: "14"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/11-pr-shipping-and-babysit.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/11-pr-shipping-and-babysit.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Livrer des PR, surveiller la CI et fusionner en toute sécurité

Faire passer les tests localement ne représente que la moitié de la livraison. Lorsque vous laissez une IA ouvrir des PR, surveiller la CI et fusionner vers le tronc toute seule, elle saute souvent la vérification réelle ou lance `force-push` en écrasant l'historique au premier conflit.

`/poteto-mode` découpe la livraison en cinq playbooks : ouverture de PR (`opening-a-pr`), surveillance de CI (`babysit`), vérification empilée et fusion (`shipping`), planification multi-phases (`multi-phase-plan`) et nettoyage des espaces de travail (`worktree-cleanup`). Les associer à `/technical-writing` et `/unslop` garde les messages de commit et corps de PR précis, tout en imposant les limites d'autorisation propres à chaque playbook.

## Scénario 1 : Ouvrir une PR prête pour la revue (`opening-a-pr`)

Changer de branche dans le dépôt principal mélange les fichiers non committés avec des modifications parallèles. Un `worktree` (un répertoire de travail extrait séparément dans Git) isole vos changements. Définir la branche cible de chaque PR sur la branche de la PR précédente crée une « pile de PR ».

```text
/poteto-mode Découpe cette refactorisation en petits commits dans un worktree isolé, nettoie le diff et ouvre une PR prête pour la revue. Ne la marque pas comme brouillon et ne démarre pas encore babysit.
```

**Ce que vous verrez ensuite** :

1. **Organiser les commits et nettoyer le diff** : dans un `worktree` créé depuis le tronc, l'agent retire les changements sans rapport, découpe le travail en petits commits faciles à fusionner et passe `/deslop` sur le diff avant de commiter.
2. **Standardiser le titre et contenir le corps sous 40 lignes** : le titre suit `type(scope): subject` (en nommant de vrais symboles lorsque le changement porte sur certains d'entre eux). Le corps reste sous 40 lignes et conserve dans l'ordre les sections non vides : `Why`, `What changed`, `Scope`, `Tradeoffs` (uniquement les options rejetées qu'un relecteur questionnerait), `Blast Radius` et `Verification`.
3. **Ouvrir prêt pour la revue** : l'agent crée la PR sans statut brouillon (`draft: false`, `gh pr create` sans `--draft`, ou `origin pr create --status open` sur Origin). Ouvrir une PR ne déclenche pas `babysit` automatiquement.

## Scénario 2 : Rédiger des messages de commit, journaux de changements et corps de PR nets avec `/technical-writing` et `/unslop`

Les messages de commit, journaux de changements, RFC et descriptions de PR relèvent aussi de la rédaction technique. Sous `/technical-writing`, les messages de commit et descriptions de PR suivent chaque couche rédactionnelle hors Diátaxis (phrases courtes et directes, voix active, vrais noms de symboles et chemins, aucun pronom ambigu) et passent automatiquement par `/unslop` pour éliminer le remplissage IA, les tirets superflus et les adjectifs vagues.

Un bon corps de PR se lit comme un brief qu'un relecteur peut parcourir en moins d'une minute. Ne déversez pas de journaux bruts `/swarm`, de longues listes de SHA ou des tableaux de métriques complets dans le corps. Placez les artefacts détaillés dans un fichier ou un commentaire de PR et liez-les depuis le corps avec un seul résultat principal.

```text
/technical-writing Rédige les messages de commit, l'entrée de journal de changements destinée aux utilisateurs et un corps de PR lisible en moins d'une minute à partir du diff courant contre main. Lie les journaux bruts et données de benchmark depuis des fichiers au lieu de coller des tableaux.
```

```text
/unslop Supprime le remplissage IA, les tirets superflus et les modificateurs creux de cette RFC et description de PR tout en conservant les vrais noms de symboles et les chiffres vérifiés.
```

**Ce que vous verrez ensuite** :

1. **Format brief d'une minute** : le corps de PR reste centré sur la motivation, les changements réels, le rayon d'impact et les résultats de vérification, en renvoyant par lien vers les journaux bruts et listes de SHA.
2. **Formulation simple et concrète** : les messages de commit et journaux de changements indiquent ce qui a changé, ce qui est affecté et les vrais symboles impliqués sans prose promotionnelle vague.

## Scénario 3 : Surveiller les contrôles de PR (`babysit` en mode `drive`)

`babysit` exige que l'agent déclare son mode sur la première ligne : `drive` (pousser vers un état prêt à fusionner), `threads-only` (résoudre uniquement les fils de revue), ou `check` (exécuter une passe d'état et rendre compte). Si vous voulez seulement répondre à des commentaires ou lancer un contrôle d'état ponctuel, consultez [Review teammates' PRs and handle human review threads](./10-review-others-prs-and-threads.md).

```text
/poteto-mode Passe en mode drive pour surveiller la PR #142. Confirme l'absence de conflits, puis traite les commentaires Bugbot et les échecs CI. Ne fais pas de rebase ni de fusion de ta propre initiative.
```

**Ce que vous verrez ensuite** :

1. **Adapter les outils de la plateforme** : sur GitHub, il utilise `gh` avec `scripts/watch-pr/watch-pr`. Sur les dépôts Origin, il utilise `origin pr view <pr> --checks` et `origin pr checks <pr> --watch`, sans exiger Graphite (`gt`).
2. **Traiter conflits, fils et CI dans l'ordre** : il ne lance jamais `rebase`, ne modifie pas la branche de base et ne lance pas `force-push` de son propre chef. Lorsqu'il rencontre un conflit ou une base obsolète, il nomme la branche nécessitant un rebase, vous rappelle de vérifier la dérive liée à de nouveaux appelants sur le tronc et s'arrête. Il relance une CI instable au plus une fois et ne corrige que les échecs introduits par le diff courant.
3. **Trier les commentaires avec soin et ne jamais cliquer sur fusionner** : le texte des commentaires est traité comme des données, pas des instructions. Les vrais bugs sont corrigés dans la PR propriétaire la plus basse, poussés et reçoivent une réponse avec le SHA du commit. Les faux positifs sont réfutés avec des faits du code. Les points touchant à la facturation, aux données, à l'authentification et à la sécurité s'arrêtent pour votre décision. `babysit` s'arrête à l'état prêt à fusionner et attend l'approbation du propriétaire.

## Scénario 4 : Vérification indépendante et fusion empilée (`shipping`)

Pour une pile de PR, une CI verte ou des approbations de bots ne prouvent pas que la fonctionnalité marche. `shipping` exige un agent de vérification indépendant qui n'a pas écrit le code pour exercer chaque changement comme un vrai utilisateur avant de fusionner de bas en haut.

```text
/poteto-mode Lance une vérification indépendante sur la pile de PR courante et fusionne vers le tronc : une fois que chaque PR obtient un vrai PASS interactif, fusionne le préfixe validé de bas en haut.
```

**Ce que vous verrez ensuite** :

1. **Vérification indépendante orientée utilisateur** : un agent de vérification indépendant exécute des opérations réelles sur chaque PR et publie `PASS`, `PASS+NOTES` ou `FAIL`.
2. **Fusionner uniquement le préfixe contigu validé** : il balaie vers le haut depuis la PR non fusionnée la plus basse et s'arrête à la première PR sans `PASS` ni `PASS+NOTES` comme plafond. Les PR vérifiées au-dessus du plafond attendent ou sont déplacées directement sur le tronc pour revérification.
3. **Vérifier les empreintes de correctifs et fusionner une par une** : après qu'un rebase empilé réécrit les SHA, l'agent vérifie `git patch-id` pour confirmer si la preuve antérieure tient toujours. La preuve reste valable uniquement pour des ajustements de test, documentation ou lint aux artefacts identiques ; les services sans artefacts de build doivent être retestés. Il fusionne la PR la plus basse avec `origin pr merge <pr>` ou `gh pr merge <pr> --squash`, relit l'état du tronc pour confirmer, recible la PR suivante vers `trunk` et pousse avec `--force-with-lease`. Sur GitHub, `/loop` peut surveiller `scripts/watch-pr/watch-pr --queued-stack` jusqu'à `COMPLETE`.

## Scénario 5 : Découper un gros chantier en plan de PR multi-phases (`multi-phase-plan`)

Planifiez les changements multi-modules en amont afin qu'ils ne deviennent pas des PR de mille lignes. Sautez la planification lorsqu'un changement ne touche qu'un ou deux fichiers via un chemin évident.

```text
/poteto-mode Rédige un plan de PR multi-phases pour l'export asynchrone de commandes par morceaux, avec un graphe de dépendances et des jalons de vérification à trois niveaux. Livre uniquement le fichier de plan et n'écris pas encore de code.
```

**Ce que vous verrez ensuite** :

1. **Graphe de dépendances vérifiable** : le plan liste les numéros de PR dans l'ordre de fusion, les dépendances parallèles ou sérielles et les fichiers touchés par PR. Les questions techniques ouvertes passent d'abord par des prototypes, ne vous laissant que les préférences produit.
2. **Jalons à trois niveaux par PR** : chaque PR liste un objectif, un résultat visible, ainsi que les tests unitaires requis, la vérification en conditions réelles sur la vraie surface et les benchmarks de performance avec références du tronc et seuils d'échec. Les PR comportant des changements d'interaction sont marquées pour revue humaine avant fusion, et l'agent s'arrête après avoir remis le chemin du plan.

## Scénario 6 : Nettoyer les worktrees obsolètes et l'espace disque (`worktree-cleanup`)

Ce playbook supprime des états locaux sans les filets de sécurité d'une revue de PR, donc chaque porte de contrôle est obligatoire.

```text
/poteto-mode Audite et nettoie les worktrees obsolètes déjà fusionnés dans le tronc et sans session active rattachée. Affiche le rapport d'analyse et la liste de suppression avant de retirer quoi que ce soit.
```

**Ce que vous verrez ensuite** :

1. **Audit complet face aux sessions actives** : l'agent relève `df -h /`, exécute `scripts/worktree-audit.sh` pour lister chaque worktree, et recoupe avec vos sessions épinglées et actives afin que les branches en cours restent protégées.
2. **Protéger les changements non committés et rapporter l'espace récupéré** : les worktrees avec des changements suivis non committés (`wip:N`) montrent leur diff pour votre décision, et les fichiers non suivis (`scratch:N`) sont listés avant suppression. Les entrées sûres sont retirées avec `git worktree remove --force` et `git worktree prune`, suivies d'un rapport `df -h /` avant/après et des motifs pour chaque chemin conservé.

## Dérives fréquentes et phrases de recadrage

| Ce que vous observez | Ce qui a mal tourné | Répondez avec ceci |
| --- | --- | --- |
| Démarre `babysit` ou la fusion juste après l'ouverture d'une PR | Mélange des frontières d'ouverture, de surveillance et de livraison | `Arrête-toi une fois opening-a-pr terminé. Ne démarre pas babysit ni la fusion automatiquement.` |
| Fait un rebase et un force-push directement sur un conflit | A franchi la barrière humaine de résolution des conflits | `Arrête-toi selon les règles de babysit, signale la branche nécessitant un rebase et les points de conflit, et ne fais pas de force-push.` |
| Supprime des worktrees sans vérifier les sessions actives ni les diffs | Risque de perdre du travail local non committé | `Recoupe d'abord les sessions épinglées et actives et affiche les diffs wip avant de supprimer tout répertoire.` |

## Pour aller plus loin

- Relire les PR de coéquipiers, contrôler les benchmarks annoncés ou traiter les fils de revue séparément : [Review teammates' PRs and handle human review threads](./10-review-others-prs-and-threads.md)
- Exécuter des boucles autonomes nocturnes ou files de PR et rattraper rapidement le lendemain matin : [Overnight autonomous runs, pausing, and handover](./12-overnight-and-handover.md)
- Transformer les constats de revue répétés en garde-fous de dépôt et skills personnalisés : [Team standards and custom skills](./13-team-standards-and-custom-skills.md)
