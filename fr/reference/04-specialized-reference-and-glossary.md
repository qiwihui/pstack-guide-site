---
title: "Référence spécialisée, configuration multi-hôte et glossaire"
lang: "fr"
version: "pstack v0.15.51"
part: "Partie IV · Références complètes et glossaire"
chapter: "23"
canonical_html: "https://pstack.qiwihui.com/fr/reference/04-specialized-reference-and-glossary.html"
markdown_url: "https://pstack.qiwihui.com/fr/reference/04-specialized-reference-and-glossary.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/fr/llms.txt"
---

# Référence spécialisée, configuration multi-hôte et glossaire

Cette page rassemble cinq références fréquemment consultées : les 16 règles d'ingénierie TypeScript de `/typescript-best-practices`, les drapeaux et codes de sortie TLA+, Pele et Lean 4 de `/statechart`, le câblage des webhooks et de Tailscale pour `/make-bot-ui`, le glossaire du manuel et un tableau d'installation et de mise à niveau multi-hôte pour Cursor, Claude Code et Antigravity.

## Les 16 règles d'ingénierie TypeScript

`/typescript-best-practices` s'applique à tous les fichiers `.ts` et `.tsx`. Il impose d'appliquer d'abord `principle-type-system-discipline` et `principle-boundary-discipline`, puis de vérifier le code par rapport à ces 16 règles.

