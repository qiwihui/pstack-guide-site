---
title: "Diagnostiquer et corriger les bugs avec /poteto-mode"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie II · Développement quotidien et vérification"
chapter: "07"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/04-investigate-and-fix-bugs.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/04-investigate-and-fix-bugs.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Diagnostiquer et corriger les bugs avec `/poteto-mode`

Lorsque vous demandez directement à une IA de corriger un bug, elle lit souvent quelques lignes de code, devine une cause et ajoute des vérifications de valeur nulle. Ces rustines masquent l'erreur en surface, mais elles dissimulent le vrai problème.

`/poteto-mode` est le point d'entrée principal pour les tâches dans `pstack`. Il sélectionne le playbook adapté à votre prompt et impose à l'agent de prouver le bug par une sortie réelle à l'exécution avant d'identifier la cause racine et de vérifier le correctif. Ce guide couvre quatre étapes de débogage : l'enquête en lecture seule, le diagnostic sur processus actif, la reproduction et correction de bugs, ainsi que l'usage de `/tdd` et la gestion des tests instables.

## Scénario 1 : Enquête de code en lecture seule (`investigation`)

Utilisez l'enquête en lecture seule lorsque vous voulez comprendre pourquoi une logique échoue ou quels modules une modification affecte avant de décider d'éditer le code. Si votre prompt indique « enquête en lecture seule, ne modifiez aucun code », `/poteto-mode` sélectionne le playbook `investigation`. Il restitue uniquement ses constats et ne touche à aucun fichier.

```text
/poteto-mode Enquêtez sur la raison pour laquelle le point de terminaison de connexion utilisateur renvoie parfois 401. Menez uniquement une enquête en lecture seule et ne modifiez aucun code. Listez les chemins de fichiers impliqués, le flux de validation du jeton et les branches qui déclenchent 401.
```

**Ce que vous verrez ensuite** :

1. L'agent remonte la chaîne d'appels depuis la fonction d'entrée. Si vous demandez pourquoi le code a été écrit ainsi, il exécute `/why` pour vérifier la raison historique de conception.
2. La réponse finale fournit une conclusion claire avec les chemins de fichiers concernés, ou un tableau comparant les options et compromis. Le `git status` du dépôt reste propre, et l'agent ne crée ni branche ni PR.

Si vous voulez seulement un aperçu rapide du fonctionnement d'un module sans lancer une enquête complète, exécutez directement `/how` (voir [Comprendre une base de code inconnue, les responsabilités et l'historique de conception](02-understand-unfamiliar-code.md)).

**Lorsque vous ne savez pas nommer le problème, commencez par `/reframe`** : certains bugs ne peuvent être décrits que par leur symptôme, comme « lorsque deux personnes modifient la même commande, la dernière qui enregistre écrase les modifications de l'autre », sans savoir comment ce problème s'appelle ni où chercher. Confiez d'abord le symptôme à `/reframe` :

```text
/reframe Lorsque deux personnes modifient la même commande en même temps, la dernière qui enregistre écrase les champs modifiés par l'autre personne, sans aucun avertissement.
```

Il vous donne le nom consacré dans l'industrie pour ce type de problème (ici une « mise à jour perdue » ou *lost update*, généralement corrigée par un verrouillage optimiste et une vérification de version) et réécrit votre description avec ces termes. Transmettez cette description réécrite à `/poteto-mode` pour l'enquête : l'agent vérifiera directement si le point de terminaison d'enregistrement contrôle la version, au lieu d'ajouter un avertissement côté frontend et de s'arrêter là.

## Scénario 2 : Diagnostic sur processus actif (`runtime-forensics`)

Certains problèmes n'apparaissent pas dans le code source statique, comme une utilisation CPU à 100 % au repos, une croissance continue de la mémoire ou des animations saccadées. Dans ces cas, demandez à l'agent d'inspecter le processus en cours d'exécution plutôt que de deviner à partir des fichiers sources. Le playbook `runtime-forensics` exige que l'agent collecte d'abord des données d'exécution en direct et relie les anomalies aux numéros de ligne source.

```text
/poteto-mode Le processus worker en arrière-plan local reste à 100 % de CPU au repos. Suivez le workflow runtime forensics pour capturer un profil CPU en direct. Trouvez les piles d'appels les plus actives et leurs numéros de ligne source. Montrez d'abord les preuves diagnostiques et ne modifiez aucun code.
```

Ici, un « profil CPU » enregistre le temps d'exécution échantillonné des fonctions, et un « instantané de tas » (*heap snapshot*) capture l'occupation mémoire courante.

**Ce que vous verrez ensuite** :

1. L'agent démarre le processus cible ou s'y attache et capture un véritable fichier de profil ou d'instantané. Il confie les données brutes à un sous-agent pour en extraire les piles d'appels clés afin que les sorties volumineuses ne saturent pas votre fenêtre de conversation.
2. La réponse indique le chemin du fichier de profil, les noms des fonctions critiques et les numéros de ligne source correspondants. L'agent ne modifie aucun code tant que vous ne l'avez pas confirmé.

## Scénario 3 : Reproduire et corriger les bugs (`bug-fix`)

Lorsque vous confirmez qu'un bug doit être corrigé, indiquez à `/poteto-mode` les symptômes, les étapes pour le déclencher et le résultat attendu. Il choisit le playbook `bug-fix` et interdit à l'agent de deviner une correction.

```text
/poteto-mode Lors du tri de la liste de produits par prix croissant avec pagination, des articles disparaissent à la page 2 si plusieurs produits partagent le même prix. Reproduisez d'abord cela sur le point de terminaison local, trouvez la cause racine, corrigez-la et collez la sortie curl avant et après la correction.
```

**Ce que vous verrez ensuite** :

