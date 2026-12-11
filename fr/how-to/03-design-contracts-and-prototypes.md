---
title: "Verrouiller les contrats, l'architecture et les prototypes avant de coder"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie II · Développement quotidien et vérification"
chapter: "06"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/03-design-contracts-and-prototypes.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/03-design-contracts-and-prototypes.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Verrouiller les contrats, l'architecture et les prototypes avant de coder

Lorsqu'elles conçoivent un nouveau module ou une modification transversale, les équipes tombent généralement dans l'un des deux pièges suivants : accepter la première structure inventée par l'agent, ou peaufiner une proposition purement textuelle jamais confrontée à du code exécutable.

`pstack` transforme la conception en décisions étayées par le code dans un ordre précis. Commencez par un README orienté appelant pour verrouiller le contrat, utilisez `/architect` pour fixer les frontières des modules et la forme des données, testez les questions ouvertes avec des variantes `prototype` jetables dans un répertoire temporaire, soumettez le code exécutable à l'épreuve de `/interrogate`, et seulement ensuite découpez le travail en un plan de déploiement vérifiable. Si vos exigences initiales restent floues, appliquez `/in-your-own-words` et `/sharpen` issus de [Cadrer les prompts et orienter le travail](01-frame-prompts-and-steer.md) avant d'entamer les étapes ci-dessous.

Ce guide déroule l'ensemble de la boucle préalable au codage avec `webhook-guard`, un paquet interne partagé destiné à la vérification de signature des webhooks et à leur déduplication idempotente.

## Rédiger d'abord le README côté appelant pour verrouiller le contrat

Lorsque vous créez une bibliothèque pour des collègues ou d'autres services, attendez avant de créer des répertoires de code source. Appliquez le principe `experience-first` (traitez le collègue qui appelle votre paquet comme l'utilisateur final, et privilégiez moins d'interfaces soignées plutôt que de nombreuses options approximatives) en rédigeant d'abord un README ou un tutoriel orienté appelant. Si le paquet remplace un pattern ancien, associez-le à `/teach` pour expliquer en quoi la nouvelle API est supérieure. Lorsque la structure documentaire compte, ajoutez `/technical-writing` afin que le tutoriel reste net et ne dérive pas vers de longues notes de contexte.

```text
/poteto-mode Nous voulons extraire un paquet partagé nommé webhook-guard pour permettre aux services internes de vérifier les signatures de requêtes et de dédupliquer les nouvelles tentatives. Rédigez d'abord un tutoriel README orienté appelant selon /technical-writing comme contrat cible, couvrant l'installation, la configuration, l'utilisation du middleware de vérification et les conventions d'erreur. Utilisez ensuite /teach pour expliquer pourquoi cette approche surpasse une vérification artisanale dans chaque service. N'écrivez pas encore de code d'implémentation.
```

**Ce que vous verrez ensuite** :

1. L'agent laisse les répertoires sources métier intacts et produit uniquement le README destiné à l'appelant.
2. Le document définit les imports exacts, les options de configuration, les codes d'erreur et des extraits d'utilisation minimaux, servant de cible unique pour toutes les étapes ultérieures d'architecture, de prototypage et de vérification.

Une fois l'ébauche de contrat posée, si des cas limites comme la mutation du corps brut, les fenêtres de rejeu ou la rotation de clés paraissent encore insuffisamment spécifiés, faites un rapide passage avec `/in-your-own-words` et `/sharpen` depuis [Cadrer les prompts et orienter le travail](01-frame-prompts-and-steer.md) avant de continuer.

## Définir la forme des interfaces et la propriété de l'état avec `/architect`

Dès qu'une modification traverse plusieurs fichiers ou modules, exécutez `/architect` avant d'écrire du code de production. Il met en pratique deux principes clés de conception : `model-the-domain` encode les règles dans des structures typées, des machines à états ou des registres afin que les états invalides ne puissent pas être représentés plutôt que de disperser des booléens et des chaînes de `if/else` ; `redesign-from-first-principles` intègre proprement les nouvelles exigences au lieu de greffer des drapeaux supplémentaires sur une interface vieillissante, en se demandant ce que l'on construirait à partir de zéro puis en migrant progressivement.

```text
/architect Sur la base du contrat README webhook-guard ci-dessus, concevez les frontières internes des modules et les structures de données pour les vérifications de signature et l'état d'idempotence. Tracez les services existants qui l'adopteront, proposez deux conceptions concurrentes d'interface et de propriété avec leurs compromis, et n'écrivez pas encore de code de production.
```

**Ce que vous verrez ensuite** :

1. L'agent retrace chaque service, chaîne de middlewares et dépendance de stockage qui intégrera le paquet.
2. Il détaille les types, signatures de fonctions et responsabilités des modules pour deux architectures candidates, en retenant celle où chaque morceau d'état possède un unique propriétaire, chaque tâche suit un chemin clair et les appelants ont besoin d'en savoir le moins possible. Pour les conceptions vastes ou disputées, il escalade automatiquement vers `/arena` afin de comparer plusieurs propositions et d'en synthétiser les meilleurs éléments par revue croisée.

## Explorer les options avec des prototypes jetables (`prototype`)

