---
title: "Démarrer /poteto-mode, affiner les prompts et recadrer en cours d'exécution"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie I · Prise en main et principes"
chapter: "03"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/01-frame-prompts-and-steer.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/01-frame-prompts-and-steer.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Démarrer `/poteto-mode`, affiner les prompts et recadrer en cours d'exécution

Deux erreurs reviennent fréquemment lorsqu'on donne des instructions à une IA : rester trop vague ou tout microgérer étape par étape. Dire simplement « optimise ceci » force l'agent à deviner les critères d'acceptation, tandis que figer en dur les étapes et l'ordre des compétences casse les portes intégrées aux Playbooks. Ce guide explique quand activer `/poteto-mode`, comment interroger `/poteto-help` sans dépenser de jetons d'exécution, comment affiner ses prompts avant de coder et comment recadrer en une phrase.

## Démarrer `/poteto-mode`, changer de tâche et éviter les retouches triviales

Vous pouvez déclencher `/poteto-mode` de deux façons :

- **Déclenchement sur un seul tour (appuyez sur `Enter`)** : sélectionnez `/poteto-mode` et appuyez sur `Enter`. Les règles ne s'appliquent qu'à ce tour et s'estompent à mesure que la discussion s'allonge, ce qui convient aux petites tâches isolées.
- **Mode personnalisé (appuyez sur `Option+Enter` ou `Alt+Enter`)** : mettez `/poteto-mode` en surbrillance dans le menu des compétences et appuyez sur `Option+Enter` sous macOS ou `Alt+Enter` sous Windows (ou cliquez sur « Use as Mode »). Il reste actif à chaque tour jusqu'à ce que vous le quittiez (pris en charge dans la fenêtre Cursor Agents et la CLI ; dans des clients comme Antigravity, incluez `/poteto-mode` au début de chaque nouvelle tâche).

**Évitez `/poteto-mode` pour les petites retouches évidentes** : corriger une faute de frappe, ajuster une ligne de texte ou faire un petit changement local évident relève d'une discussion normale. `/poteto-mode` lance des sous-agents et exécute des portes de vérification, réservez-le donc aux travaux qui demandent de la rigueur (voir [Limites de coûts, mises à niveau et FAQ de dépannage](14-cost-boundaries-and-troubleshooting.md)).

Lorsque vous passez à un sujet sans lien dans la même conversation, commencez par `new task` :

```text
/poteto-mode new task. Trouvez pourquoi les préférences utilisateur restent dans le cache local après la déconnexion. Effectuez uniquement une analyse en lecture seule et ne modifiez aucun code.
```

**Ce que vous verrez ensuite** : `new task` abandonne la liste de contrôle précédente et associe un nouveau Playbook d'analyse en lecture seule. Tant que le sujet reste le même, de courtes relances comme `continue` ou `work until done` font avancer la liste de contrôle active.

## Interroger d'abord `/poteto-help` sans dépenser de jetons d'exécution

Lorsque vous ne savez pas quelle compétence, quel Playbook ou quelle option de configuration convient à une tâche, demandez à `/poteto-help` au lieu de tenter au hasard avec `/poteto-mode`. `/poteto-help` reste en lecture seule : il ne modifie jamais le code, ne démarre pas d'exécution et ne consomme pas de jetons de sous-agents. Il choisit la bonne compétence et vous remet un prompt prêt à copier et envoyer.

```text
/poteto-help Je dois ajouter des contrôles de déduplication concurrente à notre point de terminaison webhook de paiement et je ne sais pas avec quelle compétence ou quel Playbook commencer. Recommandez une approche et donnez-moi un prompt à copier.
```

**Ce que vous verrez ensuite** : l'agent explique uniquement quoi choisir et comment formuler la demande sans démarrer le travail. Si `/setup-pstack` ou une compétence de vérification du projet manque alors qu'elle est pertinente, il le signale aussi, puis renvoie un unique prompt copiable pour `/poteto-mode`.