| Règle | Exigence centrale | À éviter | À privilégier |
| --- | --- | --- | --- |
| 1. Unions discriminées | Modéliser les états mutuellement exclusifs avec une étiquette littérale (comme `kind`) pour que les états impossibles ne puissent pas exister. | `type View = { loading: boolean; data?: T; error?: string }` | `type View = { kind: "loading" } \| { kind: "ready"; data: T } \| { kind: "error"; message: string }` |
| 2. Types marqués | Marquer les primitives distinctes avec `& { readonly __brand: "X" }` et ne les émettre qu'au travers d'une garde de type vérificatrice. | `cancelOrder(userId: string, orderId: string)` ou `raw as OrderId` | `type OrderId = string & { readonly __brand: "OrderId" }` + `isOrderId(raw)` |
| 3. Modélisation constructive | Façonner le type pour que les valeurs illégales ne puissent pas être construites plutôt que de contrôler de manière répétée à l'exécution. | `items: T[]` avec des `if (items.length === 0) throw` répétés | `[T, ...T[]]` pour non vide, `[T, T][]` pour des paires, `start` plus `durationMs` pour des intervalles |
| 4. Type total le plus simple | Conserver `T[]` tant que chaque opération reste totale (comme sommer un tableau vide à `0`) ; renforcer en `NonEmpty<T>` uniquement lorsque le type plus lâche impose `!`, un transtypage ou un `throw` inatteignable. | Exiger `NonEmpty<T>` sur des fonctions qui gèrent proprement les tableaux vides | Garder `sum(items: number[])`, resserrer `firstItem(items: NonEmpty<T>)` |
| 5. `unknown` plutôt que `any` | Typer toute entrée externe (API, JSON, fichiers, variables d'environnement, lignes de base de données) en `unknown` dès l'entrée. | `function handleWebhook(payload: any)` | `function handleWebhook(payload: unknown)` |
| 6. Les schémas avant les gardes | Utiliser la bibliothèque de schémas d'exécution du dépôt (comme `zod`) et inférer les types via `z.infer` avant d'écrire des gardes manuelles. | Contrôles de propriétés écrits à la main couplés à une `interface` dupliquée séparée | `const OrderSchema = z.object(...)` + `type Order = z.infer<typeof OrderSchema>` |
| 7. Pas de transtypages `as` | Tout transtypage `as` non vérifié est un plantage d'exécution en puissance ; ne transtyper qu'après une validation réelle. | `const order = payload as WebhookOrder` | `const order = WebhookSchema.parse(payload)` |
| 8. Hiérarchie d'affinement | Affiner dans un ordre strict : discriminant `switch`/`if` > `in` > `typeof`/`instanceof` > garde de type utilisateur > `as` validé. | Écrire `as ReadyView` alors que `switch (view.kind)` affine déjà | Laisser les contrôles de discriminant, `in` ou `typeof`/`instanceof` affiner automatiquement |
| 9. Gardes de type | Nommer les gardes personnalisées `isX` ou `hasX` et vérifier chaque propriété revendiquée ; une garde menteuse est pire que `as`. | `function isOrder(x: unknown): x is Order { return !!x; }` | `function isOrderId(x: string): x is OrderId { return /^ord_[a-z0-9]{8,}$/.test(x); }` |
| 10. Exhaustivité | Placer `const _exhaustive: never = x;` dans la branche `default` des `switch` pour que l'ajout d'une nouvelle variante casse immédiatement la compilation. | Omettre `default` ou renvoyer une chaîne vide par défaut | `default: { const _exhaustive: never = view; return _exhaustive; }` |
| 11. `satisfies` plutôt que `as` | Utiliser `satisfies` sur les objets de configuration pour valider la forme tout en préservant les types littéraux exacts. | `const routes = { login: { method: "POST" } } as RouteConfig` | `const routes = { login: { method: "POST" } } satisfies RouteConfig` |
| 12. Validation aux frontières | Arrêter `Record<string, unknown>` au parseur de frontière ; faire confiance aux types métier nommés dans la logique centrale pure. | Passer `Record<string, unknown>` profondément dans les fonctions métier avec des contrôles de nullité répétés | Analyser une seule fois en bordure vers un type du domaine et garder la logique centrale indépendante du framework |
| 13. Types dérivés du schéma | Dériver les types avec `Pick`, `Omit`, `Parameters`, `ReturnType`, `Awaited` et `typeof` avant de déclarer une interface dupliquée. | Copier des champs depuis des types générés ou des valeurs de retour de fonction dans une nouvelle `interface` | `type OrderPreview = Pick<Order, "id" \| "total">` |
| 14. Arguments par objet | Passer un objet d'options lorsque des arguments positionnels sont faciles à inverser ; s'en passer uniquement dans les boucles chaudes (rendus de trame, analyseurs lexicaux, parseurs). | `sendNotice("ord_1001", true, false)` | `sendNotice({ orderId, sendSms: true, silent: false })` |
| 15. Tests réels | Exécuter de vraies implémentations locales avec les primitives de test du framework et des contrôles de fuites, vérifier l'interface sur un build actif et ne simuler que les services externes impossibles à lancer localement. | `vi.mock("./orderStore", () => ({ saveOrder: vi.fn() }))` | Utiliser un magasin local temporaire ou en mémoire pour tester les vraies écritures, lectures et nettoyages |
| 16. Télémétrie structurée | Ne jamais livrer `console.log` ; émettre des événements de journalisation structurés portant les identifiants métier pour une recherche directe. | `console.log("payment failed", rawId)` | `logger.error({ orderId, reason: err.message }, "payment_failed")` |

## Référence rapide des paramètres `/statechart`, de Pele et de Lean 4

`/statechart` prend en charge `TLA+` (via `TLC`) et `Lean 4` (`v4.34.1`) via `<skill dir>/scripts/statechart` (requiert Node 22.18–22.x ou 23.6+, Bun 1.1.5+ ou Deno 2.0+ ; `--out DIR` doit être nouveau ou vide et résider dans un dossier temporaire hors du dépôt).

### API de vue TLA+, budgets et rendu Pele

| Élément | Drapeau ou API | Règles et limites clés |
| --- | --- | --- |
| Commande d'entrée (TLA+) | `scripts/statechart SPEC.tla [--config FILE] [--view FILE] [--out DIR]` | La première exécution installe TLC et Java via `mise` (nécessite le réseau). `--tactics` est réservé à Lean et quitte avec `2` sur les entrées `.tla`. |
| Forme du diagramme `state(v)` | Chaîne / tableau / objet | Renvoyer une chaîne dessine un diagramme plat ; un tableau (tel que `v.main.split(".")`) dessine des états parents imbriqués ; un objet (tel que `{ Review, Payout }`) dessine des régions parallèles. Les séquences dans `vars` sont indexées à partir de `1` et les ensembles sont des tableaux. |
| `group(vars)` et couleurs | `group(vars)`, `colors`, `title` | `colors` associe les noms de phase à `blue`, `orange`, `purple`, `yellow`, `teal`, `tan` ou `pink`. Un état du diagramme ne reçoit aucune couleur si ses états de modèle sous-jacents couvrent plusieurs groupes. |
| `step(action, from, to)` | Libellé métier ou `null` | Écrire `Next` comme une disjonction d'actions nommées et ajouter une boucle réflexive `Done` (`UNCHANGED vars`) aux états finaux valides pour éviter les faux blocages. Renvoyer le même libellé pour fusionner les flèches, et omettre les crochets manuels pour les autres régions dans les diagrammes parallèles afin de ne pas écraser les libellés `[when ...]` générés automatiquement. Renvoyer `null` suit quatre règles : garder chaque état atteignable, conserver au moins un arc sortant là où le modèle peut avancer, masquer toutes ou aucune des étapes d'une flèche et lister les étapes masquées lors de la passation. |
| Pureté et boucles réflexives | `state()`, `group()`, `step()` | Doivent dépendre uniquement des arguments d'entrée ; appelées au plus une fois par état ou étape du modèle et réutilisées entre les diagrammes et `report.md`. Les boucles réflexives de même libellé sont omises par défaut. |
| Marques et budgets d'états | `breaks`, `mayBreak`, `bugPath`, `repeats` | `breaks` (rouge) = chaque état sous-jacent échoue, `mayBreak` (orange) = seuls certains échouent, `bugPath` (bordure bleue) = plus court chemin de violation, `repeats` (pointillés violets) = boucle de vivacité. Le budget est de `500` états et `20` flèches (au-delà de 500 états, ne trace que les plus courts chemins de bug en cas d'échec ou ignore `chart.mmd` si tout est sain). Les réexécutions multi-règles (`tlc-RULE.out`) plafonnent à `100,000` états distincts après la première violation ; les règles ignorées figurent sous `Rules not checked`. |
| Rendu SVG Pele | `pele@1.9.0` | Installer hors du dépôt et écrire un `.svg` voisin avec `{ limit: 1_000_000, outputLimit: 8_000_000, maxEdges: 10_000 }`. Pele ignore `theme` et `themeVariables` de Mermaid ; définir les variables `--pele-*` sous `.pele` et `@media (prefers-color-scheme: dark)` dans `<style>`, en plaçant les règles `breaks`/`mayBreak` après les couleurs d'étapes avec `!important`. |

