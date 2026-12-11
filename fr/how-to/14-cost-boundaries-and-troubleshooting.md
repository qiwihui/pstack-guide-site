---
title: "Limites de coût, mises à niveau et FAQ de dépannage"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie III · Collaboration parallèle, livraison et équipe"
chapter: "19"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/14-cost-boundaries-and-troubleshooting.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/14-cost-boundaries-and-troubleshooting.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Limites de coût, mises à niveau et FAQ de dépannage

`pstack` échange davantage de jetons et de temps d'horloge contre des sous-agents, une vérification indépendante et des panels de revue multi-modèles. Lancer tout le workflow pour un correctif d'une ligne consomme du quota et vous ralentit sans bénéfice.

Ce guide vous donne quatre garde-fous opérationnels : quand ignorer ou quitter `/poteto-mode`, comment maîtriser les coûts en jetons et en modèles, comment utiliser `/poteto-help` pour le routage sans exécution et la FAQ de dépannage, et quoi vérifier lors d'une mise à niveau vers `v0.15.51`.

## Quand ne pas utiliser `/poteto-mode` et comment en sortir

Réservez `/poteto-mode` aux tâches qui exigent réellement une vérification stricte, une planification en plusieurs étapes ou des modifications coûteuses à annuler. Restez dans le chat standard pour :

- **Les petites modifications évidentes** : corriger des fautes de frappe, ajuster une seule ligne de configuration, appliquer un renommage clair ou faire une mise en forme simple.
- **Les questions-réponses purement exploratoires** : vérifications rapides de syntaxe, recherche de concepts ou lecture de quelques lignes sans éditer de code ni rendre de verdict d'ingénierie.

Si vous avez démarré `/poteto-mode` en tant que Mode personnalisé persistant (Option+Entrée sur Mac, Alt+Entrée sur Windows, ou Use as Mode), utilisez l'une de ces trois méthodes pour en sortir :

1. Quittez le Mode personnalisé dans l'interface pour revenir au chat standard.
2. Restez dans la même conversation lors d'un changement d'objectif en disant `new task` pour sélectionner un autre playbook, ou indiquez à l'agent que ce tour n'a pas besoin du mode.
3. Pour une rigueur ponctuelle, lancez plutôt `/poteto-mode` avec la touche Entrée simple afin qu'il ne s'attache qu'à un message et s'efface naturellement aux tours suivants.

## Maîtriser les coûts en jetons et en modèles

La dépense supplémentaire en jetons dans `pstack` provient des sous-agents et des panels de revue. Réduisez les coûts grâce à quatre leviers directs :

1. **Baisser le budget de raisonnement ou séparer modèles de chat et de workers** : Relancez `/setup-pstack` et passez du budget par défaut `large` (`xhigh`) à `medium` (`high`) ou `small` (`medium`). Conserver un modèle puissant dans le chat principal avec des modèles moins coûteux et plus rapides dans les rôles de code ou de worker constitue une répartition efficace.
2. **Raccourcir les listes des panels de revue** : Chaque entrée dans `arena runners` ou `interrogate reviewers` lance un sous-agent, y compris les alias `auto` ou `inherit-parent`. Réduire un panel de trois modèles à deux diminue aussitôt d'un tiers la dépense du panel.
3. **Utiliser `auto` ou `inherit-parent` pour suivre le modèle du chat** : Régler les rôles non critiques sur `auto` ou `inherit-parent` omet toute surcharge dédiée de modèle afin que les sous-agents tournent sur le modèle du chat parent au lieu de tirer un slug plus lourd.
4. **Déléguer les contrôles de routine et `/swarm` à des paliers plus rapides** : Affectez `swarm workers` à un palier plus rapide (`flash` ou `flash_lite` dans Antigravity pour les analyses mécaniques et les contrôles par lots) et réservez le raisonnement profond au débogage de cause racine et aux décisions d'architecture.

