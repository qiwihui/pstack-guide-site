---
title: "Profiler les goulots d'étranglement et optimiser les performances avec /poteto-mode"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie II · Développement quotidien et vérification"
chapter: "09"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/06-profile-and-optimize-perf.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/06-profile-and-optimize-perf.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Profiler les goulots d'étranglement et optimiser les performances avec `/poteto-mode`

Lorsque vous demandez directement à une IA d'optimiser du code lent, elle ajoute souvent une couche de cache rapide ou ajuste une boucle, et peut même annoncer un gain important sans avoir mesuré. Optimiser sans mesurer échoue souvent à améliorer la situation et peut introduire des bugs subtils.

Dans `pstack`, le travail de performance suit le principe `explain-the-number` : avant de faire confiance à un chiffre de performance, de le rapporter ou d'agir en conséquence, identifiez le véritable goulot d'étranglement qui le limite et écartez les erreurs de mesure ou les erreurs silencieuses. Utilisez `perf-issue` pour corriger un seul point de terminaison ou une tâche lente, `trace-forensics` pour inspecter des fichiers de profil enregistrés, `hillclimb` pour mener un réglage en plusieurs tours, et `/benchmark-checklist` pour contrôler chaque série de chiffres.

## Scénario 1 : Corriger un point de terminaison ou une tâche lente (`perf-issue`)

Lorsqu'un point de terminaison ou une tâche est manifestement lente, énoncez directement le symptôme et votre cible. L'agent capture d'abord une trace de référence (un enregistrement de la latence et de la répartition des appels sous charge réelle avant optimisation, utilisé comme base de comparaison avant et après), puis localise et corrige le goulot d'étranglement.

```text
/poteto-mode Le point de terminaison de synthèse de commande GET /api/orders/summary présente une latence P95 de 900 ms, et la cible est inférieure à 250 ms. Capturez d'abord une trace de référence et vérifiez-la avec benchmark-checklist, puis localisez et corrigez le goulot d'étranglement en suivant le workflow d'optimisation des performances, et enfin comparez les artefacts de trace avant et après.
```

**Ce que vous verrez ensuite** :

1. **Capturer et vérifier d'abord la référence.** L'agent exécute la compétence de contrôle correspondante pour capturer une trace de référence, vérifie que la trace est fiable avec `/benchmark-checklist`, et exploite ces données pour localiser le goulot d'étranglement.
2. **Parcourir dans l'ordre les 7 règles d'optimisation.** L'agent teste les modifications strictement du coût de changement le plus faible au plus élevé, et s'arrête dès qu'une correction plus légère atteint la cible au lieu de réécrire des algorithmes à l'aveugle :
   1. **Ne rien faire.** Supprimer un travail dont personne n'utilise le résultat plutôt que de l'accélérer.
   2. **Le faire une seule fois, pas à répétition.** Réutiliser ou mettre en cache des résultats déjà calculés.
   3. **En faire moins.** Réduire le périmètre de traitement, les champs ou la taille de lot.
   4. **Le faire plus tard.** Différer le travail par chargement paresseux jusqu'au moment où il devient réellement nécessaire.
   5. **Le faire hors du chemin critique.** Déplacer le travail vers une tâche asynchrone en arrière-plan ou le précalculer à l'avance.
   6. **Le faire en parallèle.** Exécuter simultanément les étapes lentes indépendantes.
   7. **Le faire à moindre coût.** Changer d'algorithme ou de structure de données uniquement si les six premières étapes n'atteignent toujours pas la cible.
3. **Vérifier chaque unité et comparer les artefacts.** Pour les changements traversant des frontières de fonctions, l'agent exécute d'abord `/architect` pour verrouiller la structure, confie l'implémentation à un sous-agent, vérifie chaque unité et capture une trace post-correction. Il charge les deux fichiers de trace dans SQLite pour les comparer. Des résultats non concluants ou des mesures prises sur le mauvais chemin de code font échouer la vérification. Le rapport final indique la valeur de référence, la valeur post-correction, la variation en pourcentage et les chemins des fichiers de trace.

**Lorsque vous savez seulement que c'est « lent » mais pas où** : une description comme « la page de liste saccade dès qu'il y a beaucoup de données, surtout lors du défilement » se prête mal aux critères d'acceptation. Utilisez d'abord `/reframe` pour transformer le symptôme en élément mesurable :

```text
/reframe La page de liste saccade dès qu'il y a beaucoup de données, surtout lors du défilement. Elle reste fluide avec peu de données.
```