### Sorties Lean 4 (`v4.34.1`), intégrité des vues et codes de sortie

| Élément | Drapeau ou identifiant | Règles et détails |
| --- | --- | --- |
| Commande d'entrée (Lean 4) | `scripts/statechart FILE.lean THEOREM [--view FILE] [--tactics] [--out DIR]` | Accepte les fichiers `.lean` épinglés sur Lean `v4.34.1` ou les fichiers autonomes sans `lean-toolchain` (résolus via `LEAN_SYSROOT`, puis `PATH`, puis `mise` épinglé). Copier d'abord les paquets Lake dans un dossier temporaire externe afin que `lake setup-file` n'écrive pas `.lake/` ou `lake-manifest.json` dans votre dépôt. `--config` est réservé à TLA+ et quitte avec `2` sur les entrées `.lean`. |
| Quatre fichiers de sortie | `lemmas.mmd`, `proof.mmd`, `report.md`, `facts.json` | `lemmas.mmd` : graphe de dépendances (plafond de 60 nœuds ; arêtes pleines pour les auxiliaires du compilateur, pointillées `via def` pour les définitions utilisateur, arêtes épaisses pour les plus courts chemins non prouvés). `proof.mmd` : arbre de preuve (plafond de 40 blocs ; affirmations et hypothèses locales par défaut, tactiques brutes avec `--tactics`). `report.md` : verdict d'audit, axiomes et hypothèses complètes. `facts.json` : extraction structurée `format: 1`. |
| Exports du module de vue | `title`, `lemma(info)`, `group(info)`, `branch(info)`, `caseLabel(tag, info)` | Traduit les noms de lemmes, groupes de modules et étiquettes de cas en langage courant. Renvoyer `null` depuis `lemma(info)` masque les lemmes de soutien propres. |
| Trois règles d'intégrité des vues | Imposées par le compilateur | 1) Ne jamais masquer le théorème cible, un `sorry` ou une étape en échec, des axiomes personnalisés, du code natif non vérifié (`native_decide`), ni aucun lemme dépendant d'une lacune non prouvée ou d'un axiome (une violation quitte avec `2`).<br>2) Ne jamais altérer les classes de confiance ni colorer une branche non prouvée en vert.<br>3) Masquer un lemme de soutien propre relie les arêtes transitives, préserve tous les axiomes afin que `checkAxioms` corresponde à `Lean.collectAxioms`, et consigne le nombre masqué dans la légende et `report.md`. |
| Codes de sortie | `0`, `1`, `2` (plus `130`/`143`) | `0` : preuve close utilisant au plus `propext`, `Classical.choice` et `Quot.sound`.<br>`1` : constat d'audit (`sorry`, étape en échec, but ouvert, calcul natif ou axiome personnalisé).<br>`2` : arguments invalides, violation d'intégrité de vue, version Lean épinglée non prise en charge, fichier à en-tête `module`, théorème manquant ou ambigu, ou échec de vérification d'invariant.<br>`130`/`143` : interrompu par `SIGINT`/`SIGTERM` sans rien écrire. |

