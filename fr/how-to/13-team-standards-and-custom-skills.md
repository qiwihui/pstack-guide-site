---
title: "Standards d'équipe et skills personnalisés"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie III · Collaboration parallèle, livraison et équipe"
chapter: "16"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/13-team-standards-and-custom-skills.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/13-team-standards-and-custom-skills.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Standards d'équipe et skills personnalisés

Corriger une IA dans le chat ne protège que la conversation en cours ; une nouvelle session reproduira exactement la même erreur. Un nouvel agent examine les fichiers qu'il ouvre et recopie les schémas voisins, si bien que les longues règles en prompt s'estompent rapidement.

Ce guide montre comment verrouiller les erreurs récurrentes hors de votre dépôt avec `/correct`, auditer et élaguer de haut en bas l'inflation documentaire destinée aux agents avec `/no-prose`, transformer les leçons de session en mises à jour de skills avec `/reflect`, créer et tester à l'aveugle des skills personnalisés avec `/automate-me`, `authoring-a-skill` et `eval`, et garder une documentation nette avec `/technical-writing`, `/unslop` et `/bro`. Pour configurer une page de boutons webhook via Tailscale avec `/make-bot-ui`, consultez [Référence spécialisée et glossaire](../reference/04-specialized-reference-and-glossary.md).

## Verrouiller les erreurs récurrentes hors du dépôt avec `/correct`

Dès qu'une même erreur se produit deux fois dans un dépôt, lancez `/correct` pour corriger le dépôt lui-même. La commande analyse les commits récents, les reverts, les commentaires de revue de PR et les commentaires de contournement pour regrouper les défaillances, puis applique la couche de garde-fou la plus robuste qui convient :

1. **Isolation architecturale** : Conservez un seul responsable par état et un seul point d'entrée par tâche, masquez les modules internes pour que les mauvais imports échouent, fusionnez les listes de synchronisation manuelles et supprimez les anciens schémas ainsi que le code mort.
2. **Types et vérifications statiques** : Faites échouer la compilation pour les états invalides. Si du code incorrect compile encore, ajoutez une règle de lint ou une vérification CI dont le message d'erreur nomme exactement le fichier ou la fonction à utiliser à la place. Sur les dépôts existants, appliquez d'abord la règle aux nouveaux changements.
3. **Tests comportementaux** : Corrigez ou supprimez les tests qui continuent de passer lorsque le comportement réel casse.
4. **Documentation et table des règles** : Ne consignez par écrit que les conventions qui exigent un jugement humain, tenez à jour une table reliant règles et mécanismes d'application, et supprimez une règle dès que la structure du code rend l'erreur impossible.

```text
/correct Les PR récentes continuent de contourner la machine à états des commandes et mettent directement à jour les champs en base, en sautant les callbacks. Audite l'historique des commits et les commentaires de revue pour repérer les erreurs récurrentes, bloque-les d'abord par les frontières de modules et le lint, et prouve que le nouveau contrôle détecte les erreurs passées.
```

**Ce que vous verrez ensuite** :

1. L'agent présente des preuves par catégorie d'erreur, explique la couche retenue et pourquoi les couches supérieures ont été écartées, commite les correctifs par catégorie et prouve que la même commande locale et CI intercepte les échecs historiques.
2. Toute dérogation nécessaire est annotée en ligne avec une justification, une date d'expiration et un approbateur.

## Auditer et élaguer la prose destinée aux agents avec `/no-prose`