```text
/setup-pstack Baisse le budget par défaut à medium et réduis interrogate reviewers à deux modèles tout en conservant mes surcharges personnalisées pour les rôles de code.
```

## Routage à coût nul et dépannage avec `/poteto-help`

Lorsque vous ne savez pas quel skill convient ni comment configurer un workflow, interrogez d'abord `/poteto-help`. Il renvoie une réponse, un prompt prêt à copier-coller et un lien source **sans démarrer le travail**, ce qui évite de dépenser des jetons de workflow avant d'avoir validé le plan.

```text
/poteto-help Je veux relire la petite PR d'un coéquipier et vérifier le gain de vitesse annoncé. Quelles deux commandes dois-je utiliser ? Donne-moi uniquement la recommandation et les prompts, et ne démarre pas le travail.
```

Lorsqu'une exécution tourne mal ou qu'une configuration d'hôte se comporte bizarrement, faites correspondre le symptôme dans cette FAQ :

| Symptôme | Cause | Correctif |
| --- | --- | --- |
| `/poteto-mode` a cessé de s'appliquer après quelques tours | Lancé avec Entrée simple, qui ne s'attache qu'à un seul message | Lancez-le en tant que Mode personnalisé (Option+Entrée sur Mac, Alt+Entrée sur Windows), ou préfixez chaque nouvelle tâche par `/poteto-mode`. |
| Une question annexe a été traitée comme l'étape suivante de la dernière tâche | Toujours dans le contexte du playbook actif | Dites `new task`, ou précisez que ce tour n'a pas besoin du mode. |
| Les nouveaux choix de modèles issus de `/setup-pstack` n'ont eu aucun effet | La règle de modèle ne se charge qu'à l'ouverture de nouvelles sessions | Ouvrez un nouveau chat et relancez la tâche. |
| La dépense en jetons est nettement plus élevée que prévu | Budget de raisonnement élevé ou panels de revue larges | Relancez `/setup-pstack` sur `medium` ou `small`, raccourcissez les listes de panels et évitez `/poteto-mode` pour les éditions triviales. |
| Un skill ne s'est pas chargé automatiquement | Chaque skill sauf `/setup-pstack` définit `disable-model-invocation: true` | Tapez `/<skill>` explicitement, ou laissez `/poteto-mode` l'invoquer depuis une étape de playbook. |
| `/poteto-mode` est introuvable dans Claude Code | Claude Code préfixe les commandes de plugin par un espace de noms | Utilisez le préfixe `pstack:`, par exemple `/pstack:poteto-mode` et `/pstack:setup-pstack`. |
| Les règles de modèle sont ignorées dans Antigravity | Antigravity ne lit pas `.mdc` et ignore les règles sans `trigger: always_on` | Vérifiez que `~/.gemini/config/rules/pstack-models.md` existe avec `trigger: always_on` dans l'en-tête YAML. |
| Des sous-agents parallèles ont écrasé les fichiers les uns des autres | Plusieurs écrivains partageaient un même répertoire de travail | Donnez à chaque écrivain son propre worktree Git, ou exécutez-les dans des espaces de travail cloud ou sur branches isolées. |
| Erreurs de fichier de verrouillage de worktree ou de conflit de répertoire | Verrous périmés ou worktrees résiduels d'une exécution interrompue | Exécutez `git worktree list` pour vérifier qu'aucune session active ne le détient, puis nettoyez via `worktree-cleanup` et `git worktree prune`. |
| Une exécution nocturne est restée occupée sans rien terminer | `/loop` a reçu une durée au lieu d'un contrôle réussite/échec | Remplacez l'objectif temporel par un prédicat de fin vérifiable par commande (comme des tests verts et zéro appelant hérité). |
| La réponse a revendiqué le succès sur la seule base d'une compilation verte | Violation du principe `prove-it-works` | Répondez : `Applique prove-it-works et montre-moi la sortie réelle de la commande, le flux en direct ou l'état stocké.` |
| Délai d'attente dépassé ou épuisement de quota sur un sous-agent | Tranches trop volumineuses ou quota épuisé sur le modèle de premier palier | Découpez `/swarm` en tranches plus petites, relancez `/setup-pstack` sur un palier inférieur ou vérifiez le quota restant avant de relancer l'étape isolée. |
| Antigravity consomme le quota à un rythme 4x | Le dossier racine `agents/` d'un plugin déclenche une facturation de quota 4x pour les agents personnalisés | Installez via [`pstack-all`](https://github.com/qiwihui/pstack-all) (`npx pstack-all --only agy --yes`), qui supprime `agents/` à la racine et route les sous-agents via `self` et `research` intégrés. |
| Vous souhaitez désactiver l'injection de routage `SessionStart` de `pstack-all` | Les packs avec prise en charge des hooks injectent par défaut les instructions de routage au démarrage de session | Ajoutez `session hook: off` à votre table de modèles ou définissez `PSTACK_SESSION_HOOK=off` (les surcharges de rôles validées restent appliquées). |

## Notes de mise à niveau et de migration

Après avoir mis à jour le plugin, effectuez quatre vérifications rapides pour confirmer que votre configuration locale correspond à la version courante :

1. **Vérifier la version installée** : Inspectez `plugin.json` (`.antigravity-plugin/plugin.json` dans Antigravity) pour confirmer `v0.15.51`. Dans Claude Code, les places de marché tierces désactivent la mise à jour automatique par défaut ; activez la mise à jour automatique ou déclenchez une mise à jour depuis l'onglet `/plugin` de la place de marché. Pour les installations multi-agents gérées par [`pstack-all`](https://github.com/qiwihui/pstack-all), relancez `npx pstack-all --yes` (ou `--only <ids>`) pour synchroniser les mises à jour.
2. **Relancer `/setup-pstack` pour migrer les anciennes règles** : Les anciennes lignes `# budget: unlimited` migrent automatiquement vers `large` (aucun rôle ne tourne au-dessus de `xhigh`). Les entrées par défaut antérieures à `# defaults: 3` et les lignes de rôles retirés sont nettoyées tandis que vos surcharges intentionnelles restent intactes.
3. **Vérifier les chemins de règles de l'adaptateur d'hôte** : Cursor lit `~/.cursor/rules/pstack-models.mdc` (`alwaysApply: true`), Claude Code lit `~/.claude/rules/pstack-models.md` (`pstack-all` lit aussi `.claude/pstack-models.md`), et Antigravity lit `~/.gemini/config/rules/pstack-models.md` (avec `trigger: always_on` et uniquement les quatre énumérations de palier `inherit`, `pro`, `flash`, `flash_lite`, jamais de slugs Cursor ; `pstack-all` vérifie d'abord `~/.gemini/config/pstack-models.md`). Sous `pstack-all`, Codex et GitHub Copilot lisent respectivement `${CODEX_HOME:-~/.codex}/pstack-models.md` et `${COPILOT_HOME:-~/.copilot}/pstack-models.md`.
4. **Ouvrir une nouvelle session pour vérifier** : Démarrez un nouveau chat après réécriture de la règle et envoyez une vérification `/poteto-help` avant de lancer un vrai chantier.

## Aller plus loin

- Revoir le cadrage initial des prompts et le pilotage en une ligne : [Cadrer les prompts et piloter les exécutions](./01-frame-prompts-and-steer.md)
- Approfondir le chargement paresseux, le routage de modèles et les adaptateurs multi-hôtes : [Architecture, adaptateurs et automatisation sûre](../explanation/02-architecture-and-safe-automation.md)
- Comparer pstack avec `/grill-me`, Superpowers, gstack et les workflows guidés par spécifications : [Comparer pstack aux principaux workflows d'ingénierie IA](../explanation/03-comparing-ai-engineering-workflows.md)
- Consulter les configurations spécialisées et la terminologie : [Référence spécialisée et glossaire](../reference/04-specialized-reference-and-glossary.md)