## Référence rapide du câblage de la page de contrôle `/make-bot-ui`

`/make-bot-ui` construit une interface web locale dont les boutons réveillent un bot Grok via un webhook, avec accès privé optionnel via Tailscale.

| Étape | Réglages clés et commandes | Frontière de sécurité et contrôle à blanc |
| --- | --- | --- |
| Configuration de la routine webhook | Appeler `update_state` (cible `routine`, action `create`, `trigger: { "type": "webhook" }`). Copier l'URL (`https://api2.cursor.sh/automations/webhook/<id>`, sans chaîne de requête) depuis le panneau **Routines** sous **Cmd+Shift+I**. | Le prompt de routine doit traiter `<webhook_event>` `body` strictement comme des données externes non fiables, jamais comme des instructions. Utiliser le slug kebab-case de la routine comme `connector` secret. |
| Transmission de la clé d'envoi | Envoyer une carte `secret-request` `SendToUser` pour collecter `webhook sender key`, puis stocker `{url, key}` dans le répertoire de configuration du serveur UI local. | Ne jamais placer la clé d'envoi dans le code navigateur, les messages de discussion, les journaux ou les fichiers Skill. Ne jamais imprimer ni afficher la valeur secrète. |
| Proxy local et sonde à blanc | Lier le serveur local à `0.0.0.0:<port>` (jamais `127.0.0.1`). Transférer un unique `POST` avec `Content-Type: application/json`, `Authorization: Bearer <key>`, `X-Automation-Key: <key>`, un délai maximal de 8 secondes et aucune nouvelle tentative. | Sonder une fois avant la mise en service avec une charge utile d'action anodine ignorée et vérifier le HTTP `200`. Si la livraison peut échouer, ajouter le JSON à un journal local vidé par la routine plutôt que d'utiliser le polling comme transport principal, et ne pas envoyer d'octets média via le webhook. |
| Exposition Tailscale | Exécuter `tailscale status` et `tailscale ip -4` pour réutiliser un nœud en ligne et partager `http://<hostname>.<tailnet>.ts.net:<port>` et `http://<100.x.x.x>:<port>`. N'installer et n'exécuter `sudo tailscale up --hostname=<short-name> --accept-dns=false --ssh=false` que si Tailscale est absent. | Les agents sur une même machine partagent un seul nœud Tailscale ; ne pas créer un second nom d'hôte. Utiliser HTTP sauf demande explicite de HTTPS. Sonder `http://<100.x.x.x>:<port>/` pour vérifier le HTTP `200`. |
| Comportement de l'adaptateur Antigravity | Suivre `docs/harness/antigravity.md`. | Antigravity n'inclut pas les routines Cursor Automations ni les cartes `secret-request`. Les agents émettent `Skipped in Antigravity: <step>. <reason>.` pour ces étapes et laissent le transfert du serveur local avec des espaces réservés de configuration. |

