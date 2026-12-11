---
title: "Exécutions autonomes nocturnes, mise en pause et passation"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie III · Collaboration parallèle, livraison et équipe"
chapter: "15"
canonical_html: "https://pstack.qiwihui.com/fr/how-to/12-overnight-and-handover.html"
markdown_url: "https://pstack.qiwihui.com/fr/how-to/12-overnight-and-handover.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Exécutions autonomes nocturnes, mise en pause et passation

Lorsque vous laissez une IA fonctionner seule pendant des heures, deux modes d'échec apparaissent rapidement. Sans condition de fin objective, elle s'arrête trop tôt avec un résultat insuffisant. Sinon, elle laisse des modifications partielles et non commitées qui obligent la session suivante à repartir de zéro.

`pstack` découpe les longues exécutions en boucles vérifiables, interruptibles et prêtes pour la passation. Ce guide couvre l'exécution nocturne fiable de tâches uniques ou de files de PR en parallèle, la conception de workflows sur mesure pour les migrations complexes, la mise en pause propre ou la reprise de la branche d'une autre session, ainsi que la remise à niveau rapide au retour grâce à quatre commandes concrètes.

## Exécutions nocturnes sur une tâche unique : `autonomous-run` et `/loop`

Lorsque vous souhaitez qu'un agent itère sur un objectif jusqu'à sa réussite, énoncez un prédicat de fin vérifiable (un test ou un script objectif qui réussit ou échoue) sous `/poteto-mode` et demandez-lui de ne pas s'arrêter. Cela oriente l'exécution vers le playbook `autonomous-run`.

```text
/poteto-mode Corrige le plantage par manque de mémoire sur les gros fichiers dans le point d'entrée d'import de commandes. Continue jusqu'à la fin et ne t'arrête pas. Terminé signifie que le script de test de charge CSV de 50 000 lignes réussit 3 exécutions consécutives avec un pic mémoire inférieur à 256 Mo.
```

**Ce que vous verrez ensuite** :

1. **Verrouiller d'abord le prédicat de fin** : L'agent enregistre la condition de fin vérifiable avant toute modification. S'il se heurte à un blocage, il change d'approche plutôt que d'assouplir la vérification.
2. **Réveil planifié avec `/loop`** : Il utilise la commande `/loop` intégrée à l'hôte (et non un skill `pstack`) comme minuteur. Pendant l'attente de la CI ou des fusions, il associe un sous-agent observateur à un battement de secours plus espacé ; sinon, le délai suit l'intervalle de retest.
3. **Petits commits et correctifs annexes** : Chaque cycle applique la plus petite modification étayée par des preuves, vérifie une unité à la fois selon `sequence-verifiable-units`, commite l'avancement et annule les impasses. Les skills défaillants ou les petits bugs voisins font l'objet de PR distinctes, et chaque cycle enregistre une ligne via `/show-me-your-work`. L'agent ne s'arrête que pour des actions irréversibles, des choix produit ou de véritables impasses.

## Livraison parallèle par lots : `autopilot-full` et `autopilot-stack`

Lorsque vous avez une file de PR à faire exécuter en parallèle par plusieurs agents, choisissez entre deux modes selon les autorisations de fusion automatique et d'empilement :

- **`autopilot-full` (livraison parallèle avec fusion automatique pour les éléments autorisés de la file)** : Un coordinateur assigne un responsable par PR, chacune étant créée directement depuis le tronc (sans empilement). Une fois que le responsable a exécuté `/deslop` et `/no-comments` puis rebasé sur le dernier tronc, une équipe de vérification `/swarm` indépendante n'ayant pas écrit le code lance des contrôles en direct et des audits. Le coordinateur interroge l'état toutes les heures via `/loop 1h`, remplace les workers bloqués sur la base de vrais effets de bord (push ou journaux), signale les changements avec `/ketchup` (ou reste silencieux si rien n'a changé) et fige tout en lecture seule dès que vous demandez l'arrêt. Les PR autorisées de la file fusionnent automatiquement dès que les derniers commits du tronc sont confirmés sûrs.
- **`autopilot-stack` (PR empilées autorisées, toutes s'arrêtent avant la fusion humaine)** : La vérification et l'interrogation par `/loop` suivent les mêmes règles avec deux différences. D'abord, il ne fusionne jamais automatiquement ; chaque PR verte et vérifiée attend sur son commit votre décision. Ensuite, les PR dépendantes peuvent s'empiler ; lorsqu'une PR inférieure est mise à jour, les PR supérieures se rebasent automatiquement et réutilisent la preuve précédente si leur `git patch-id` reste inchangé.

## Workflows sur mesure quand aucun playbook ne convient : `/figure-it-out`

Pour les migrations transverses ou les gros chantiers que vous prévoyez d'auditer après votre absence lorsqu'aucun playbook standard ne convient, lancez `/figure-it-out` afin que l'agent conçoive le workflow avant de toucher au code.

```text
/figure-it-out Migre le middleware d'authentification des sessions héritées vers des jetons sans état sans casser la connexion desktop ou mobile, et laisse une piste de décision auditable.
```

**Ce que vous verrez ensuite** :

1. **Cadrer le périmètre et ordonner par risque (Phases A et B)** : L'agent dimensionne le travail, rédige un prédicat de fin falsifiable, découpe des unités indépendantes en plaçant le risque inconnu le plus élevé en premier, construit le harnais et la base de référence avant modification, et n'exécute `/architect` qu'aux embranchements irréversibles. Les exécutions de plusieurs heures présentent la liste des phases avant de démarrer.
2. **Boucle de preuves et piste d'audit (Phases C à E)** : Chaque unité compare des artefacts réels à la base de référence pour rendre un verdict `VERIFIED`, `NOT VERIFIED` ou `INCONCLUSIVE` (une preuve manquante ne compte jamais comme réussie), journalise chaque étape via `/show-me-your-work` et encode les leçons récurrentes dans des scripts ou des contrôles à la fin.

## Mettre en pause proprement et reprendre des branches : `pause-safely` et `session-pickup`

### Mettre en pause en sécurité avec `pause-safely`

Ce playbook ne s'exécute que lorsque vous demandez explicitement une pause (il ne se déclenche jamais de lui-même si vous avez demandé à l'agent de continuer). L'agent termine ou revient à une frontière atomique propre, annule les sous-agents imbriqués et n'ouvre jamais de PR ni ne pousse sans demande. Il sauvegarde les modifications de l'espace de travail dans un commit `wip:` clair (en notant sur la première ligne si l'arbre est cassé le cas échéant) et écrit l'intention, l'avancement vérifié, les prochaines étapes et les fichiers clés dans une note de reprise hors du chat (comme `/tmp/auth-migration-resume.md`), en pointant vers tout journal `/show-me-your-work` existant plutôt que de le dupliquer.