`/correct` et `/no-prose` se répartissent le travail des deux côtés : `/correct` encode des garde-fous dans le dépôt de bas en haut à partir des erreurs récurrentes des agents, tandis que `/no-prose` (`disable-model-invocation: true` par défaut) audite de haut en bas le Markdown non structuré destiné aux agents dans le périmètre (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/**`, `.cursor/skills/**` et la documentation d'architecture) en quatre étapes :

1. **Inventorier et classer chaque affirmation** : Lors d'audits multi-fichiers, relevez la taille en octets de chaque fichier et le total avant et après édition, puis classez chaque affirmation individuelle comme "redite du code ou des types", "vérifiable mécaniquement" ou "règle de jugement irréductible".
2. **Faire appliquer d'abord, puis supprimer la prose morte** : Appliquez `principle-encode-lessons-in-structure`, supprimez les passages déjà couverts par le code, les types ou le linter, convertissez les règles vérifiables en types, lints nommant le remplacement ou tests, vérifiez que chaque nouveau contrôle échoue sur une vraie violation avant de supprimer le texte remplacé (ne laissez jamais de doublon à côté du contrôle et ne supprimez jamais un garde-fou opérationnel ou de sécurité sur simple supposition), et réduisez les fichiers racine toujours chargés. S'il ne reste rien ou seulement de brefs garde-fous d'exploitation ou de politique non encodables, arrêtez ici sans lancer d'ablation superflue.
3. **Exécuter une ablation en aveugle à trois bras sur la prose restante** : S'il reste de la prose à justifier, choisissez selon `eval` 1 ou 2 tâches réelles avec grille objective et tests sondes, pré-enregistrez le seuil d'élagage, lancez 3 répétitions isolées sur des commits propres (A instructions et skills complets, B instructions de domaine seules, C instructions racine minimales sans skills ni documents supplémentaires), vérifiez dans les transcriptions brutes les fichiers réellement ouverts et l'absence de fuite entre conditions, puis évaluez uniquement les diffs et artefacts assainis par tests sondes et juge inter-fournisseurs en aveugle.
4. **Élaguer selon le seuil et encoder les modes d'échec** : Synthétisez les médianes, la dispersion, les taux de réussite des sondes et l'évolution en octets sur A, B et C, supprimez tout texte sous le seuil et convertissez tout mode d'échec récurrent d'une répétition à l'autre en test, type ou lint plutôt qu'en nouvelle prose.

```text
/no-prose Audite AGENTS.md à la racine du dépôt et .cursor/rules/, convertis les conventions vérifiables en lints ou tests, supprime la documentation redondante et lance une ablation en aveugle à trois bras sur le texte restant.
```

## Transformer les leçons de session en modifications de skills avec `/reflect`

`/correct` met à jour votre dépôt produit ; `/reflect` met à jour les skills. Lancez `/reflect` avant de clore une session afin qu'il lise la transcription pour y relever vos corrections, les particularités de CLI découvertes par l'agent, le contexte du dépôt que vous avez dû préciser, les vérifications en direct oubliées et les skills qui ne se sont pas déclenchés.

Il ne conserve que les leçons toujours valables six mois plus tard, qui modifient le comportement futur et appartiennent aux skills utilisés durant la session, en retirant les SHA de commit, les numéros de version et les contrôles mieux gérés par un linter. Lorsqu'un skill aurait dû se déclencher mais ne l'a pas fait, il affine le champ `description` du skill.

```text
/reflect Passe en revue les commandes de test que j'ai corrigées et les vérifications sautées dans cette session, puis rédige des modifications durables pour les skills correspondants.
```

**Ce que vous verrez ensuite** :

1. L'agent présente trois listes (**modifications proposées**, **éléments écartés** et **candidats à l'automatisation**) et attend votre validation avant d'éditer les fichiers.
2. Il ne modifie jamais directement les caches de plugins en lecture seule. À la place, il copie le skill dans `.cursor/skills/<skill>/` ou `~/.cursor/skills/<skill>/` (`.agents/skills/` ou `~/.gemini/config/skills/` dans Antigravity) pour éditer la copie, et ne pousse ni n'ouvre jamais de PR automatiquement.

## Créer des skills de workflow personnalisés et les tester à l'aveugle (`eval`)

### Générer un skill de mode personnel et rédiger des skills de tâche

Pour que les agents respectent de façon constante votre style de réponse, votre niveau d'exigence en vérification et vos habitudes de PR, exécutez `/automate-me`. Il recherche un skill `-mode` personnel existant (en n'exploitant que l'historique depuis la dernière modification en cas de mise à jour), lance des sous-agents en parallèle sur des tranches de transcription de l'espace de travail, conserve les schémas confirmés entre tranches et comble les lacunes par des questions à choix multiples. Il appelle ensuite `/create-skill` pour générer `<handle>-mode` (avec `disable-model-invocation: true` par défaut), exécute `/unslop` et ouvre une PR depuis un worktree propre.

```text
/automate-me Analyse mes chats dans cet espace de travail sur les trois dernières semaines et transforme mes habitudes récurrentes concernant la vérification, la taille des PR et les réponses concises en un skill de mode personnel. Montre-moi le brouillon avant d'ouvrir une PR.
```

Pour rédiger ou mettre à jour un skill dédié à une tâche unique, passez par `/poteto-mode` afin que le playbook `authoring-a-skill` s'exécute. Il valide `name`, `description` et les références de chemin, supprime le texte qui ne modifie pas les décisions, référence les skills voisins par leur chemin au lieu de les recopier, ajoute des cas de test pour les skills structurels et livre via `opening-a-pr`.

```text
/poteto-mode Écris un skill projet pour vérifier la rétrocompatibilité des migrations de base de données avant mise en production. Suis authoring-a-skill pour valider les déclencheurs, les chemins et les exemples, puis prépare-le dans un worktree isolé.
```

### Tester à l'aveugle les modifications de skills avec `eval`

Demander directement à un modèle si un nouveau skill est meilleur produit des réponses biaisées, car il reprend en miroir les noms des règles. Faites exécuter par `/poteto-mode` le playbook `eval` dimensionné à l'ampleur du changement (omettez l'évaluation complète pour les correctifs mécaniques et n'activez que les contrôles susceptibles de changer la décision de fusion) :

1. **Pré-enregistrement et plan expérimental** : Figez les variantes, tâches, vérifications, règles d'exclusion et seuils de promotion avant l'exécution ; appariez sur les mêmes cellules `(task, model)` avec un bras témoin non modifié, ajoutez une tâche témoin négative en cas de risque de sur-déclenchement ou d'enflure, et menez une ablation (sous-ensemble minimal ou leave-one-out) pour les changements multi-parties ; définissez d'abord des contrôles comportementaux déterministes et limitez la grille privée à 3 à 6 critères pour les seules dimensions subjectives.
2. **Assainissement complet et pilote de référence** : Préparez des répertoires isolés et des prompts fidèles à un usage réel (bannissez `eval`, `test`, `judge`, `experiment`, `rubric`, `score`, `compare`, `benchmark`, `candidate` et `arena`, et n'exigez jamais l'auto-déclaration des skills) ; réalisez un essai pilote unique sur la référence avant de passer à l'échelle pour écarter les effets plafond ou plancher.
3. **Répétitions en parallèle et arbitrage en aveugle dé-biaisé** : Parallélisez sur plusieurs modèles via `/arena` avec `k >= 2` répétitions lorsque la variance stochastique peut inverser le verdict (indiquez la dispersion ou `pass^k` et déclarez non concluants les écarts dans le bruit) ; faites trancher d'abord les contrôles déterministes (omettez le juge s'ils suffisent), sinon confiez l'arbitrage à un juge en aveugle d'un autre fournisseur, inversez l'ordre A/B sur deux passes par paire (les basculements comptent comme égalités) et vérifiez le biais de verbosité.
4. **Audit des transcriptions et relecture humaine** : Lisez `agent-transcripts/` dans l'espace de travail actif (ne parcourez jamais `~/.cursor/projects/*/`) pour vérifier l'ouverture effective de la variante et l'absence de contamination du témoin ; en cas d'abandon ou de non-respect du protocole, publiez d'abord les totaux en intention de traiter (intention-to-treat) ; pour les textes ou jugements lus par des humains, fournissez des paires référence/variante anonymisées et décidez après lecture complète de promouvoir, réduire ou rejeter.

## Garder une documentation nette avec `/technical-writing`, `/unslop` et `/bro`

- **`/technical-writing`** : Audite les documents et RFC sur quatre couches. Choisissez un seul mode Diátaxis (tutoriel, guide pratique, référence ou explication) sans mélanger, rédigez les procédures au « vous » et à la voix active (jamais « simplement », « facile » ou « rapidement »), placez les conditions avant les actions, limitez-vous à une instruction par phrase et passez l'ensemble dans `/unslop`.
- **`/unslop`** : Supprime le remplissage IA, les modificateurs vides, les tirets, les émojis décoratifs et le jargon abstrait, en remplaçant les termes vagues par des mécanismes concrets ou des chiffres.
- **`/bro`** : Lorsque la dernière réponse d'un agent est noyée sous le jargon, tapez `/bro` pour obtenir immédiatement une reformulation plus courte en langage simple.

```text
/technical-writing Audite docs/release.md, supprime les explications hors sujet mêlant les genres, réécris les étapes en instructions directes et vérifie chaque chemin de fichier.
```

```text
/unslop Supprime le remplissage IA, les tirets et les métaphores abstraites de ce brouillon de postmortem tout en conservant les faits concrets et les chiffres.
```

```text
/bro
```

## Aller plus loin

- Comprendre le chargement paresseux, les adaptateurs multi-hôtes et la conception de la mémoire dans le code : [Architecture, adaptateurs et automatisation sûre](../explanation/02-architecture-and-safe-automation.md)
- Découvrir les limites de coût, quand sortir de `/poteto-mode` et la FAQ de dépannage : [Limites de coût, mises à niveau et FAQ de dépannage](./14-cost-boundaries-and-troubleshooting.md)
- Consulter les détails de câblage Tailscale pour `/make-bot-ui`, les 16 règles TypeScript et le glossaire : [Référence spécialisée et glossaire](../reference/04-specialized-reference-and-glossary.md)