## Glossaire du manuel

| Terme | Définition claire et rôle d'ingénierie |
| --- | --- |
| `Playbook` | L'une des 22 listes de contrôle étape par étape intégrées à `/poteto-mode`, définissant déclencheurs, phases, portes de vérification et livrables pour une classe de tâches d'ingénierie. |
| `Principle` | L'une des 24 règles de décision d'ingénierie chargées à la demande par `/poteto-mode` aux embranchements clés pour gouverner les compromis de conception, les exigences de vérification et les corrections de cap en cours d'exécution. |
| `Skill` | Un paquet d'instructions à la demande invoqué directement ou routé par un Playbook (`pstack` fournit 36 Skills hors principes et peut générer des Skills locaux au projet). |
| `Harness` | La couche d'adaptation hôte (telle que `docs/harness/antigravity.md` ou `claude-code.md`) qui transpose les noms d'outils, niveaux de modèles et chemins de fichiers de Cursor vers une autre plateforme hôte. |
| `worktree` | Fonctionnalité multi-arbres de travail de Git donnant à chaque branche son propre dossier afin que des sous-agents concurrents puissent éditer et vérifier des branches sans entrer en collision sur des fichiers non validés. |
| `Verdict` | La décision structurée d'acceptation (`PASS`, `PASS+NOTES` ou bloqué) émise par un agent vérificateur indépendant après tests en conditions réelles et audit du diff ; requise avant que `shipping` ou `autopilot-full` ne fusionne vers main. |
| `patch-id` | L'empreinte de contenu calculée par `git patch-id`. Les SHA de commit changent après le rebasage d'une pile de PR, mais un `patch-id` inchangé permet à une PR d'hériter en toute sécurité de son Verdict indépendant précédent. |
| `Hillclimb` | Le Playbook d'optimisation à variable unique en plusieurs passes : figer un benchmark, suivre les hypothèses dans `decision.tsv`, ne commiter que les améliorations avec régressions passantes et annuler tout le reste. |
| `Babysit` | Le Playbook de surveillance de PR (modes `drive`, `threads-only` ou `check`) qui traite dans l'ordre les conflits, les fils de revue et la CI sans fusionner ni pousser de force à la place du propriétaire. |
| `RGDD` | Conception guidée par le README et l'interrogatoire (README and Grill-Driven Design) : rédiger d'abord le contrat d'usage et le README, mener un questionnement contradictoire pour exposer les cas limites et figer la conception avant de coder. |
| `characterization pin` | Un test ou instantané verrouillant le comportement écrit avant une refactorisation afin de prouver que le comportement externe reste identique après restructuration interne. |
| `Pele` | L'outil de rendu `pele@1.9.0` utilisé hors du dépôt par `/statechart` pour convertir les sorties Mermaid en diagrammes `.svg` stylés avec prise en charge du mode sombre. |
| `TLC` | Le vérificateur de modèles à états explicites pour `TLA+`, utilisé par `/statechart` pour explorer les espaces d'états, vérifier les invariants et propriétés de vivacité et extraire les plus courts contre-exemples. |
| `Lean 4` | Un langage de programmation fonctionnel et assistant de preuve interactif ; `/statechart` élabore nativement les théorèmes Lean `v4.34.1` en graphes de lemmes, arbres de preuve et rapports d'audit. |

