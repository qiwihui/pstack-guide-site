---
title: "Comprendre une base de code inconnue, les responsabilités et l'historique de conception"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie II · Développement quotidien et vérification"
chapter: "05"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/02-understand-unfamiliar-code.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/02-understand-unfamiliar-code.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Comprendre une base de code inconnue, les responsabilités et l'historique de conception

Modifier du code que vous ne comprenez pas est le moyen le plus rapide d'introduire des régressions subtiles, et cela vaut autant pour les humains que pour les agents. Les modifications par IA échouent généralement pour l'une des deux raisons suivantes : soit l'agent a mal compris votre objectif, soit il a agi sans contexte suffisant. [Cadrer les prompts et orienter le travail](01-frame-prompts-and-steer.md) résout le premier problème. Ce guide traite le second grâce à cinq compétences de compréhension en lecture seule de `pstack`.

## Choisir la bonne compétence selon votre question

Avant de modifier un code que vous ne maîtrisez pas, choisissez le point d'entrée en lecture seule adapté à votre question :

| Commande | Quand l'utiliser | Preuves consultées | Ce qu'elle renvoie |
| --- | --- | --- | --- |
| `/how` | Fonctionnement d'un sous-système, couche ou paquet qui porte une nouvelle logique | Code source actif et chaînes d'appels | Architecture de niveau senior, flux d'exécution et recommandations de placement |
| `/why` | Raisons de conception, post-mortems d'incident, seuils historiques | Commits Git, discussions de PR et historique des modifications | Piste de décision sourcée distinguant faits, inférences et zones d'ombre |
| `/teach` | Comprendre en profondeur un sous-système, une PR ou le choix d'un agent | Exécute `/how` et `/why` en parallèle et synthétise les deux | Explication en langage clair accompagnée de diagrammes progressifs |
| `/recall` | Reprendre un travail récent, des décisions antérieures et des bugs actifs | Discussions locales récentes, tickets partagés et état réel du dépôt | Synthèse concise de statut, fils étiquetés et une prochaine étape concrète |
| `/reframe` | Décoder des patterns anciens inhabituels avant de demander une modification à l'IA | Votre description et les fichiers associés du dépôt | 8 à 12 termes experts, modèles issus de domaines voisins et une reformulation |

## Retracer le comportement à l'exécution et les responsabilités (`/how`)

Lorsque vous reprenez un module inconnu ou ajoutez une nouvelle logique dans un dépôt existant, les erreurs les plus courantes consistent à placer le code dans la mauvaise couche, à dupliquer un utilitaire existant ou à manquer un invariant caché dans la chaîne d'appels. Posez directement votre question exacte à `/how`, qu'elle porte sur le flux d'exécution ou sur le placement et les responsabilités.

```text
/how Comment dédupliquons-nous les notifications sortantes ? Y a-t-il une requête N+1 lors du chargement des abonnés ? Si j'ajoute un filtrage par heures calmes par utilisateur, quel paquet et quelle couche doivent en porter la responsabilité ?
```

**Ce que vous verrez ensuite** :

1. L'agent lance un unique sous-agent en lecture seule pour explorer la base de code sans modifier aucun fichier.
2. La réponse explique le flux d'appels à l'exécution, les structures de données clés et les comportements non évidents au niveau d'un ingénieur senior qui vous intègre à l'équipe, et vous indique clairement quel paquet et quelle couche doivent porter la nouvelle logique et pourquoi.

## Retracer les choix de conception, les post-mortems et les seuils historiques (`/why`)

Le code source ne montre que ce que fait le système aujourd'hui. Il ne peut pas vous dire pourquoi une limite de nouvelles tentatives a été fixée à 5, ni si une branche de repli étrange provient d'une ancienne panne en production. Plutôt que de laisser un agent deviner à partir du code actuel, utilisez `/why` pour lire l'historique.

```text
/why Pourquoi la limite de nouvelles tentatives du webhook de paiement a-t-elle été fixée à 5 ? Cela vient-il d'un post-mortem d'incident ou d'une estimation approximative, et cette contrainte est-elle toujours valable aujourd'hui ?
```

**Ce que vous verrez ensuite** :

1. L'agent lit les commits qui ont introduit le code, les discussions de PR, les révisions ultérieures et les traces liées plutôt que de deviner à partir du seul code.
2. La réponse cite ce que les auteurs ont réellement écrit, signale explicitement ses propres inférences comme telles et précise ce à quoi l'historique ne répond pas. Découvrir que personne n'a jamais consigné de raison est déjà une information utile en soi.

`/why` et `/how` se combinent proprement. Lorsque vous soupçonnez qu'un code confus dissimule des contraintes historiques, demandez à l'agent d'exécuter d'abord `/why` puis `/how` afin de voir à la fois l'historique et le flux d'exécution actuel.

## Construire une réelle compréhension avec des explications claires (`/teach`)

