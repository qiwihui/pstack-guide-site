---
title: "Détecter les bugs de concurrence et de machines à états grâce à la vérification formelle et aux diagrammes d'états"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie II · Développement quotidien et vérification"
chapter: "11"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/08-formal-verification-and-statecharts.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/08-formal-verification-and-statecharts.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Détecter les bugs de concurrence et de machines à états grâce à la vérification formelle et aux diagrammes d'états

Les tests unitaires et la vérification à l'exécution couvrent les chemins que vous pilotez activement. Les bugs de concurrence, comme deux requêtes déduisant le stock d'un même article jusqu'à un solde négatif ou un bail de tâche expirant en plein milieu d'une écriture, se reproduisent rarement de manière fiable dans les tests habituels.

Avant d'ajouter des verrous ou de modéliser un protocole de verrouillage, appliquez `separate-before-serializing-shared-state` : demandez-vous si les acteurs concurrents ont réellement besoin de modifier le même fichier, la même clé ou le même objet d'état. Lorsque des acteurs publient des faits indépendants, donnez à chacun son propre fichier, sa propre clé ou son propre répertoire, puis fusionnez à la lecture pour éliminer d'abord toute mutation partagée. Ce n'est que lorsqu'une cible d'écriture partagée constitue un véritable invariant (comme un stock non négatif ou l'interdiction d'exécuter une même tâche deux fois simultanément) qu'il faut sérialiser structurellement via un verrou, un écrivain unique ou un compare-and-swap, puis étayer ce mécanisme par une vérification formelle sur chaque entrelacement dans des bornes définies.

Dans `pstack`, trois commandes forment une même boucle : `/create-formal-verification-skill` crée l'actif de vérification, `/maintain-formal-verification-skill` maintient la synchronisation des modèles à mesure que le code évolue, et `/statechart` transforme les modèles TLA+ en diagrammes d'états lisibles par le métier tout en visualisant nativement les preuves Lean 4.

## Scénario 1 : Créer une vérification formelle pour les invariants critiques (`/create-formal-verification-skill`)

Pour les logiques à fort enjeu que les tests unitaires atteignent rarement, telles que les verrous, renouvellements de baux, l'idempotence des reprises ou les workflows à états, confiez la zone à `/create-formal-verification-skill` afin de générer un skill de vérification reproductible au niveau du projet.

```text
/create-formal-verification-skill La logique de réservation de stock et de libération sur expiration de ce dépôt peut provoquer une survente lorsque des commandes et des annulations concurrentes se déclenchent en même temps. Construis une vérification formelle pour ce code et vérifie si l'invariant « le stock réservé plus le stock restant égale toujours le stock total » est respecté.
```

**Ce que vous verrez ensuite** :

1. **Choisir le bon outil pour la propriété.** L'agent cible la garantie métier la plus forte du code plutôt qu'une fonction périphérique facile. Pour l'ordonnancement d'événements concurrents, il utilise par défaut le model checking **TLA+**. Pour les propriétés portant sur des entrées ou structures de données dans le code même, il privilégie un vérificateur au niveau du code pour ce langage, ou se rabat sur des tests génératifs d'entrées contre le code réel en expliquant pourquoi.
2. **Produire un skill local au dépôt et lié aux sources.** Il génère un skill dédié (par exemple `/verify-stock`) où chaque étape atomique du modèle correspond à des fonctions et chemins de fichiers réels, en consignant les bornes de vérification, les hypothèses et le `sync commit` auquel le modèle correspondait encore au code.
3. **Casser volontairement le code pour prouver que le contrôle détecte les bugs.** Avant de livrer, l'agent exécute le nouveau skill une fois, casse temporairement une ligne de code local (en retirant un verrou ou en inversant l'ordre de déduction), confirme que le contrôle intercepte l'anomalie, puis annule la modification temporaire. Si le code actuel viole déjà l'invariant, il affiche le contre-exemple étape par étape en termes de code sans affaiblir les règles ni modifier le code produit.