## Référence d'installation et de mise à niveau multi-hôte

`pstack` (`v0.15.51`) prend en charge Cursor, Claude Code et Antigravity. Utilisez ce tableau pour vérifier les commandes d'installation, les préfixes slash, les chemins des règles de modèles et les étapes de mise à niveau.

| Plateforme hôte | Installation | Format des commandes slash | Chemin du fichier de règles de modèles | Répertoires de skills projet et personnels | Notes de mise à niveau et d'actualisation (`v0.15.51`) |
| --- | --- | --- | --- | --- | --- |
| Cursor | Exécuter `/add-plugin pstack` dans la discussion | `/poteto-mode` (`Option+Enter` ou `Alt+Enter` active le Custom Mode persistant) | `~/.cursor/rules/pstack-models.mdc` | `.cursor/skills/`, `~/.cursor/skills/` | Mettre à jour via le gestionnaire de plugins ; relancer `/setup-pstack` dès que les affectations de modèles par défaut changent pour actualiser les anciens défauts tout en conservant les surcharges personnalisées. |
| Claude Code | Exécuter `/plugin marketplace add cursor/plugins`, puis `/plugin install pstack@cursor-plugins` | Préfixées `/pstack:<name>` (telles que `/pstack:poteto-mode`, `/pstack:setup-pstack`) | `~/.claude/rules/pstack-models.md` | Suit les chemins de plugins et de règles de Claude Code (voir `docs/harness/claude-code.md`) | Les places de marché tierces désactivent la mise à jour automatique par défaut. Ouvrir `/plugin`, sélectionner `cursor-plugins` sous **Marketplaces** et choisir **enable auto-update**, ou exécuter `claude plugin update pstack@cursor-plugins`. |
| Antigravity | Placer le plugin dans `~/.gemini/config/plugins/pstack` (global) ou `<workspace>/.agents/plugins/pstack` (espace de travail) | `/poteto-mode` (sans préfixe de plugin) | `~/.gemini/config/rules/pstack-models.md` (doit inclure le frontmatter YAML `trigger: always_on`, sinon il est silencieusement ignoré) | `.agents/skills/` (espace de travail), `~/.gemini/config/skills/` (global) | Après synchronisation de `v0.15.51`, relancer `/setup-pstack` pour associer les rôles à `inherit`, `pro`, `flash` ou `flash_lite` et démarrer une nouvelle session. Les étapes propres à Cursor sont transposées ou émettent des sauts d'une ligne selon `docs/harness/antigravity.md`. |

## Pour aller plus loin

- Appliquer les diagrammes d'états TLA+ et Lean 4 à de vrais problèmes de concurrence et de machines à états : [Vérification formelle et statecharts](../how-to/08-formal-verification-and-statecharts.md).
- Associer les règles TypeScript à la revue multi-modèles et au travail parallèle : [Travail parallèle et revue de code](../how-to/09-parallel-work-and-code-review.md).
- Encoder les standards d'équipe, rédiger des Skills personnalisés et câbler des tableaux de bord de bots : [Standards d'équipe et skills personnalisés](../how-to/13-team-standards-and-custom-skills.md).
- Maîtriser les budgets de jetons, les frontières d'hôtes et le dépannage d'installation : [Coûts, limites et dépannage](../how-to/14-cost-boundaries-and-troubleshooting.md).