## Énoncer l'objectif et les critères d'acceptation plutôt que lister des compétences

Des phrases simples indiquant ce qu'il faut résoudre et comment le vérifier valent mieux qu'une longue spécification. Incluez jusqu'à cinq éléments :

1. **Objectif** : ce qui est cassé actuellement, ou quelle capacité vous voulez ajouter.
2. **Critères d'acceptation** : une vérification claire succès/échec (« rends-le meilleur » ou « fais-le tourner pendant deux heures » ne compte pas).
3. **Preuves de vérification** : sortie brute de commande, capture vidéo des étapes d'interface, lignes enregistrées en base ou métriques avant et après.
4. **Indices connus** : symptômes observés, étapes de reproduction, extraits de journaux ou identifiants de tickets pour éviter une recherche à l'aveugle.
5. **Contraintes réelles** : règles telles que « reproduire d'abord », « lecture seule, ne pas modifier le code », « aucun changement de comportement externe » ou « confirmer avant d'éditer ».

```text
/poteto-mode La tâche de clôture sur expiration de commande envoie des notifications en double lorsqu'elle est déclenchée en parallèle ; la tâche 3042 en environnement de test a reproduit ce problème. Reproduisez-le d'abord en local, trouvez la cause racine et corrigez-le sans poser de verrou au hasard. Critères d'acceptation : exécuter 20 déclenchements simultanés n'envoie qu'une seule notification. Collez la sortie du script de test de charge avant et après le correctif.
```

Laissez deux choses de côté : **ne dictez pas comment travailler et ne listez pas les compétences dans l'ordre** (les Playbooks enchaînent déjà les portes, et imposer un ordre manuel fait souvent sauter des contrôles ; ne nommez une compétence que pour remplacer une étape par défaut), et **gardez votre hypothèse sur la cause pour vous** jusqu'à ce que l'agent ait reformulé le problème, afin qu'il ne restreigne pas sa recherche autour de votre supposition.

## Quatre façons d'affiner votre prompt avant d'éditer le code

Lorsqu'un besoin est flou ou que le contexte manque de clarté, utilisez ces quatre compétences en lecture seule pour cadrer le problème avant d'éditer le code. Aucune ne touche aux fichiers ; choisissez selon l'endroit où vous bloquez :

| Où vous en êtes | Utiliser | Ce que vous obtenez |
| --- | --- | --- |
| L'entrée est confuse (un long ticket, un fil de discussion) et vous craignez que l'IA la comprenne de travers | `/in-your-own-words` | Une reformulation de l'objectif et des limites pour que vous puissiez la corriger |
| Vous savez quoi construire mais suspectez que la demande est trop superficielle | `/sharpen` | Ce qu'un ingénieur senior vérifierait aussi, plus un prompt réécrit |
| Vous savez décrire le symptôme sans pouvoir le nommer, donc vous ne savez pas quoi chercher | `/reframe` | Des termes experts, des solutions issues de domaines voisins et votre description réécrite avec ces termes |
| Vous ne comprenez pas le code que vous allez modifier | `/teach` | Comment le code actuel fonctionne et pourquoi il a été conçu ainsi |

Vous pouvez les enchaîner : reformulez d'abord si l'entrée est confuse, lancez `/reframe` si vous ne savez pas nommer le problème, puis `/sharpen` pour approfondir la demande avant d'envoyer le résultat à `/poteto-mode`. Sautez cette phase d'affinage lorsque la demande est déjà claire.

### 1. Vérifier la compréhension avec `/in-your-own-words`

Face à un rapport de bug confus ou à un long fil de discussion, demandez d'abord à l'agent de reformuler l'objectif et les limites en termes simples :

```text
/in-your-own-words Lisez le fil du ticket ci-dessus et reformulez en termes simples le véritable objectif et le problème à résoudre. Ne modifiez encore aucun code.
```

**Ce que vous verrez ensuite** : l'agent ne crée aucun fichier et ne modifie aucun code, renvoyant seulement une reformulation simple. Corriger une mauvaise lecture en une phrase coûte bien moins cher que de jeter un code erroné.

