---
title: "Créer des skills de vérification à l'exécution reproductibles pour votre projet"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie II · Développement quotidien et vérification"
chapter: "10"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/07-build-runtime-verification.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/07-build-runtime-verification.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Créer des skills de vérification à l'exécution reproductibles pour votre projet

À chaque nouvelle conversation avec une IA, l'agent agit comme s'il découvrait votre dépôt pour la première fois. Il ignore comment démarrer les services locaux, d'où viennent les comptes de test ou comment simuler des clics et des commandes utilisateur réels. En conséquence, il s'arrête souvent après avoir exécuté les tests unitaires ou laisse des processus orphelins bloquer des ports locaux.

`pstack` fournit deux skills complémentaires pour résoudre ce problème. `/create-verification-skill` génère un manuel de pilotage et de collecte de preuves propre à votre projet directement dans votre dépôt, sous la forme d'un skill local nommé `/verify-*`. `/maintain-verification-skill` inspecte votre code source et relance les vérifications sur une instance active après chaque évolution de la logique métier, afin de garder votre documentation de vérification alignée sur le comportement réel.

## Générer un manuel de vérification projet avec `/create-verification-skill`

Exécutez `/create-verification-skill` dans tout dépôt où des agents vérifient régulièrement des pages web, des API HTTP ou des outils CLI. Ici, un « harnais » désigne un outil scriptable tel que Playwright, `curl` ou un pseudo-terminal (PTY) qui pilote votre application à la place d'un utilisateur.

```text
/create-verification-skill Génère un skill de vérification local pour le portail de gestion des tickets dans ce dépôt. L'interface principale est le portail d'administration web (ainsi qu'une série de commandes CLI d'import). Le skill doit démarrer les services locaux à partir d'un répertoire de données vide, vérifier la création de tickets et les transitions d'état, et enregistrer les captures d'écran et journaux de terminal comme preuves.
```

**Ce que vous verrez ensuite** :

1. **Lire le dépôt avant de poser des questions.** L'agent inspecte les scripts de démarrage, les configurations de test et la documentation pour répondre à cinq questions : quelle interface les utilisateurs manipulent réellement (Surface), comment démarrer en local (Run), quel outil pilote l'application (Drive), quelles preuves capturer (Observe) et si plusieurs instances peuvent tourner côte à côte (Isolate). Il ne vous demande que ce que le code ne peut pas révéler, comme des identifiants locaux manquants ou des clés externes. Si le code actuel échoue au démarrage, il corrige le lancement ou signale le blocage au lieu d'écrire des étapes contre un code cassé.
2. **Générer un skill pour le prochain agent qui découvre le dépôt.** Le fichier généré réside dans `.cursor/skills/verify-<app>/SKILL.md` (ou `.agents/skills/verify-<app>/SKILL.md` dans Antigravity) et contient six sections fixes :
   - **Launch** : commandes de démarrage depuis un répertoire de données vide jusqu'à un état pleinement opérationnel, incluant les migrations, les données d'initialisation (seed) et les signaux réels de disponibilité ; les CLI éphémères compilent une fois et ouvrent une session de terminal neuve à chaque exécution.
   - **Doctor** : une unique commande de contrôle de santé en lecture seule pour vérifier l'instance active, la version compilée, l'occupation du port et l'état de connexion.
   - **Drive** : étapes d'action fondées sur les libellés réels des boutons, les rôles ARIA, les chemins de route ou les invites de commande plutôt que sur des coordonnées d'écran fragiles.
   - **Evidence** : règles imposant des parcours utilisateur réels, la capture des actions et de l'état résultant (y compris les écritures de fichiers ou les lignes en base de données), ainsi que l'emplacement où les preuves sont enregistrées.
   - **Cleanup** : arrête uniquement les processus lancés par l'exécution et nettoie les données temporaires, sans jamais tuer de processus par leur nom et en conservant toujours les fichiers de preuves intacts après le nettoyage.
   - **Helpers** : permissions d'exécution sur les scripts utilitaires et instructions d'utilisation dans le document principal.