Face à une interaction d'interface nouvelle, à un ordre de hooks de framework ou à un choix algorithmique sans précédent dans la base de code, appliquez `exhaust-the-design-space` : cessez de débattre en prose et exécutez le playbook `prototype` dans un répertoire temporaire pour construire côte à côte 2 à 3 variantes légères commutables. C'est la seule étape où vous faites l'impasse sur la propreté du code et les garde-fous de tests. L'objectif est de trancher les questions de conception avec des preuves observées à coût minimal, de jeter le prototype, puis d'implémenter proprement la véritable fonctionnalité.

```text
/poteto-mode Construisez un prototype jetable pour l'intégration de webhook-guard dans un répertoire temporaire afin de comparer deux options Express : un middleware raw-body au niveau de la route contre un parseur de corps global personnalisé. Mesurez le comportement de vérification de signature et les cas limites de fenêtre de rejeu pour les deux, affichez les sorties observées et recommandez une option. Ne touchez pas aux fichiers sources du projet.
```

**Ce que vous verrez ensuite** :

1. L'agent construit des variantes légères et commutables dans un dossier temporaire séparé, sans échafaudage de production ni couches d'abstraction.
2. Il exerce chaque variante en conditions réelles (captures d'écran pour les options d'interface, ou requêtes réelles et cas limites pour les options backend), compare les compromis à partir des données observées, indique le chemin temporaire et précise explicitement que le prototype est jetable et ne doit pas être livré.

## Tester la robustesse avec `/interrogate` et figer le plan

Ne lancez jamais `/interrogate` sur un document de conception purement textuel. Sa règle impose que seuls survivent les défauts prouvés par une sortie en échec sur du code réel. Sans code exécutable, les contradicteurs ne peuvent pas vérifier leurs constats et finissent par inventer des risques hypothétiques. Exécutez `/interrogate` une fois votre prototype exécutable ou votre diff de branche disponible :

```text
/interrogate Menez une revue critique du prototype et du contrat webhook-guard actuels. Ne conservez que les défauts sur cas limites reproductibles par de vraies commandes qui enfreignent réellement le contrat README, et ignorez les remarques de style ou de nommage.
```

Une fois le contrat, l'architecture et les cas limites stabilisés, demandez à `/poteto-mode` de figer la conception finalisée dans une liste de contrôle de déploiement actionnable. Pour un travail s'étalant sur plusieurs PR, il s'oriente automatiquement vers le playbook `multi-phase-plan` :

```text
/poteto-mode La conception est arrêtée. Découpez le déploiement de webhook-guard en petites PR vérifiables indépendamment. Chaque étape doit correspondre à un cas d'usage concret du README et inclure une commande d'acceptation exécutable à l'exécution, et pas seulement « réussir les tests unitaires ». Ne commencez pas encore à coder.
```

**Ce que vous verrez ensuite** :

1. `/interrogate` mobilise plusieurs modèles configurés en tant que contradicteurs cherchant à casser le prototype, en séparant son rapport en `Findings` (uniquement les bugs fiables reproduits par commande qui enfreignent l'intention) et `Dropped` (hypothèses filtrées accompagnées de leurs motifs, que vous pouvez examiner et réhabiliter).
2. Le plan de déploiement liste l'ordonnancement, les dépendances, les fichiers touchés et les vérifications d'acceptation à l'exécution sans modifier prématurément le code de production. L'exécution ne démarre que lorsque vous donnez explicitement l'accord à l'agent.

## Dérives fréquentes et corrections rapides

| Ce que vous observez | Ce qui a dérapé | Répondez avec ce message |
| --- | --- | --- |
| L'agent commence à écrire des fichiers de production avant que le README et les frontières ne soient fixés | Il a sauté le verrouillage du contrat et de l'architecture et figé l'interne trop tôt | `Arrêtez d'écrire du code de production. Alignez d'abord le contrat README côté appelant et comparez deux architectures avec /architect.` |
| L'agent exécute `/interrogate` sur une proposition textuelle avant tout prototypage | Aucun code exécutable n'existe pour la vérification contradictoire par commande | `Construisez d'abord un prototype minimal exécutable dans un répertoire temporaire, puis lancez /interrogate sur des résultats d'exécution réels.` |
| L'agent copie directement le code temporaire de `prototype` dans les dossiers de production | Mélange de code de décision jetable et des standards de production | `Ce prototype ne sert qu'à choisir une direction. Conservez les conclusions et réimplémentez proprement dans les dossiers de production selon le playbook feature.` |
| Les tâches du plan découpé indiquent seulement « implémenter le module et passer les tests unitaires » | Les critères d'acceptation sont vagues et déconnectés du contrat README | `Reliez chaque tâche à un scénario réel d'appelant dans le README et ajoutez une commande d'acceptation exécutable à l'exécution.` |

## Pour aller plus loin

- Pour resserrer une idée vague et faire émerger les contraintes cachées avant de rédiger un contrat, revenez à [Cadrer les prompts et orienter le travail](01-frame-prompts-and-steer.md).
- Une fois la conception arrêtée et lorsque vous êtes prêt à implémenter ou refactoriser proprement, passez à [Développer des fonctionnalités et refactoriser en toute sécurité avec `/poteto-mode`](05-build-features-and-refactor.md).
- Pour déployer des solutions concurrentes, des tranches parallèles ou des revues contradictoires à plus grande échelle, lisez [Travail en parallèle, mise en concurrence de solutions et revue contradictoire](09-parallel-work-and-code-review.md).