1. **Reproduire d'abord en local.** L'agent déclenche lui-même le bug dans un environnement réel, par exemple en appelant l'API locale, en lançant une commande CLI ou en ouvrant la page. Il ne vous demande pas d'exécuter la reproduction à sa place.
2. **Isoler par recherche dichotomique.** L'agent liste les causes candidates et les écarte une par une à l'aide de journaux ou de points d'arrêt jusqu'à obtenir une preuve concrète à l'exécution. Si deux modifications sous une même hypothèse échouent à corriger le bug, il s'arrête, abandonne cette hypothèse et reprend l'enquête.
3. **Verrouiller les interfaces avant de corriger.** Si le correctif modifie des interfaces de fonctions entre plusieurs fichiers, l'agent exécute `/architect` pour confirmer la structure avant d'éditer. Lorsqu'un chemin de test local léger existe, il écrit d'abord un test de non-régression qui échoue, puis applique la correction par-dessus.
4. **Retester dans le même environnement.** Après la correction, l'agent relance la vérification exactement dans l'environnement où il a reproduit le bug. Il colle la sortie brute montrant l'échec avant la correction et le succès après.

## Scénario 4 : Piloter les corrections avec `/tdd` et gérer les tests instables

Lorsqu'un bug dispose d'une cible de test locale claire et peu coûteuse, appelez `/tdd` pour ancrer la correction dans un cycle rouge, vert, puis refactorisation. Une fois le bug clairement posé dans le contexte, même un prompt aussi court que `/tdd implement` suffit :

```text
/tdd implement Pour les articles manquants lors de la pagination de produits à prix égal, écrivez d'abord le plus petit test de non-régression qui échoue et confirmez pourquoi il échoue, appliquez la correction minimale jusqu'à ce qu'il passe au vert, puis nettoyez et collez les sorties de test avant et après.
```

**Ce que vous verrez ensuite** :

1. **Rouge, vert, puis propre.** L'agent choisit le fichier de test existant le plus proche, écrit un test ciblé qui encode le comportement attendu (sans refléter l'implémentation actuelle), vérifie qu'il échoue pour la raison prévue, applique la plus petite correction de production, relance jusqu'au vert et refactorise légèrement sans affaiblir les assertions existantes.
2. **Limite claire : préférer aucun nouveau test à un mauvais test.** Si l'ajout d'un test unitaire exige une mise en place lourde du harnais, des mocks fragiles, une infrastructure bout-en-bout lente ou un large remaniement de fixtures sans rapport, `/tdd` évite de forcer un test unitaire et utilise à la place la vérification exécutable réelle la plus proche (script ciblé, commande CLI de reproduction, automatisation navigateur ou assertion sur les journaux).
3. **Gérer les tests instables.** Pour les échecs intermittents, l'agent rend d'abord le test déterministe (en contrôlant les horloges, graines aléatoires ou déclencheurs d'ordonnancement) et documente le signal exact verrouillé avant d'appliquer la correction. Si une preuve d'échec préalable ne peut pas être produite de manière déterministe, il explique pourquoi et nomme la vérification de non-régression la plus proche utilisée à la place.

## Comment corriger l'IA lorsqu'elle saute des étapes

Même avec `/poteto-mode` activé, un agent saute parfois des étapes. Dès que vous repérez l'un de ces signaux, copiez la réponse correspondante et envoyez-la sans réécrire tout votre prompt :

| Ce que vous observez | Ce qui a dérapé | Répondez avec ce message |
| --- | --- | --- |
| Vous avez demandé uniquement une enquête, mais l'agent commence à éditer des fichiers | Il a franchi la limite de lecture seule et modifié le code avant confirmation | `J'ai demandé uniquement une enquête sur la cause racine, pas de modifications de code. Annulez vos éditions et revenez à l'identification de la cause.` |
| L'agent déclare « build réussi » ou « corrigé » sans aucune sortie à l'exécution | Il a substitué une vérification de compilation à une véritable validation fonctionnelle | `Appliquez le principe prove-it-works. Collez la sortie avant et après depuis le vrai point de terminaison ou la vraie page, pas seulement les journaux de build.` |
| L'agent ajoute des vérifications `if` de valeur nulle sans reproduire le bug | Il masque les symptômes au lieu de corriger la cause racine | `Appliquez le principe fix-root-causes. Montrez des preuves à l'exécution qui déclenchent le problème avant d'intervenir sur la cause racine.` |
| L'agent écrit des tests fragiles surchargés de mocks ou supprime une assertion instable | Il a enfreint « préférer aucun nouveau test à un mauvais test » et les garde-fous de déterminisme | `Supprimez les tests surchargés de mocks liés aux détails internes et utilisez la vérification exécutable la plus proche. Pour un échec intermittent, rendez d'abord le déclencheur déterministe et documentez le signal verrouillé.` |

## Pour aller plus loin

- Pour formuler les symptômes et critères d'acceptation plus nettement dès le premier prompt, revenez à [Cadrer les prompts et orienter le travail](01-frame-prompts-and-steer.md).
- Pour comprendre un sous-système inconnu ou son historique de conception avant de déboguer, lisez [Comprendre une base de code inconnue, les responsabilités et l'historique de conception](02-understand-unfamiliar-code.md).
- Pour transformer des reproductions locales et contrôles de preuves répétitifs en compétence réutilisable dans le dépôt, consultez [Créer des compétences de vérification à l'exécution reproductibles pour votre projet](07-build-runtime-verification.md).
- Pour codifier les contrôles de débogage récurrents et les règles d'ingénierie pour votre équipe, consultez [Codifier les standards d'équipe, les règles TypeScript et les compétences personnalisées](13-team-standards-and-custom-skills.md).