## Scénario 2 : Garder les modèles synchronisés après refactorisation (`/maintain-formal-verification-skill`)

Le plus grand risque en vérification formelle n'est pas une exécution rouge, mais un modèle obsolète qui continue de réussir silencieusement alors que le code métier a évolué. Après des fusions ou refactorisations majeures dans du code critique à états, exécutez `/maintain-formal-verification-skill` pour réaligner la vérification sur le code actuel.

```text
/maintain-formal-verification-skill Nous venons de fusionner la PR de refactorisation sur la clôture de commande après expiration. Vérifie si la vérification formelle du stock et des commandes correspond toujours au code actuel, et distingue un modèle obsolète d'un nouveau bug.
```

**Ce que vous verrez ensuite** :

1. **Respecter les frontières, exécuter d'abord, puis analyser le diff.** L'agent ne modifie que les modèles, les scripts utilitaires et le skill de vérification lui-même, jamais le code produit. Il exécute les contrôles existants tels quels, puis inspecte chaque changement source depuis le `sync commit`, y compris les fonctions renommées ou découpées et les nouveaux chemins d'écriture vers le même état.
2. **Mettre à jour les modèles et revérifier par injection de faute.** Après avoir synchronisé le modèle avec le nouveau code et obtenu un passage au vert, l'agent réinjecte une faute temporaire pour confirmer que le contrôle actualisé détecte toujours les régressions.
3. **Rendre l'un des quatre verdicts explicites.** Chaque contrôle renvoie `in sync` (toujours conforme), `updated` (synchronisé avec le nouveau code et vérifié), `bug` (le modèle correspond au code actuel, mais le code viole l'invariant, avec étapes du contre-exemple et commit introducteur), ou `blocked` (blocage exact). Les mises à jour de vérification font l'objet d'un changement séparé.

## Scénario 3 : Transformer les modèles TLA+ en diagrammes d'états lisibles par le métier (`/statechart`)

Les contre-exemples en texte brut convainquent les ingénieurs, mais les chefs de produit et designers doivent voir le comportement dans leurs propres termes. `/statechart` exécute `TLC` dans un dossier temporaire hors du dépôt (en installant automatiquement `TLC` et Java via `mise` au premier lancement), traduit les champs internes via un module `--view` en langage métier courant, et génère un diagramme d'états Mermaid codé par couleur.

```text
/statechart Génère un diagramme d'états pour le modèle TLA+ d'approbation et de versement de remboursement. Remplace les noms de variables par des termes métier courants, affiche l'examen et le versement comme deux régions parallèles, mets en évidence le chemin le plus court qui enfreint « une commande remboursée ne peut pas être reversée une seconde fois », et rejoue-le contre le code réel.
```

**Ce que vous verrez ensuite** :

1. **Choisir la bonne forme de diagramme et préserver la lisibilité.** Le module de vue sélectionne automatiquement un diagramme plat, un diagramme imbriqué parent-enfant ou un diagramme à régions parallèles à partir de `state()`, en fusionnant les états intermédiaires et résultats équivalents pour rester autour de 20 flèches ou moins. Au-delà de 500 états, lorsqu'une règle casse, il ne trace que le plus court chemin de violation afin que le diagramme reste lisible.
2. **Mettre clairement en évidence les nœuds défaillants.** Les nœuds marqués `breaks` violent une règle dans chaque état sous-jacent du modèle, `mayBreak` signifie que seuls certains états sous-jacents échouent, et `bugPath` trace le chemin le plus court vers l'échec. Évitez de fusionner des états sains et défaillants sous un même libellé afin que `breaks` ne se dégrade pas en `mayBreak`.
3. **Rejouer les contre-exemples contre le code réel.** Pour chaque chemin défaillant signalé, l'agent rejoue chaque étape dans des tests ou un environnement local. Si le code réel ne peut pas atteindre ce chemin, il considère d'abord le modèle comme erroné et note chaque détail externe omis par le modèle.

## Scénario 4 : Visualiser nativement les preuves Lean 4 (`v0.15.50`)

