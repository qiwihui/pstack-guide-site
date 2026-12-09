---
title: "Démarrage rapide : installer, configurer et exécuter votre première tâche vérifiée"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie I · Prise en main et principes"
chapter: "01"
canonical_html: "https://pstack.qiwihui.com/fr/tutorials/01-first-verified-task.html"
markdown_url: "https://pstack.qiwihui.com/fr/tutorials/01-first-verified-task.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Démarrage rapide : installer, configurer et exécuter votre première tâche vérifiée

Lorsque l'on débute avec l'IA pour écrire du code, celle-ci modifie souvent un fichier et déclare le travail terminé. Parfois, elle vérifie uniquement que le code compile, alors que le point de terminaison échoue encore sur de vraies requêtes. `pstack` impose un flux de travail par défaut qui définit d'abord les structures de données, limite les modifications au strict nécessaire et vérifie le code dans un environnement réel. Ce tutoriel vous accompagne sur trois étapes : installer le plugin, configurer les budgets de modèles avec `/setup-pstack` et exécuter votre première tâche API vérifiée avec `/poteto-mode`.

## Étape 1 : installer le plugin `pstack`

Suivez les étapes d'installation adaptées à votre outil hôte. Si vous souhaitez également disposer d'outils de nettoyage et de contrôle du terminal ou de l'interface (`/deslop`, `control-cli`, `control-ui`), vous pourrez installer le plugin compagnon `cursor-team-kit` une fois terminé.

- **Cursor** : saisissez `/add-plugin pstack` dans le champ de discussion et appuyez sur Entrée pour l'installer.
- **Claude Code** : exécutez ces deux commandes dans l'ordre pour ajouter le marketplace et installer le plugin :

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

Dans Claude Code, les commandes de plugin incluent un préfixe. Écrivez `/pstack:setup-pstack` au lieu de `/setup-pstack`, et `/pstack:poteto-mode` au lieu de `/poteto-mode`. Par défaut, Claude Code désactive aussi les mises à jour automatiques pour les marketplaces tiers. Exécutez `/plugin`, ouvrez l'onglet **marketplaces**, sélectionnez `cursor-plugins` et activez **enable auto-update**. Vous pouvez aussi mettre à jour manuellement avec `claude plugin update pstack@cursor-plugins`.

- **Antigravity** : le plugin se trouve dans le répertoire global `~/.gemini/config/plugins/pstack` ou dans le répertoire d'espace de travail `.agents/plugins/pstack`. Aucun préfixe n'est nécessaire après l'installation. Saisissez directement `/setup-pstack` ou `/poteto-mode` dans la discussion.

## Étape 2 : exécuter `/setup-pstack` pour configurer les modèles et budgets de raisonnement

Une fois le plugin installé, saisissez `/setup-pstack` dans la discussion (ou `/pstack:setup-pstack` dans Claude Code). Cette commande détecte les modèles disponibles dans votre session et écrit un fichier de règles global qui associe chaque rôle d'ingénierie à un niveau de modèle.

La configuration repose sur deux concepts, les **budgets de raisonnement** et les **affectations de rôles** :