### 2. Approfondir votre prompt avec `/sharpen`

Quand votre demande semble trop superficielle, utilisez `/sharpen` pour l'approfondir sans élargir le périmètre :

```text
/sharpen Ajoutez un mécanisme de repli sur cache local à notre module de chargement de configuration.
```

**Ce que vous verrez ensuite** : sans rien implémenter, l'agent fournit quatre évaluations (quel détail supplémentaire un ingénieur expérimenté surveille, quelles sources brutes lire d'abord, quelles méthodes et quels outils s'appliquent, et quelle preuve externe valide le résultat), puis produit un prompt réécrit qui laisse les choix vérifiables par expérience aux prototypes et les décisions produit entre vos mains.

Voici à peu près comment le prompt évolue (à titre d'exemple ; le résultat réel dépend de votre code) :

```text
Avant : Ajoutez un mécanisme de repli sur cache local à notre module de chargement de configuration.

Après : Lorsque le service de configuration est indisponible, le chargeur de configuration doit basculer sur un cache local pour que l'application puisse tout de même démarrer.
Lisez d'abord le code actuel de chargement de configuration et les notes d'incident récentes du service de configuration pour confirmer les modes de défaillance (délai expiré, réponse vide, version obsolète).
Pour l'emplacement du cache, sa durée d'expiration et le comportement en cas de corruption, construisez un prototype minimal pour chaque choix qu'une expérience peut trancher et recommandez-en un.
Critère d'acceptation : avec le service de configuration déconnecté, l'application démarre depuis le cache ; après son rétablissement, l'application récupère la nouvelle configuration. Collez les journaux d'exécution réels pour les deux étapes.
Le déclenchement d'une alerte lors du repli et l'ancienneté acceptable d'une configuration relèvent de décisions produit. Listez-les pour que je choisisse.
```

**Une fois la réécriture reçue** : supprimez les parties inutiles, répondez aux questions produit listées et collez le prompt modifié dans `/poteto-mode`. Le transmettre tel quel laisse ces choix produit ouverts, de sorte que l'agent s'arrêtera quand même pour poser la question.

### 3. Ajouter les termes techniques avec `/reframe`

Lorsque vous savez décrire un symptôme sans pouvoir le nommer avec le vocabulaire du métier, passez la description et les fichiers associés à `/reframe` :

```text
/reframe Sur notre page de synchronisation des données sur réseau faible, les saisies locales non enregistrées du formulaire et les mises à jour envoyées par le serveur s'écrasent mutuellement.
```

**Ce que vous verrez ensuite** : si le symptôme est ambigu, l'agent liste d'abord des catégories de problèmes candidates et des signaux distinctifs. Il donne ensuite de 8 à 12 termes techniques classés (avec définitions, liens vérifiés vers des projets open source ou des articles, et la façon d'utiliser chaque terme dans les prompts), emprunte des solutions à 2 ou 3 domaines voisins en précisant où les analogies atteignent leurs limites, signale les points oubliés et réécrit votre description avec les nouveaux termes.

La description change à peu près ainsi (à titre d'exemple) :

```text
Avant : Sur notre page de synchronisation des données sur réseau faible, les saisies locales non enregistrées du formulaire et les mises à jour envoyées par le serveur s'écrasent mutuellement.

Après : La page de synchronisation présente un conflit d'écriture concurrente : le brouillon local de l'utilisateur (mise à jour optimiste) et la version poussée par le serveur ne disposent d'aucune détection de conflit, si bien que la dernière reçue écrase l'autre (last-write-wins).
Ajoutez un numéro de version à chaque enregistrement et comparez-le avec le brouillon local lorsqu'une mise à jour serveur arrive. Fusionnez automatiquement les champs sans conflit ; lorsque le même champ entre en conflit, conservez les deux valeurs et laissez l'utilisateur choisir.
Point non mentionné mais utile à confirmer : si plusieurs modifications effectuées hors ligne doivent être rejouées dans l'ordre.
```

**Une fois les termes obtenus** : envoyez directement le prompt réécrit à `/poteto-mode`, ou repassez-le une fois dans `/sharpen`. Des termes comme « conflit d'écriture concurrente » et « vérification de version » orientent l'agent vers des schémas éprouvés plutôt que vers un correctif bricolé.

### 4. Apprendre le code et les arbitrages avec `/teach`

Avant de modifier un module inconnu, ou lorsque vous voulez la preuve qu'un correctif proposé s'attaque à la cause racine, lancez `/teach`. Il exécute `/how` (mécanique) et `/why` (historique) en parallèle et explique les deux avec des schémas progressifs :

```text
/teach Expliquez comment le middleware d'authentification valide les sessions aujourd'hui, et pourquoi la liste des permissions n'a pas été placée directement dans le jeton.
```

**Ce que vous verrez ensuite** : l'agent reste en lecture seule et explique clairement le flux d'exécution ainsi que les arbitrages de conception passés, vous aidant à placer la nouvelle logique dans la bonne couche.

## Recadrer en une phrase lorsque l'exécution dévie

`/poteto-mode` charge l'index des principes au début de la discussion. Si l'exécution prend des raccourcis ou dévie en cours de route, envoyez une courte phrase rappelant votre objectif ou nommant le principe ; l'agent indiquera quelle décision a changé :

| Dérive observée | Répondez avec ce message |
| --- | --- |
| L'agent commence à modifier des fichiers avant que vous ayez demandé des changements de code | `Mon objectif en ce moment est uniquement de reproduire le problème, pas de modifier le code. Annulez vos modifications et revenez à la reproduction.` |
| L'agent signale uniquement que la compilation a réussi, sans vraie sortie d'exécution | `Appliquez le principe prove-it-works. Collez la vraie sortie de la commande ou du point de terminaison, pas seulement les journaux de compilation.` |
| L'agent ajoute des vérifications de valeur nulle aux sites d'appel sans chercher la cause racine | `Appliquez le principe fix-root-causes. Utilisez des preuves d'exécution pour localiser où l'erreur se produit en premier, puis corrigez-la à la source.` |
| L'agent s'arrête pour demander confirmation sur une petite modification réversible | `Appliquez le principe never-block-on-the-human. Adoptez une option raisonnable pour les changements réversibles et rendez compte du résultat.` |
| L'agent empile du nouveau code par-dessus du code mort ou des garde-fous spéculatifs | `Appliquez le principe subtract-before-you-add. Supprimez d'abord le code mort et les validateurs redondants, puis construisez sur une base plus simple.` |
| L'agent ajoute des fonctions enveloppes à un seul appelant ou un état mutable difficile à tracer | `Appliquez le principe minimize-reader-load. Intégrez en ligne les enveloppes passe-plat et réduisez la portée de l'état mutable.` |
| L'agent conserve une couche de compatibilité interne héritée au lieu de migrer les appelants | `Appliquez le principe migrate-callers-then-delete-legacy-apis. Migrez tous les appelants et supprimez l'ancienne API dans la même vague.` |

## Pour aller plus loin

- Tracez des chemins de code inconnus et vérifiez le rayon d'impact avant d'éditer dans [Comprendre un code inconnu, la propriété du code et l'historique de conception](02-understand-unfamiliar-code.md).
- Figez les interfaces et les options concurrentes avant de coder dans [Figer les contrats, l'architecture et les prototypes avant de coder](03-design-contracts-and-prototypes.md).
- Ajustez les budgets de modèles, maîtrisez la consommation de jetons et résolvez les problèmes de configuration courants dans [Limites de coûts, mises à niveau et FAQ de dépannage](14-cost-boundaries-and-troubleshooting.md).
- Parcourez les 24 principes d'ingénierie et leurs cas d'application dans la [Référence des 24 principes d'ingénierie](../reference/03-principles-reference.md).