À partir de la version `v0.15.50`, `/statechart` intègre la compilation native de preuves Lean 4 pour les fichiers `.lean` épinglés sur Lean `v4.34.1` ou les fichiers `.lean` autonomes, vous évitant d'avoir à réécrire vos preuves en TLA+ à la main.

```text
/statechart Analyse le théorème refund_preserves_balance dans refund_proof.lean. Transforme son graphe de dépendances de lemmes et son arbre de preuve en diagrammes en langage clair, et vérifie l'absence de sorry, de code natif non vérifié ou d'axiomes personnalisés.
```

**Ce que vous verrez ensuite** :

1. **Compilation isolée et graphe de lemmes en langage clair en priorité.** Pour les paquets Lake, l'agent copie le paquet dans un dossier temporaire hors de votre copie de travail avant exécution afin que `.lake/` ne pollue jamais le dépôt. Une exécution génère `lemmas.mmd` (le graphe de dépendances de lemmes affiché en premier, avec des arêtes épaisses traçant les chemins non prouvés), un arbre de preuve détaillé optionnel `proof.mmd` (masquant les tactiques brutes sauf si `--tactics` est passé), et un rapport d'audit complet dans `report.md`.
2. **Règles de validité imposées par le compilateur.** Un module `--view` peut traduire des noms ou masquer des lemmes auxiliaires propres, mais le compilateur interdit de masquer le théorème cible, tout nœud contenant `sorry` ou une étape en échec, du code natif non vérifié (comme `native_decide`) ou tout axiome personnalisé, et ne laisse jamais une vue afficher en vert une branche non prouvée.

Pour les signatures complètes d'export `--view`, les règles de masquage de flèches au-delà de 20 transitions, les limites de rendu SVG Pele, le style en mode sombre et la référence complète des codes de sortie Lean 4, consultez [Specialized reference and glossary](../reference/04-specialized-reference-and-glossary.md).

## Erreurs courantes et corrections rapides

| Ce que vous observez | Ce qui a mal tourné | Répondez avec ce message |
| --- | --- | --- |
| L'agent déclare le code exempt de bugs de concurrence après le succès du modèle | La vérification formelle ne vaut que dans les bornes et hypothèses énoncées, pas sur l'ensemble du système | `Liste les bornes, hypothèses et chemins de code non couverts par cette vérification.` |
| Après l'apparition d'un contre-exemple, l'agent propose d'assouplir l'invariant ou de filtrer des cas | Affaiblir la règle masque un défaut réel au lieu de l'exposer | `N'affaiblis pas les invariants et ne modifie pas le code métier. Liste toutes les étapes du contre-exemple en termes de code.` |
| Après une refactorisation de logique à états, l'ancienne vérification réussit toujours instantanément | Le modèle a dérivé par rapport au code actuel et manque de nouveaux chemins d'écriture | `Exécute /maintain-formal-verification-skill pour auditer chaque changement depuis le dernier sync commit et relancer l'injection de faute.` |
| Plusieurs acteurs écrivent dans un même fichier d'état et l'agent se précipite sur un verrou complexe | `separate-before-serializing-shared-state` a été sauté avant de vérifier si le partage peut être supprimé | `Vérifie d'abord si chaque acteur peut écrire son propre fichier ou sa propre clé puis fusionner à la lecture ; conçois et vérifie un verrou uniquement si un écrivain partagé unique est un véritable invariant.` |

## Pour aller plus loin

- Pour mettre d'abord en place le pilotage en conditions réelles et les contrôles par preuves pour les changements quotidiens, revenez à [Build repeatable runtime verification skills for your project](07-build-runtime-verification.md).
- Pour paralléliser des travaux d'implémentation complexes et mener des revues contradictoires multi-modèles, poursuivez vers [Parallel work, solution races, and adversarial review](09-parallel-work-and-code-review.md).
- Pour les signatures exactes des vues `/statechart`, les paramètres de rendu Pele et les codes de sortie Lean 4, consultez [Specialized reference and glossary](../reference/04-specialized-reference-and-glossary.md).
