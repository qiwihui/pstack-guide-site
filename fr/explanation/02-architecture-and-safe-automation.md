---
title: "Architecture, adaptateurs et automatisation sûre"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie III · Collaboration parallèle, livraison et équipe"
chapter: "17"
canonical_html: "https://pstack.qiwihui.com/fr/explanation/02-architecture-and-safe-automation.html"
markdown_url: "https://pstack.qiwihui.com/fr/explanation/02-architecture-and-safe-automation.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Architecture, adaptateurs et automatisation sûre

Comprendre le fonctionnement interne de `pstack` tient en trois idées : comment le routeur protège une fenêtre de contexte finie, comment le routage de modèles et les adaptateurs d'hôte gardent les workflows portables d'un outil à l'autre, et pourquoi la mémoire d'ingénierie doit résider dans le code avant que l'automatisation sans surveillance devienne sûre.

## Le routeur à chargement paresseux `/poteto-mode` et l'isolation par sous-agents

La version locale `pstack` v0.15.51 embarque 60 répertoires de skills (36 skills de tâche et 24 règles `principle-*`), 22 playbooks et 2 agents intégrés. Tout précharger dans chaque chat dégrade le raisonnement de deux manières : des règles sans rapport se disputent l'attention, et les vrais fichiers source ainsi que les journaux d'erreurs sont compressés trop tôt. C'est précisément cette défaillance que prévient `guard-the-context-window`.

Pour éviter cette inflation, `/poteto-mode` agit comme un routeur léger d'une centaine de lignes environ :

- **Silencieux par défaut** : En dehors de `/setup-pstack`, les skills déclarent `disable-model-invocation: true`, si bien que l'installation du plugin n'injecte rien dans les tours ordinaires. Les règles ne se chargent que lorsque vous invoquez un skill explicitement ou qu'un playbook sélectionné atteint cette étape.
- **Mode sur un tour contre mode persistant** : Appuyer sur Entrée sur `/poteto-mode` l'attache à un seul message et le laisse s'estomper aux tours suivants. Le lancer en tant que Mode personnalisé (Option+Entrée sur Mac, Alt+Entrée sur Windows, ou Use as Mode) maintient le routeur actif d'un tour à l'autre jusqu'à votre sortie ; dire `new task` déclenche la sélection d'un nouveau playbook en cours de discussion.
- **Frontières claires en quatre couches** : Le routeur ne porte qu'un index de déclenchement d'une ligne pour les 24 principes. Il ne lit le fichier complet d'un principe que lorsque sa condition s'active (par exemple lire `attack-the-premise` après deux tentatives infructueuses sur la même hypothèse) et ne cite que les principes réellement lus durant cette exécution.

| Composant | Nombre et chemin | Responsabilité principale | Entrée dans le contexte |
| --- | --- | --- | --- |
| Playbook | 22 fichiers dans `poteto-mode/playbooks/` | Définit l'ordre des étapes et les jalons de vérification | Seul 1 fichier correspondant est chargé dans la liste de contrôle |
| Principle | 24 répertoires sous `principle-*` | Encadre les compromis d'ingénierie et les preuves | Index d'une ligne dans le routeur ; texte complet au déclenchement |
| Skill | 36 répertoires de skills autonomes | Encapsule des actions spécialisées comme la revue ou la conception | Chargé sur appel explicite ou étape de playbook |
| `poteto-agent` | Sous-agent intégré dans `agents/` | Prend en charge les tâches lourdes dans un fil isolé | Créé lors de la délégation de recherche, d'édition ou de revue |

Le fil principal et `poteto-agent` forment une frontière à deux niveaux. Les sous-agents génériques ne voient pas les standards des commandes slash et dérivent facilement. `poteto-agent` commence par une instruction en première ligne lui demandant de lire `worker.md`, charge le `SKILL.md` de `poteto-mode` ainsi que les règles d'adaptateur d'hôte, et lit les principes feuilles à la demande. Pour les gros journaux, les analyses multi-fichiers ou les revues parallèles, le parent transmet des chemins de fichiers plutôt que de coller des vidages bruts, et le sous-agent ne renvoie que des constats compacts et des preuves. Les nouvelles tâches créent par défaut de nouveaux sous-agents, un worker existant n'étant réutilisé que pour préserver des modifications non commitées, un espace de travail isolé ou un processus actif.

## Routage de modèles par rôle et adaptateurs multi-hôtes

Exécuter chaque étape sur le niveau de raisonnement le plus profond ralentit les vérifications par lots et gonfle la dépense en jetons, tandis qu'utiliser des modèles légers partout casse les travaux complexes d'architecture et de débogage. `/setup-pstack` associe 9 rôles (marqués `# defaults: 3`) répartis en trois groupes : 5 rôles principaux d'ingénierie et de jugement (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose`), 3 rôles de revue et d'arbitrage multi-modèles (`arena runners`, `interrogate reviewers`, `arena cross-judge pool`) et 1 rôle d'exécution mécanique et de vérification (`swarm workers`).

Trois budgets (`large` à `xhigh`, `medium` à `high`, `small` à `medium`) plafonnent chaque rôle à `xhigh` et modulent l'effort selon `xhigh > high > medium > low`. Le pool d'arbitrage croisé choisit un fournisseur différent du modèle parent dans l'ordre de la liste (les modèles d'un même fournisseur ne s'évaluent jamais mutuellement). Les rôles réglés sur `inherit-parent` ou `auto` suivent le modèle du chat parent et ne servent jamais de juges.

Comme les skills `pstack` sont écrits avec les noms d'outils Cursor, un adaptateur d'hôte (harnais) traduit les outils, les champs de modèle et les capacités propres à chaque plateforme :

