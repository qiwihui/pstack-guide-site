---
title: "Comparer pstack aux principaux workflows d'ingénierie IA"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie III · Collaboration parallèle, livraison et équipe"
chapter: "18"
canonical_html: "https://pstack.qiwihui.com/fr/explanation/03-comparing-ai-engineering-workflows.html"
markdown_url: "https://pstack.qiwihui.com/fr/explanation/03-comparing-ai-engineering-workflows.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Comparer `pstack` aux principaux workflows d'ingénierie IA

Une fois qu'une équipe dépasse le prompting ponctuel dans le chat, la question suivante est de savoir quel harnais d'ingénierie donne les résultats les plus fiables. Aux côtés de `pstack`, plusieurs workflows open source sont largement adoptés : `mattpocock/skills` de Matt Pocock (centré sur `/grill-me`), `obra/superpowers`, `garrytan/gstack`, `EveryInc/compound-engineering-plugin`, ainsi que des outils guidés par spécifications comme `github/spec-kit` et `BMAD-METHOD`.

Tous rejettent le vibe coding sans contrainte, mais chacun optimise un goulot d'étranglement différent et capitalise les leçons autrement. Savoir où chacun excelle permet de décider plus facilement quand utiliser `pstack` seul et quand combiner les points forts de plusieurs outils.

## Panorama de six workflows majeurs

| Framework | Point d'entrée et commandes phares | Étape la plus forte | Persistance des leçons | Meilleur cas d'usage |
| --- | --- | --- | --- | --- |
| `pstack` (Lauren Tan) | Routeur unique `/poteto-mode` chargeant 22 Playbooks, 36 Skills et 24 Principles | Preuve à l'exécution, débogage/profilage sur existant, revue multi-modèles (`/interrogate`, `/arena`), TLA+/Lean 4 | Échelle à 4 niveaux `/correct` : structure du code, types et tests d'abord ; règles rédigées en dernier | Bases de code existantes complexes, livraisons à haute fiabilité, équipes cherchant couverture bug/perf/refonte/nocturne dans un seul système |
| `mattpocock/skills` (Matt Pocock) | `/grill-me` -> `/to-spec` -> `/to-tickets` -> `/tdd` -> `/code-review` | Entretien avant le code le long d'un arbre de décision avec réponses recommandées jusqu'à lever toute ambiguïté | `/grill-with-docs` qui écrit des ADR et entrées de glossaire dans le dépôt | Spécifications floues et frontières d'API instables où l'alignement doit précéder le code |
| `obra/superpowers` (Jesse Vincent) | `brainstorming` -> `writing-plans` -> `subagent-driven-development` -> TDD | Garde-fous de processus stricts : tâches atomiques de 2 à 5 minutes, sous-agent neuf par tâche, TDD rouge-vert strict | Skills Markdown modulaires et revue en deux temps (conformité à la spec, puis qualité du code) | Dépôts couverts par les tests où une discipline TDD stricte empêche les agents de sauter les tests |
| `garrytan/gstack` (Garry Tan / YC) | `/office-hours`, `/plan-ceo-review` -> `/review` -> `/browse`, `/qa` -> `/ship` | Cadrage produit/CEO plus démon Chromium persistant (`/browse`) pour l'assurance qualité UI bout en bout en direct | Commandes `SKILL.md` par rôle et livraison de PR/CHANGELOG étayée par des preuves | Startups Web/SaaS privilégiant la vérification au niveau navigateur et les livraisons rapides |
| `compound-engineering` (EveryInc) | `/ce-explain` -> `/ce-plan` -> `/ce-work` -> `review` -> `/ce-compound` | Boucle de capitalisation post-tâche qui capture les leçons pour que la planification future les récupère automatiquement | Notes indexées YAML dans `docs/solutions/` plus fichiers d'instructions du dépôt | Dépôts produit durables cherchant une base de connaissances institutionnelle consultable qui s'enrichit dans le temps |
| `github/spec-kit` & `BMAD-METHOD` | `/specify` -> Plan -> Tasks (Spec Kit) ; équipe agile multi-personas (BMAD) | Développement guidé par spécifications (SDD) imposant des plans formels validés avant la génération de code | Artefacts de spécification Markdown versionnés ou plans agiles YAML | Modules greenfield de 0 à 1, standardisation multi-outils sur plus de 40 assistants (Spec Kit), ou simulation complète de rôles agiles (BMAD) |

## Analyse détaillée : comment chacun se distingue de `pstack`

### 1. Face à `/grill-me` de Matt Pocock (`mattpocock/skills`)

Les deux systèmes visent la même défaillance racine : laisser un agent écrire du code avant que les attentes soient claires.

`/grill-me` parcourt un arbre de décision ordonné par dépendances. Il suit la frontière de décision, ne pose que les questions dont les prérequis sont tranchés et inclut une réponse recommandée pour chaque point afin que l'humain et l'agent éliminent les hypothèses implicites avant d'exécuter `/to-spec` et `/to-tickets`.

`pstack` propose aussi un cadrage avant le code via `/in-your-own-words`, `/sharpen`, `/reframe` et la conception de contrats, mais trace une ligne nette sur les choix techniques : tout ce qu'une expérience peut trancher doit être testé par un prototype minimal plutôt que débattu dans le chat, en ne laissant à l'humain que les vraies préférences produit, puis en déplaçant l'essentiel de la rigueur vers la vérification à l'exécution et la revue contradictoire.

Les deux se combinent proprement : lancez d'abord `/grill-me` lorsque le comportement produit reste flou, puis confiez la spécification arrêtée à `/poteto-mode` pour l'implémentation, la vérification et la livraison de PR.

### 2. Face à `obra/superpowers`

