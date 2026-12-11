---
title: "Architectuur, adapters en veilige automatisering"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel III · Parallel werken, Oplevering & Teamstandaarden"
chapter: "17"
canonical_html: "https://pstack.qiwihui.com/nl/explanation/02-architecture-and-safe-automation.html"
markdown_url: "https://pstack.qiwihui.com/nl/explanation/02-architecture-and-safe-automation.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Architectuur, adapters en veilige automatisering

Om te begrijpen hoe `pstack` onder de motorkap werkt, draait het om drie ideeën: hoe de router een eindig contextvenster beschermt, hoe modelrouting en host-adapters workflows overdraagbaar houden tussen tools, en waarom engineeringgeheugen in de codebase moet leven voordat onbeheerde automatisering veilig wordt.

## De lazy-loading router `/poteto-mode` en subagent-isolatie

Lokale `pstack` v0.15.51 bevat 60 skill-directories (36 taak-skills en 24 `principle-*`-regels), 22 playbooks en 2 ingebouwde agents. Alles vooraf laden in elke chat verzwakt het redeneervermogen op twee manieren: niet-gerelateerde regels concurreren om aandacht, en echte bronbestanden en foutlogs worden te vroeg gecomprimeerd. Dat is precies het faalpatroon dat `guard-the-context-window` voorkomt.

Om die ballast te vermijden, fungeert `/poteto-mode` als een lichtgewicht router van grofweg honderd regels:

- **Standaard stil**: Behalve `/setup-pstack` declareren skills `disable-model-invocation: true`, zodat het installeren van de plugin niets injecteert in gewone beurten. Regels worden pas geladen wanneer je een skill expliciet aanroept of een gekoppeld Playbook die stap bereikt.
- **Enkele beurt versus persistente modus**: Op Enter drukken bij `/poteto-mode` koppelt de router aan één bericht en laat hem in latere beurten uitdoven. Starten als Custom Mode (Option+Enter op Mac, Alt+Enter op Windows, of Use as Mode) houdt de router actief over meerdere beurten totdat je afsluit; met `new task` kies je halverwege een chat een nieuw Playbook.
- **Duidelijke vierlagen-grenzen**: De router bevat alleen een index van één regel per trigger voor de 24 principes. Hij leest een volledig principebestand pas wanneer de voorwaarde wordt geactiveerd (zoals `attack-the-premise` lezen na twee mislukte pogingen op dezelfde hypothese) en citeert alleen principes die in die run daadwerkelijk zijn gelezen.

| Component | Aantal en pad | Kernverantwoordelijkheid | Moment van laden in context |
| --- | --- | --- | --- |
| Playbook | 22 bestanden in `poteto-mode/playbooks/` | Bepaalt de stapvolgorde en verificatiepoorten | Alleen 1 gekoppeld bestand laadt in de checklist |
| Principle | 24 mappen onder `principle-*` | Stuurt engineeringafwegingen en bewijsvoering | Index van één regel in router; volledige tekst bij trigger |
| Skill | 36 losse skill-mappen | Verpakt gespecialiseerde acties zoals review of ontwerp | Geladen bij expliciete aanroep of Playbook-stap |
| `poteto-agent` | Ingebouwde subagent in `agents/` | Voert zwaar werk uit in een geïsoleerde thread | Gestart bij delegatie van onderzoek, edits of review |

De hoofdthread en `poteto-agent` vormen een scheiding in twee lagen. Generieke subagents kennen de standaarden van slash commands niet en wijken snel af. `poteto-agent` start met een instructie op de eerste regel om `worker.md` te lezen, laadt de `SKILL.md` van `poteto-mode` en de regels van de host-adapter, en leest losse principes op afroep. Voor grote logs, scans over meerdere bestanden of parallelle reviews geeft de parent bestandspaden door in plaats van ruwe dumps te plakken, en levert de subagent alleen compacte bevindingen en bewijs terug. Nieuwe taken starten standaard nieuwe subagents; een bestaande worker wordt alleen hergebruikt om niet-gecommitte wijzigingen, een geïsoleerde workspace of een draaiend proces te behouden.

## Rolgebaseerde modelrouting en multi-host adapters