Il distingue les causes probables (trop de nœuds rendus, recalcul à chaque défilement, tâches longues bloquant le thread principal), précise quelle métrique mesurer pour chacune et vous donne les termes correspondants, comme « liste virtualisée » et « tâche longue ». Une fois la cause la plus probable choisie, rédigez un prompt `/poteto-mode` avec une valeur de référence et une valeur cible au format ci-dessus.

## Scénario 2 : Analyser des fichiers de trace enregistrés (`trace-forensics`)

Contrairement à `runtime-forensics`, qui s'attache à un processus actif, `trace-forensics` inspecte des **artefacts de trace locaux enregistrés** (tels que des fichiers `.cpuprofile`, `.json.gz`, `.heapsnapshot` ou des dumps de blocage). Il lit uniquement les données existantes et ne relance pas le programme.

```text
/poteto-mode Suivez le workflow trace-forensics pour analyser artifacts/worker.cpuprofile. Trouvez les chemins d'appel les plus lents ainsi que leurs fichiers sources et numéros de ligne. Fournissez uniquement des conclusions diagnostiques et ne modifiez aucun code.
```

**Ce que vous verrez ensuite** :

1. **Analyser dans un sous-agent isolé.** Pour les fichiers de trace volumineux, l'agent mandate un sous-agent pour charger les échantillons, cadres de pile ou nœuds dans SQLite afin de les interroger, puis ne renvoie qu'une synthèse concise dans la discussion principale pour que les données brutes ne saturent pas la fenêtre de contexte.
2. **Localiser les points chauds et chaînes de rétention.** Pour la latence, l'agent construit l'arbre des appels coûteux. Pour les fuites mémoire, il remonte la chaîne de rétention du ramasse-miettes (le chemin de références empêchant la libération mémoire) jusqu'à la source. Pour les dumps de blocage, il identifie les threads bloqués et ce qu'ils attendent.
3. **Relier au code source et indiquer la confiance.** Les cadres de pile coûteux sont reliés aux fichiers et numéros de ligne via les informations de symboles, et l'agent signale honnêtement tout symbole manquant. Si des fichiers appariés avant et après existent, l'agent les compare pour confirmer. Avec une seule trace, il étiquette le constat comme l'hypothèse la plus solide étayée par la trace et restitue un diagnostic en lecture seule sans éditer de code.

## Scénario 3 : Mener une optimisation de métrique en plusieurs tours (`hillclimb`)

Lorsque l'objectif n'est pas un correctif ponctuel mais de faire baisser une métrique centrale jusqu'à un seuil cible, utilisez la boucle `hillclimb`. Elle impose une discipline d'expérimentation stricte en une seule étape : **ne modifier qu'une hypothèse par tour et mesurer une fois ; ne conserver et commiter la modification seule que lorsque la métrique dépasse le plancher de bruit et que tous les contrôles de non-régression passent, sinon annuler complètement**. Elle n'empile jamais de modifications non vérifiées.

```text
/poteto-mode La tâche nocturne de règlement de facturation a actuellement une durée d'exécution médiane de 48 secondes. L'objectif est de l'ajuster de façon itérative jusqu'à réduire la durée de plus de 50 %, sur au moins 10 tours. Suivez le workflow hillclimb : construisez et figez d'abord le harnais de mesure, et consignez chaque tentative dans decision.tsv.
```

**Ce que vous verrez ensuite** :

1. **Calibrer et figer le harnais de mesure.** L'agent choisit une charge de travail réaliste qui reproduit le ralentissement, verrouille une métrique unique et son sens d'amélioration, et fixe une règle d'arrêt associant l'amélioration cible à un nombre minimal de tours pour éviter d'arrêter prématurément sur du bruit. Le harnais doit passer des tests de sensibilité haut/bas ainsi que `/benchmark-checklist`, et afficher le nombre d'erreurs et le travail réellement accompli avant d'être figé. Les tours suivants prennent la médiane sur plusieurs exécutions derrière une barrière de non-régression entièrement verte.
2. **Tenir un journal de décisions.** À l'aide de `/show-me-your-work`, l'agent maintient un fichier `decision.tsv` non commité qui consigne l'hypothèse de chaque tour, la modification, les métriques avant et après, le statut de non-régression et la décision de conserver ou d'annuler.
3. **Itérer et franchir les plateaux.** Chaque tour propose une hypothèse concrète ancrée dans l'architecture (en suivant l'ordre des 7 règles, sans s'arrêter tôt avant que la condition d'arrêt ne soit satisfaite). Les hypothèses sans conflit partent vers des sous-agents dans des worktrees séparés pour une exploration parallèle. Sur un plateau, l'agent change de catégorie de règle, combine des gains proches du seuil ou simplifie le code, en gardant toujours la justesse et la simplicité avant les chiffres bruts.