| Domaine d'adaptation | Cursor (référence native) | Claude Code | Antigravity |
| --- | --- | --- | --- |
| Syntaxe des commandes | Sans préfixe, comme `/poteto-mode` | Préfixée par `pstack:`, comme `/pstack:poteto-mode` | Sans préfixe, comme `/poteto-mode` |
| Fichier de règle modèle | `~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md` | `~/.gemini/config/rules/pstack-models.md` (exige `trigger: always_on`) |
| Sélection du modèle | Slug exact ou `inherit-parent`/`auto` | Mappé via l'adaptateur Claude Code | Quatre énumérations de palier `inherit`, `pro`, `flash`, `flash_lite` (jamais de slugs Cursor) |
| Sous-agents et isolation | `Task`, `poteto-agent`, `environment: "cloud"` | Mappé via l'adaptateur Claude Code | `invoke_subagent`, `self`/`research`/`poteto-agent`, `Workspace: "branch"` ou `"share"` |
| Fonctions propres à l'hôte | `/loop` natif, Bugbot, Automations | Affiche une note d'omission d'une ligne et continue | Affiche `Skipped in Antigravity:` pour Automations ou les contrôles Bugbot absents ; utilise `gh` pour les PR |

La dégradation explicite permet à un même processus d'ingénierie de fonctionner sur plusieurs hôtes. Les capacités dotées d'équivalents natifs se traduisent proprement (comme `gh pr create` dans Antigravity et des agents de revue indépendants cadrés par rôle), tandis que les étapes strictement propres à un hôte sont ignorées de manière transparente sans bloquer le workflow.

Pour distribuer ce workflow vers d'autres environnements d'agents sans modifier les fichiers amont, [`pstack-all`](https://github.com/qiwihui/pstack-all) recopie `cursor/plugins/pstack` à l'identique (60 skills et 2 agents) et génère cinq packs cibles à partir d'adaptateurs autonomes : `claude-code`, `antigravity`, `codex`, `copilot` et le répertoire partagé `~/.agents/skills/` (`skills`). Les harnais prenant en charge les hooks embarquent un script `SessionStart` qui injecte l'instruction de routage `poteto-mode` et valide les surcharges de la table de modèles avec `awk` POSIX. Comme Antigravity facture les agents personnalisés de plugin placés sous `agents/` à 4 fois le tarif de quota standard, le pack Antigravity supprime le dossier racine `agents/`, déplace les prompts d'agents dans `references/agents/` et route les sous-agents via `self` et `research` intégrés.

## Le code comme mémoire durable et les quatre étapes vers une automatisation sûre

Les fenêtres de chat sont éphémères. Dès que vous ouvrez un nouveau fil, compressez le contexte ou lancez des workers en parallèle, les rappels verbaux disparaissent et les nouveaux agents copient le code avoisinant qu'ils ouvrent. Selon `encode-lessons-in-structure`, la mémoire d'ingénierie durable repose sur cinq supports dans le dépôt : les contrôles architecturaux et statiques, les skills de vérification locaux au projet, les skills affinés et tables de règles, les scripts de contrôle réutilisables bâtis sous `build-the-lever` et les journaux `decisions.tsv` auditables.

Lancer des boucles nocturnes avant qu'un dépôt sache se vérifier lui-même ne fait que multiplier le travail à refaire. Une automatisation sans surveillance sûre exige de franchir quatre étapes dans l'ordre :

1. **Vérification directe** : Parcourez vous-même le vrai chemin ou supervisez d'abord un agent de bout en bout afin de connaître les vraies sorties et les vrais signaux d'échec, sans jamais remplacer cela par une compilation verte ou de purs mocks.
2. **Workflow reproductible** : Donnez à l'agent les mêmes signaux de vérification que ceux auxquels vous vous fiez en empaquetant les contrôles dans un skill de vérification local ou une petite CLI de contrôle (`build-the-lever`) pour que chaque étape fasse la preuve d'elle-même.
3. **Le code comme mémoire partagée** : Verrouillez les erreurs répétées dans les types, le lint et les frontières de modules, et supprimez le code hérité trompeur afin que les passations ne dépendent jamais de l'historique du chat. Consultez [Standards d'équipe et skills personnalisés](../how-to/13-team-standards-and-custom-skills.md) pour la marche à suivre exacte.
4. **Automatisation sûre sans surveillance** : Ce n'est qu'une fois les trois premières étapes solides que vous devez lancer des boucles nocturnes ou des files dotées de prédicats de fin vérifiables. Associez-les à `make-operations-idempotent` (lire l'état courant avant d'appliquer des deltas, permuter les fichiers atomiquement, nettoyer les verrous périmés) afin que plantages et reprises convergent vers un état valide unique. Consultez [Exécutions autonomes nocturnes, mise en pause et passation](../how-to/12-overnight-and-handover.md) pour les prompts exacts.

## Aller plus loin

- Revoir pourquoi la vérification précède le passage à l'échelle parallèle : [Pourquoi la vérification précède l'échelle](./01-why-verification-precedes-scale.md)
- Mettre en pratique les boucles nocturnes, la mise en pause et les passations : [Exécutions autonomes nocturnes, mise en pause et passation](../how-to/12-overnight-and-handover.md)
- Encoder les erreurs répétées dans la structure du dépôt et les skills personnalisés : [Standards d'équipe et skills personnalisés](../how-to/13-team-standards-and-custom-skills.md)
- Vérifier les limites de coût, les critères de sortie et la FAQ de dépannage : [Limites de coût, mises à niveau et FAQ de dépannage](../how-to/14-cost-boundaries-and-troubleshooting.md)
- Comparer pstack avec `/grill-me`, Superpowers, gstack et les workflows guidés par spécifications : [Comparer pstack aux principaux workflows d'ingénierie IA](./03-comparing-ai-engineering-workflows.md)