Les deux frameworks isolent le contexte avec des sous-agents, utilisent des branches `git worktree` et planifient avant d'éditer. Leur principale différence porte sur la rigidité du TDD et la granularité des tâches.

`superpowers` fait du TDD rouge-vert une règle intangible (écrire du code de production avant un test en échec impose de supprimer et recommencer) et découpe le travail en tâches de 2 à 5 minutes exécutées par des sous-agents neufs mono-tâche sous une revue en deux étapes (spécification puis qualité).

Le `/tdd` de `pstack` adopte le principe « mieux vaut aucun nouveau test qu'un mauvais test » : écrire d'abord un test en échec lorsqu'une suite locale légère existe, mais éviter les tests unitaires fragiles à base de mocks dans le code de plomberie lourd ou les parcours UI au profit de vrais scripts de vérification à l'exécution (`/create-verification-skill`), complétés par du profilage (`trace-forensics`) et des diagrammes d'états formels (TLA+ / Lean 4).

### 3. Face à `garrytan/gstack`

Tous deux rejettent « compile sans erreur » comme critère de fin et exigent une preuve d'exécution en direct avant de livrer.

`gstack` regroupe des rôles d'ingénierie de startup (`/office-hours`, `/plan-ceo-review`, `/plan-eng-review`, `/review`, `/qa`, `/ship`) avec un démon de navigateur local persistant (`/browse`), offrant aux équipes Web et SaaS un workflow clé en main d'assurance qualité dans le navigateur.

`pstack` reste agnostique vis-à-vis du runtime en tant que harnais d'ingénierie généraliste : il intègre les contrôles navigateur lorsqu'un projet en a besoin, tout en couvrant aussi le profilage de latence bas niveau, les preuves formelles de concurrence et l'exécution autonome sur plusieurs heures.

### 4. Face à `EveryInc/compound-engineering-plugin`

Les deux partent du principe que la mémoire conversationnelle échoue entre les sessions et insistent pour réinjecter les leçons dans le dépôt.

`compound-engineering` met l'accent sur `/ce-compound` comme étape de clôture explicite, en écrivant des notes structurées dans `docs/solutions/` avec métadonnées YAML et en mettant à jour les fichiers de règles pour que les exécutions suivantes de `/ce-plan` retrouvent les correctifs passés pertinents.

`/correct` dans `pstack` suit une hiérarchie à quatre niveaux qui donne la priorité aux changements structurels de code, aux contraintes de types, aux tests et aux scripts déterministes, en reléguant au dernier recours les règles écrites destinées à être lues par l'IA. L'un privilégie une documentation d'équipe consultable ; l'autre privilégie la prévention mécanique dans le code.

### 5. Face à `github/spec-kit` et `BMAD-METHOD`

Tous deux relèvent de l'école guidée par les spécifications, remplaçant le chat improvisé par des phases de conception formelles. `github/spec-kit` associe une CLI légère `specify` et un pipeline Markdown à plus de 40 assistants de code, tandis que `BMAD-METHOD` orchestre des personas Architect, PM, Dev et QA autour de plans YAML.

Cette structure convient aux modules greenfield de 0 à 1 où la documentation formelle constitue un livrable explicite. Pour la maintenance quotidienne sur des systèmes existants, comme trier une régression, profiler un point d'entrée lent, préserver le comportement externe lors d'un refactoring ou répondre aux fils de revue d'une PR, dérouler un cycle complet de spécification par tâche ajoute une lourde surcharge. Le routeur à point d'entrée unique de `pstack` ne charge à la demande que le Playbook adapté, pour changer de tâche plus vite.

## Comment choisir et les combiner

Si vous choisissez un harnais principal unique :

- **Ingénierie quotidienne sur existant, optimisation de performances et revue sceptique** : commencez avec `pstack`.
- **Itération produit Web/SaaS de 0 à 1 centrée sur la QA UI en direct** : envisagez `gstack`.
- **Discipline stricte test unitaire d'abord sur projets greenfield ou très testés** : regardez `obra/superpowers`.
- **Conservation formelle des spécifications sur des piles IDE/CLI hétérogènes** : évaluez `github/spec-kit` ou `BMAD-METHOD`.
- **Base de connaissances d'ingénierie consultable sur le long terme** : adoptez des schémas issus de `compound-engineering`.

En pratique, les équipes combinent souvent l'étape la plus forte de chaque outil sans maintenir deux pipelines complets :

1. **Cadrage initial** : lancez `/grill-me` (ou `/office-hours` de `gstack`) lorsque les besoins et les cas limites produit restent flous.
2. **Exécution et vérification** : transmettez le cahier des charges arrêté à `/poteto-mode` pour les prototypes, l'implémentation, les contrôles à l'exécution et la revue `/interrogate`.
3. **Apprentissage durable** : transformez les erreurs de code répétitives en contrôles structurels avec `/correct` de `pstack`, et consignez le contexte métier ou opérationnel plus large dans la documentation du dépôt selon l'approche `compound-engineering`.

## Aller plus loin

- Revoir le routage à point d'entrée unique et les quatre étapes de l'automatisation sûre : [Architecture et les quatre étapes d'une automatisation sûre](02-architecture-and-safe-automation.md)
- Verrouiller les contrats et prototypes avant de coder : [Concevoir des contrats, challenger les hypothèses et prototyper](../how-to/03-design-contracts-and-prototypes.md)
- Encoder les leçons récurrentes dans les garde-fous du code : [Standards d'équipe, `/correct` et Skills personnalisés](../how-to/13-team-standards-and-custom-skills.md)
- Vérifier quand éviter les workflows lourds et comment maîtriser les coûts : [Quand ne pas utiliser pstack, maîtrise des coûts et FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md)