## Vérifier chaque série de chiffres avec `/benchmark-checklist`

`/benchmark-checklist` est la forme opérationnelle du principe `explain-the-number`. `perf-issue` et `hillclimb` l'exécutent automatiquement ; invoquez-le directement dès que vous avez lancé un benchmark en dehors d'eux, que vous prévoyez d'inclure un gain de vitesse dans une PR ou que vous voulez vérifier l'annonce d'un tiers qui semble trop belle pour être vraie (voir [Relire les PR des autres, trier les fils et vérifier les gains de performance annoncés](10-review-others-prs-and-threads.md) lors de la revue des chiffres de collègues) :

```text
/benchmark-checklist Vérifiez l'affirmation d'un gain de vitesse de 40 % sur l'export de commandes avant qu'elle n'entre dans la PR : confirmez le facteur limitant actif, les réglages de production des deux côtés, ainsi que les médianes et la dispersion sur 5 tours alternés.
```

Même pour un contrôle rapide sur une seule exécution, vérifiez les points 4 et 7 et précisez qu'une seule exécution a eu lieu. Avant de lancer, notez l'affirmation attendue, lisez ce que le chronomètre du script mesure réellement et vérifiez la charge machine ainsi que le nombre de cœurs avec `uptime` et `nproc`. Répondez ensuite à ces 7 questions à partir de preuves d'exécution réelles :

1. **Pourquoi n'est-ce pas deux fois plus rapide ?** Identifiez le facteur limitant qui plafonne le débit (comme le CPU monocœur, les E/S, les appels système ou un générateur de charge saturé). Les exécutions avec un profileur attaché ne comptent pas dans les résultats finaux.
2. **Les deux côtés ont-ils tourné avec les réglages de production ?** Les builds release, transactions par lot, pools de connexions et états chaud/froid du cache doivent correspondre afin que des réglages par défaut ne se déguisent pas en différences de code.
3. **Le résultat a-t-il dépassé les limites physiques ?** Vérifiez la bande passante, les bornes de calcul et le plafond d'Amdahl (supprimer une étape de 10 % donne au maximum environ 11 % d'accélération globale). Dépasser cette borne signifie que du travail réel a été omis.
4. **Y a-t-il eu des erreurs silencieuses ?** Comptez les taux d'échec et validez l'exactitude des sorties. Des sorties en erreur rapides produisent souvent de fausses accélérations.
5. **Le résultat est-il reproductible ?** Exécutez au moins 5 tours A/B alternés et inspectez la médiane et la dispersion. Des écarts plus petits que le bruit indiquent l'absence de différence mesurable.
6. **Cela compte-t-il de bout en bout ?** Associez les microbenchmarks à la latence de bout en bout sous un volume de données et une concurrence réalistes pour confirmer que les gains locaux réduisent le temps d'attente réel.
7. **Le travail s'est-il réellement exécuté dans la fenêtre chronométrée ?** Confirmez que les requêtes ont atteint le serveur, que le code a lu et écrit les données et consommé les résultats, en écartant les générateurs non itérés, les appels asynchrones non attendus ou l'élimination de code mort.

Ouvrez le rapport final par le verdict (plus rapide, plus lent, aucune différence mesurable ou non concluant), suivi des chiffres avec unités, du nombre de tours, de la dispersion et du facteur limitant actif. Si vous ne parvenez pas à nommer le facteur limitant ou si un côté a tourné sans réglages adaptés, marquez le verdict comme non concluant.

## Pour aller plus loin

- Si un ralentissement s'accompagne aussi d'échecs intermittents ou d'une boucle CPU au repos dans un processus actif, revenez à [Diagnostiquer et corriger les bugs avec `/poteto-mode`](04-investigate-and-fix-bugs.md) pour `runtime-forensics`.
- Lorsque vous vérifiez les résultats de benchmark d'un collègue lors d'une revue de code, lisez [Relire les PR des autres, trier les fils et vérifier les gains de performance annoncés](10-review-others-prs-and-threads.md).
- Pour équilibrer le coût d'un `hillclimb` en plusieurs tours face aux gains attendus et savoir quand s'arrêter, consultez [Limites de coût et dépannage](14-cost-boundaries-and-troubleshooting.md).