Parfois, un bref résumé ne suffit pas. Vous avez besoin d'un modèle mental solide avant d'effectuer une modification risquée, ou vous voulez vérifier qu'une PR corrige une cause racine plutôt qu'un symptôme. Exécutez `/teach` avec une formulation de type « convainquez-moi » afin que l'explication devienne un argumentaire vérifiable.

```text
/teach Expliquez-moi étape par étape comment cette PR modifie les nouvelles tentatives des tâches. Convainquez-moi qu'elle corrige la cause racine plutôt que de masquer un symptôme.
```

**Ce que vous verrez ensuite** :

1. L'agent se repère dans le code touché, exécute `/how` et `/why` en parallèle (ou seulement l'un des deux pour une petite modification), puis fusionne les constats en langage clair tout en conservant les nuances de certitude de `/why`.
2. Dès que trois éléments mobiles ou plus interagissent, il construit une courte série de diagrammes progressifs qui ajoutent une pièce à la fois au lieu de livrer un immense schéma d'un seul bloc à la fin.

`/teach` fonctionne aussi très bien sur les propres décisions de l'agent, par exemple en lui demandant d'expliquer pourquoi il a choisi telle structure plutôt qu'une file d'attente et quels compromis il a faits. Obliger l'agent à justifier son propre choix le force à retourner dans le code pour étayer chaque affirmation par des preuves.

## Reconstruire le contexte préalable avant de modifier (`/recall`)

Lorsque vous ou votre équipe avez travaillé sur un secteur la semaine dernière et qu'un nouveau bug ou suivi arrive aujourd'hui, démarrer une nouvelle discussion laisse l'agent aveugle aux décisions passées, aux tentatives échouées et aux correctifs annulés. Exécutez `/recall` avant de toucher au code.

```text
/recall Faites-moi le point sur le travail d'export de la semaine dernière, ce qui a cassé ou été annulé par revert, et les erreurs encore actives en production, puis lisez ce nouveau ticket.
```

**Ce que vous verrez ensuite** :

1. L'agent verrouille le périmètre (par défaut les 7 derniers jours dans l'espace de travail actif), balaie en parallèle vos transcriptions de discussions locales récentes ainsi que les enregistrements partagés (tickets, correctifs précédents, suivi d'erreurs), puis vérifie les branches et les PR en direct avec `git` et `gh`.
2. Il restitue une synthèse en quatre parties : un condensé d'au plus 5 points, une ligne par fil avec une étiquette de statut fixe (comme `[merged #N]`, `[open PR #N]`, `[in flight <branch>]` ou `[reverted #N]`), les problèmes récurrents et tentatives annulées, et une prochaine action concrète.

Si vous souhaitez reprendre une discussion ou une branche inachevée spécifique plutôt que de rassembler du contexte transversal, utilisez le playbook `session-pickup` dans `/poteto-mode` au lieu de `/recall`.

## Nommer les patterns anciens inhabituels avant de les modifier (`/reframe`)

En lisant du code ancien, vous tombez souvent sur un pattern inconnu que vous ne savez décrire que par sa mécanique, comme écrire une ligne dans une table de statut au sein d'une transaction métier puis l'interroger depuis un worker en arrière-plan. Demander à une IA de modifier ce pattern avec des termes informels conduit à des rustines fragiles. Exécutez d'abord `/reframe` pour obtenir le vocabulaire établi de l'industrie.

```text
/reframe À chaque fois que le service de commande met à jour une table de commandes, il insère une ligne dans pending_events dans la même transaction, et un worker cron interroge cette table pour pousser les mises à jour en aval. Comment s'appelle ce pattern, et quels pièges faut-il surveiller lors de sa modification ?
```

**Ce que vous verrez ensuite** :

1. Si votre description peut correspondre à plusieurs problèmes, il liste d'abord les candidats et les signaux permettant de les distinguer, puis enseigne 8 à 12 termes à fort levier liés à votre code (ici en pointant vers le pattern transactional outbox, la livraison at-least-once et les consommateurs idempotents) avec des références vérifiées.
2. Il emprunte des solutions à 2 ou 3 domaines voisins en précisant les limites de chaque analogie, nomme les angles morts que vous n'avez pas mentionnés et réécrit votre description avec les termes experts afin que votre prochain prompt `/architect` ou `/poteto-mode` cible le véritable mécanisme.

## Pour aller plus loin

- Une fois le code compris et lorsque vous êtes prêt à rédiger un prompt de tâche précis, passez à [Cadrer les prompts et orienter le travail](01-frame-prompts-and-steer.md).
- Lorsque vous êtes prêt à concevoir de nouvelles interfaces ou frontières au-dessus de ce module, lisez [Verrouiller les contrats, l'architecture et les prototypes avant de coder](03-design-contracts-and-prototypes.md).
- Si votre lecture révèle un défaut actif, passez à [Diagnostiquer et corriger les bugs avec `/poteto-mode`](04-investigate-and-fix-bugs.md).
- Si vous passez en revue la PR d'un collègue ou un long fil de discussion, consultez [Relire les PR des autres, trier les fils et vérifier les gains de performance annoncés](10-review-others-prs-and-threads.md).