3. **Initialiser la carte des fonctionnalités.** L'agent crée `features/README.md` comme index ainsi que 3 à 5 fichiers de fonctionnalités principales, chacun structuré autour de quatre sections fixes : `Sub-features`, `How to get to it (user POV)`, `Driving it with <harness>` et `Gotchas`. Si des données d'initialisation manquantes bloquent un parcours, l'agent le marque en échec et en documente la raison dans `Gotchas` au lieu d'assouplir les contrôles.
4. **Exécuter une vérification complète de bout en bout avant la livraison.** L'agent exécute `Launch`, `Doctor`, au moins un pilotage de fonctionnalité, la capture des preuves et `Cleanup`, puis vérifie que les preuves ont survécu au nettoyage. Si cette démonstration échoue, n'utilisez pas le résultat généré.

## Appeler `/verify-*` au quotidien

Une fois votre manuel de vérification généré et validé par son essai initial, référencez-le dans vos tâches `/poteto-mode` lors du développement de fonctionnalités ou de la correction de bugs, ou appelez directement la commande générée (par exemple, `/verify-order-portal` pour un projet nommé `order-portal`) :

```text
/verify-order-portal Vérifie « l'assignation de tickets » et « les transitions d'état » par rapport à la carte des fonctionnalités, puis enregistre des captures d'écran avant/après ainsi que les traces de modification en base de données.
```

**Ce que vous verrez ensuite** :

1. L'agent exécute le contrôle `Doctor` du manuel, puis suit les points d'entrée utilisateur et les commandes de pilotage de `features/` pour les parcours demandés.
2. Si un bouton de page, un champ d'API ou un drapeau CLI diffère de la carte des fonctionnalités, il s'arrête et signale l'écart exact ou la preuve d'échec au lieu d'improviser un contournement.

## Concevoir des CLI internes et scripts d'exploitation pour humains et agents (`build-the-lever`)

Versionner le skill de vérification n'est que la première étape ; appliquez ensuite le principe `build-the-lever`. Dès que des agents, d'une session à l'autre, réécrivent sans cesse des scripts jetables pour cliquer dans l'interface, injecter des jeux de test ou inspecter l'état de la base de données, cessez de payer cette taxe en jetons et commitez une petite CLI de contrôle que `/verify-*` appellera à la place.

Une CLI de contrôle interne utilisée de manière fiable par les humains comme par les agents possède six caractéristiques :

- **Quelques sous-commandes composables** : chaque commande accomplit un vrai travail au lieu d'exposer des dizaines de simples surcouches.
- **`--dry-run` sur les actions destructrices** : prévisualise l'impact avant d'effacer des états, d'annuler des lots ou d'envoyer des notifications.
- **Découverte progressive des options** : les sous-commandes révèlent les options spécialisées graduellement plutôt que de déverser tous les drapeaux d'un coup.
- **Messages d'erreur actionnables** : les erreurs indiquent à l'appelant quel drapeau corriger ou quelle commande préalable exécuter ensuite.
- **Texte `--help` détaillé** : drapeaux clairs, préconditions et exemples exécutables minimaux.
- **Sortie JSON exploitable par machine** : un drapeau `--json` pour que les agents analysent des champs structurés proprement plutôt que via des expressions régulières fragiles.

En construisant ce levier, rendez également l'environnement de développement local reproductible : incluez des données initialisées, des utilisateurs de test fixes et une commande unique qui démarre l'environnement à l'identique à chaque fois. Demandez directement à l'agent de le construire :

```text
/poteto-mode Les agents réécrivent sans cesse des scripts jetables pour injecter des fixtures de tickets et inspecter l'état des transitions. Applique build-the-lever pour ajouter une petite CLI de contrôle (avec les sous-commandes seed, reset et inspect) prenant en charge --help, --json et --dry-run sur reset, puis branche-la dans /verify-order-portal et prouve son fonctionnement en conditions réelles.
```