Elke stap op het diepste redeneerniveau draaien vertraagt batchcontroles en jaagt het tokenverbruik omhoog, terwijl lichte modellen overal inzetten complexe architectuur en debugging breekt. `/setup-pstack` wijst 9 rollen (gemarkeerd als `# defaults: 3`) toe over drie groepen: 5 kernrollen voor engineering en oordeelsvorming (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose`), 3 rollen voor multi-model review en beoordeling (`arena runners`, `interrogate reviewers`, `arena cross-judge pool`), en 1 rol voor mechanische uitvoering en verificatie (`swarm workers`).

Drie budgetten (`large` op `xhigh`, `medium` op `high`, `small` op `medium`) begrenzen elke rol op `xhigh` en schalen de inspanning langs `xhigh > high > medium > low`. De cross-judge pool kiest op volgorde uit de lijst een andere leverancier dan het parent-model (modellen van dezelfde leverancier beoordelen elkaar nooit kruislings). Rollen ingesteld op `inherit-parent` of `auto` volgen het chatmodel van de parent en treden nooit op als beoordelaar.

Omdat `pstack`-skills zijn geschreven met toolnamen uit Cursor, vertaalt een host-adapter (harness) tools, modelvelden en host-specifieke mogelijkheden tussen platformen:

| Aanpassingsgebied | Cursor (native basislijn) | Claude Code | Antigravity |
| --- | --- | --- | --- |
| Commando-syntaxis | Zonder prefix, zoals `/poteto-mode` | Met prefix `pstack:`, zoals `/pstack:poteto-mode` | Zonder prefix, zoals `/poteto-mode` |
| Modelregelbestand | `~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md` | `~/.gemini/config/rules/pstack-models.md` (vereist `trigger: always_on`) |
| Modelselectie | Exacte slug of `inherit-parent`/`auto` | Vertaald via Claude Code-adapter | Vier tier-enums `inherit`, `pro`, `flash`, `flash_lite` (nooit Cursor-slugs) |
| Subagents en isolatie | `Task`, `poteto-agent`, `environment: "cloud"` | Vertaald via Claude Code-adapter | `invoke_subagent`, `self`/`research`/`poteto-agent`, `Workspace: "branch"` of `"share"` |
| Host-specifieke functies | Native `/loop`, Bugbot, Automations | Toont een melding van één regel over overslaan en gaat verder | Toont `Skipped in Antigravity:` voor Automations of ontbrekende Bugbot-checks; gebruikt `gh` voor PR's |

Expliciete degradatie zorgt dat één engineeringproces blijft werken op meerdere hosts. Mogelijkheden met native equivalenten worden netjes vertaald (zoals `gh pr create` in Antigravity en onafhankelijke review-agents met rolprompts), terwijl strikt host-specifieke stappen transparant worden overgeslagen zonder de workflow te blokkeren.

Om deze workflow zonder wijzigingen aan upstream-bestanden te distribueren naar extra agent-runtimes, spiegelt [`pstack-all`](https://github.com/qiwihui/pstack-all) `cursor/plugins/pstack` één-op-één (60 Skills en 2 Agents) en bouwt vijf doelbundels vanuit losse adapters: `claude-code`, `antigravity`, `codex`, `copilot` en gedeeld `~/.agents/skills/` (`skills`). Harnesses met hook-ondersteuning bundelen een `SessionStart`-script dat de `poteto-mode`-routeringsinstructie injecteert en overrides van de modeltabel valideert met POSIX `awk`. Omdat Antigravity custom plugin-agents onder `agents/` tegen het viervoudige quotumtarief afrekent, laat de Antigravity-bundel de top-level `agents/` weg, verplaatst agent-prompts naar `references/agents/` en routeert subagents via de ingebouwde `self` en `research`.

## De codebase als duurzaam geheugen en de vier fasen naar veilige automatisering

Chatvensters zijn vluchtig. Zodra je een nieuwe thread opent, context comprimeert of parallelle workers start, verdwijnen mondelinge herinneringen en kopiëren nieuwe agents de code die ze in de buurt tegenkomen. Volgens `encode-lessons-in-structure` leeft duurzaam engineeringgeheugen in vijf dragers binnen de repository: architectuur- en statische controles, projectlokale verificatieskills, aangescherpte skills en regeltabellen, herbruikbare aanstuurscripts gebouwd onder `build-the-lever`, en controleerbare `decisions.tsv`-logs.

Nachtelijke loops draaien voordat een repository zichzelf kan verifiëren vermenigvuldigt alleen het herstelwerk. Veilige onbeheerde automatisering vereist dat je vier fasen op volgorde doorloopt:

1. **Directe verificatie**: Doorloop het echte pad zelf of begeleid eerst één agent van begin tot eind, zodat je weet hoe echte uitvoer en faalsignalen eruitzien, zonder ooit een groene build of pure mocks als vervanging te nemen.
2. **Reproduceerbare workflow**: Geef de agent dezelfde verificatiesignalen waar jij op vertrouwt door controles te verpakken in een lokale verificatieskill of een kleine aanstuur-CLI (`build-the-lever`), zodat elke stap zichzelf bewijst.
3. **Codebase als gedeeld geheugen**: Veranker herhaalde fouten in types, lints en modulegrenzen en verwijder misleidende legacy-code, zodat overdrachten nooit afhankelijk zijn van chatgeschiedenis. Zie [Teamstandaarden en eigen skills](../how-to/13-team-standards-and-custom-skills.md) voor de exacte stappen.
4. **Veilige onbeheerde automatisering**: Draai pas nachtelijke loops of wachtrijen met controleerbare eindvoorwaarden nadat de eerste drie fasen staan. Combineer ze met `make-operations-idempotent` (lees de huidige staat voor het toepassen van delta's, wissel bestanden atomair om en ruim verouderde locks op), zodat crashes en nieuwe pogingen convergeren naar één geldige toestand. Zie [Zelfstandige nachtruns, pauzeren en overdracht](../how-to/12-overnight-and-handover.md) voor de exacte prompts.

## Verder lezen

- Bekijk opnieuw waarom verificatie voorafgaat aan parallel opschalen: [Waarom verificatie voorafgaat aan schaalvergroting](./01-why-verification-precedes-scale.md)
- Pas nachtelijke loops, pauzeren en overdrachten toe in de praktijk: [Zelfstandige nachtruns, pauzeren en overdracht](../how-to/12-overnight-and-handover.md)
- Veranker herhaalde fouten in repo-structuur en eigen skills: [Teamstandaarden en eigen skills](../how-to/13-team-standards-and-custom-skills.md)
- Raadpleeg kostengrenzen, stopcriteria en veelgestelde vragen bij problemen: [Kostengrenzen, upgrades en veelgestelde vragen](../how-to/14-cost-boundaries-and-troubleshooting.md)
- Vergelijk pstack met `/grill-me`, Superpowers, gstack en spec-driven workflows: [pstack vergelijken met gangbare AI-engineeringworkflows](./03-comparing-ai-engineering-workflows.md)