### Reprendre une branche précédente avec `session-pickup`

Lorsque vous démarrez une nouvelle session ou reprenez une branche inachevée, enchaînez directement avec `session-pickup` :

```text
/poteto-mode Reprends la branche feat/token-migration en utilisant la note de reprise /tmp/auth-migration-resume.md selon session-pickup, et termine le reste de la migration.
```

**Ce que vous verrez ensuite** :

1. **Lire uniquement l'historique limité à l'espace de travail** : Il n'inspecte que le répertoire `agent-transcripts/` de l'espace de travail courant, les liens de session cloud ou les enregistrements de branches poussées, en utilisant un sous-agent pour compresser les longs journaux.
2. **Reprendre au point exact d'arrêt** : Il compare `git log` et `git diff` pour séparer le travail terminé des étapes restantes, considère la piste de décision précédente comme faisant foi au lieu de refaire ce qui est fini, tout en vérifiant les affirmations héritées sur de vrais artefacts avant d'annoncer que c'est terminé.

## Se remettre à niveau vite et auditer les décisions au retour

Après une exécution nocturne ou lorsque vous revenez sur un fil ancien, copiez et exécutez directement ces quatre commandes :

```text
/ketchup
```

```text
/ketchup-video
```

```text
/show-me-your-work Audite decisions.tsv par rapport à la transcription de cette session, puis lance une revue par sous-agent cross-modèle et affiche la section Attention.
```

```text
/recall Fais-moi le point sur le travail de la semaine dernière concernant l'export de commandes et la file de reprise, vérifie l'état actuel de Git et des PR, et donne-moi une seule prochaine étape recommandée.
```

| Outil | Quand l'utiliser | Sortie principale et comportement |
| --- | --- | --- |
| `/ketchup` | Au retour après une absence pour prendre des décisions | Résumé en lecture seule de tout ce qui s'est passé depuis votre dernier message, visuels en premier, moins de 100 mots de texte brut, plus chaque point en attente de votre réponse avec preuves, risques et recommandation. |
| `/ketchup-video` | Pour les gros lots plus faciles à regarder qu'à lire | Même fenêtre que `/ketchup`, rendue sous forme d'une courte vidéo de diapositives muette en format paysage sous-titrée (par exemple `.mp4`) avec les actions en attente en texte dessous. |
| `/show-me-your-work` | Journalisation et audit des décisions nocturnes | Fichier `decisions.tsv` en ajout seul (horodatage, phase, décision, justification, pointeur de preuve, résultat) où les erreurs sont remplacées par de nouvelles lignes ; s'auto-audite par rapport à la transcription et lance une revue par modèle d'un autre fournisseur pour la section `Attention`. |
| `/recall` | Reconstitution du contexte multi-chats avant de démarrer | Recherche en parallèle dans les chats récents de l'espace de travail ainsi que dans Git, les tickets et l'historique d'erreurs, vérifie l'état en direct et renvoie un condensé, des fils étiquetés et une prochaine étape. |

## Aller plus loin

- Revenir à la création de PR, à la surveillance de la CI et à la fusion sûre : [Livrer des PR, surveiller la CI et fusionner en sécurité](./11-pr-shipping-and-babysit.md)
- Encoder les leçons nocturnes dans les garde-fous du dépôt et les skills personnels : [Standards d'équipe et skills personnalisés](./13-team-standards-and-custom-skills.md)
- Comprendre pourquoi la mémoire durable vit dans le code et les quatre étapes vers une automatisation sûre : [Architecture, adaptateurs et automatisation sûre](../explanation/02-architecture-and-safe-automation.md)