## Maintenir la carte des fonctionnalités à jour avec `/maintain-verification-skill`

À mesure que le code métier évolue, les cartes de fonctionnalités et les scripts de pilotage deviennent obsolètes (phénomène de dérive documentaire). Exécutez `/maintain-verification-skill` au moins une fois par jour (idéalement via une automatisation planifiée) ou après des mises à jour majeures afin que l'agent aligne la documentation sur le code source et relance une vérification complète en conditions réelles.

```text
/maintain-verification-skill Audite le skill de vérification de ce dépôt, vérifie le nouveau point de terminaison d'export par lot et les messages d'erreur de permission, mets à jour les entrées obsolètes de la carte des fonctionnalités et exécute une passe complète en conditions réelles.
```

**Ce que vous verrez ensuite** :

1. **Frontière stricte d'édition : ne jamais toucher au code applicatif.** Les modifications restent strictement confinées au répertoire du skill de vérification (`SKILL.md`, `features/` et scripts utilitaires). Les documentations erronées ou scripts périmés sont corrigés ; les vraies régressions applicatives sont consignées comme défauts produit sans modifier le code de l'application ni affaiblir la documentation pour les masquer.
2. **Auditer d'abord les sources en parallèle, puis exécuter chaque fonctionnalité en direct.** Après vérification de `features/README.md`, des sous-agents en lecture seule auditent chaque fichier de fonctionnalité en parallèle face au code source, puis l'agent principal pilote **chaque fonctionnalité** en conditions réelles, en laissant les preuves intactes et zéro processus parasite.
3. **Trois issues explicites uniquement :** `clean` (couverture complète sans édition ni PR), `changed` (une PR ne contenant que des correctifs de documentation ou de scripts vérifiés en conditions réelles), ou `blocked` (nomme la permission, variable d'environnement ou dépendance externe manquante, sans PR).

## Erreurs courantes et comment les corriger

| Ce que vous observez | Ce qui a mal tourné | Répondez avec ce message |
| --- | --- | --- |
| L'agent s'arrête après avoir rédigé la documentation sans preuve d'exécution réelle | Il a livré un brouillon non testé | `Suis l'étape 4 de create-verification-skill : exécute une passe complète de Launch, Doctor, Drive, capture des preuves et Cleanup, et confirme que les fichiers de preuves subsistent après le nettoyage.` |
| Pendant la maintenance, il modifie le code applicatif ou supprime des étapes en échec | Il a franchi la frontière d'édition du répertoire de vérification | `La maintenance ne doit ni modifier le code applicatif ni affaiblir les parcours d'acceptation. Consigne toute régression produit séparément comme un écart produit, et corrige uniquement la documentation ou les scripts dans le répertoire verify.` |
| Deux instances entrent en collision et corrompent l'état local | Les contrôles d'isolation n'ont pas bloqué le pilotage d'une instance partagée | `Cette application ne prend pas en charge les instances parallèles. Mets à jour Doctor et les règles d'isolation dans SKILL.md pour refuser explicitement de réutiliser une instance partagée active.` |

## Pour aller plus loin

- Intégrez immédiatement votre nouvelle commande `/verify-*` dans le débogage quotidien via [Investigate and fix bugs with `/poteto-mode`](04-investigate-and-fix-bugs.md).
- Pour les conditions de concurrence et les cas limites de machines à états que les exécutions en direct atteignent rarement, passez à [Catch concurrency and state machine bugs with formal verification and statecharts](08-formal-verification-and-statecharts.md).
- Pour standardiser les règles d'équipe et packager davantage de skills dans le dépôt, lisez [Codify team standards, TypeScript rules, and custom skills](13-team-standards-and-custom-skills.md).
- Pour comprendre pourquoi une vérification fiable doit précéder le passage à l'échelle des agents parallèles, consultez [Why verification must precede scale](../explanation/01-why-verification-precedes-scale.md).