- **Budget de raisonnement** : il détermine combien d'étapes de raisonnement un modèle effectue avant de produire du code ou des conclusions. Des budgets plus élevés donnent des décisions plus stables, mais prennent plus de temps et consomment davantage de jetons. `/setup-pstack` propose trois niveaux : `large` (correspond au raisonnement `xhigh`, identique au réglage intégré par défaut), `medium` (baisse d'un niveau vers `high`) et `small` (baisse de deux niveaux vers `medium`). Commencez par `large` ou `medium` pour votre première exécution.
- **Affectations de rôles** : `pstack` n'applique pas un réglage unique à toutes les tâches. Il répartit le travail en quatre groupes de rôles : les rôles d'exécution qui écrivent le code et corrigent les défauts (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`), `judgment and prose` pour les explications et décisions, `swarm workers` pour les modifications ou vérifications mécaniques par lots, et les jurys de revue où plusieurs modèles comparent ou auditent les résultats (`arena runners`, `arena cross-judge pool`, `interrogate reviewers`).

Les chemins et la syntaxe de configuration varient selon l'outil hôte. Cursor écrit `~/.cursor/rules/pstack-models.mdc` avec `alwaysApply: true`, en utilisant soit des noms de modèles explicites, soit `inherit-parent` ou `auto` pour suivre votre modèle de discussion actif. Claude Code écrit `~/.claude/rules/pstack-models.md`. Antigravity écrit `~/.gemini/config/rules/pstack-models.md` avec un en-tête `trigger: always_on`, et utilise quatre valeurs de niveau : `inherit`, `pro`, `flash` et `flash_lite`.

**Ce que vous verrez ensuite** :

1. L'agent analyse votre environnement pour détecter les noms ou niveaux de modèles disponibles et signale les champs obsolètes si un ancien fichier de règles existe.
2. Il vous demande via une boîte de dialogue ou du texte votre budget de raisonnement (`large`, `medium` ou `small`) et s'il doit générer le mappage de rôles par défaut.
3. Après votre confirmation, il écrit le fichier de règles global, qui prend effet dans chaque nouvelle conversation. Vous pouvez relancer `/setup-pstack` à tout moment pour le mettre à jour.
4. À la fin, il peut vous demander si vous voulez générer une compétence de vérification pour le dépôt courant avec `/create-verification-skill` ou `/create-formal-verification-skill`. Ignorez cette étape lors de votre première exécution et ajoutez-la plus tard une fois votre première tâche réussie.

## Étape 3 : exécuter votre première tâche vérifiée avec `/poteto-mode`

Vos modèles étant configurés, vous pouvez lancer votre première vraie tâche de développement. Saisissez `/` dans le champ de discussion, sélectionnez `/poteto-mode` et rédigez votre demande juste après. Dans Cursor, appuyez sur `Option+Enter` sur Mac ou `Alt+Enter` sur Windows pour épingler `/poteto-mode` sur toute la fenêtre de conversation. Appuyer sur `Enter` ne l'applique qu'à ce seul message.

Le prompt ci-dessous définit une petite tâche d'API backend pour votre premier essai. Il demande à l'agent de démarrer le serveur local après modification et de tester à la fois une requête valide et une requête invalide avec `curl` :

```text
/poteto-mode Ajoutez un paramètre de requête overdue=true au point de terminaison GET /api/tasks du service local de tâches. Renvoyez uniquement les tâches inachevées dont l'échéance est antérieure à l'heure actuelle, et renvoyez 400 si overdue reçoit une valeur invalide. Confirmez d'abord les structures de données, ajoutez des tests de comportement, puis démarrez le serveur local, exécutez curl sur une requête valide et sur un cas d'erreur 400, et collez la sortie réelle.
```

**Ce que vous verrez ensuite** :

1. **Reformuler l'objectif et établir une liste de contrôle.** L'agent ne se précipite pas pour modifier des fichiers. Il confirme votre objectif et le périmètre minimal requis en une ou deux phrases, associe le Playbook `feature` et liste les étapes d'exécution.
2. **Définir d'abord les structures et les contrôles aux frontières.** Selon `foundational-thinking`, l'agent spécifie les structures de données du paramètre de requête et des champs de filtrage des tâches avant d'écrire du code. Selon `boundary-discipline`, il valide `overdue` à la frontière du point de terminaison et renvoie 400 immédiatement sur valeur invalide au lieu de propager une entrée erronée dans la logique interne.
3. **Faire des modifications minimales et écrire des tests de comportement.** Selon `laziness-protocol`, l'agent limite ses modifications et évite toute refactorisation sans rapport. Selon `test-behavior-not-implementation`, il ajoute des tests de comportement du point de terminaison couvrant trois résultats externes : les tâches inachevées en retard sont renvoyées, les tâches terminées ou non échues sont filtrées, et les paramètres invalides renvoient 400.
4. **Exécuter le serveur pour obtenir des preuves en conditions réelles.** Selon `prove-it-works`, l'agent ne peut pas conclure en affirmant que les tests ou la compilation ont réussi. Il démarre le serveur local, exécute `curl` sur les entrées valides et invalides, et colle les vrais codes de statut HTTP et charges utiles JSON dans sa réponse.

## Étape 4 : vérifier le résultat et les limites d'usage

Lorsque la réponse finale arrive, vérifiez trois points pour confirmer que le résultat respecte le niveau attendu :

- **Des preuves d'exécution réelle sont fournies.** La réponse affiche la sortie des tests exécutés après la dernière modification, ainsi que les réponses `curl` brutes pour la requête valide et pour le cas d'erreur 400.
- **Le diff reste dans le périmètre.** Exécutez `git diff` et vérifiez que les modifications ne touchent que les fichiers liés au paramètre `overdue` et à ses tests, sans couches de compatibilité superflues ni commentaires hors sujet.
- **Les principes appliqués sont explicites.** `/poteto-mode` nomme les principes qui ont guidé l'exécution et explique quelle décision chacun a modifiée, afin que vous puissiez voir si une étape de vérification a été sautée.

Gardez une limite en tête lorsque vous commencez à utiliser `pstack` : `/poteto-mode` lance des sous-agents et applique des portes de vérification complètes, ce qui consomme plus de jetons qu'un tour de discussion ordinaire. Pour de petites modifications évidentes comme corriger une faute de frappe ou ajuster une ligne de texte, utilisez plutôt une discussion normale et réservez `/poteto-mode` aux travaux qui exigent de la rigueur. Consultez [Limites de coûts, mises à niveau et FAQ de dépannage](../how-to/14-cost-boundaries-and-troubleshooting.md) pour ajuster le budget et résoudre les problèmes.

Si vous hésitez sur la commande adaptée à une tâche ultérieure, saisissez `/poteto-help` et décrivez ce que vous voulez faire. Il sélectionne la compétence correspondante et vous donne un prompt prêt à copier et exécuter.

## Pour aller plus loin

- Suivez une fonctionnalité complète multi-modules, de l'alignement du contexte et des prototypes jetables jusqu'à la PR fusionnée, dans [Parcours complet d'une fonctionnalité de bout en bout, du contexte à la PR fusionnée](02-end-to-end-feature-walkthrough.md).
- Apprenez à rédiger des prompts vérifiables, interroger `/poteto-help` et recadrer en cours d'exécution dans [Démarrer `/poteto-mode`, affiner les prompts et recadrer en cours d'exécution](../how-to/01-frame-prompts-and-steer.md).
- Découvrez pourquoi `pstack` verrouille la vérification mono-agent avant de passer à l'échelle en parallèle dans [Pourquoi la vérification précède la mise à l'échelle](../explanation/01-why-verification-precedes-scale.md).
