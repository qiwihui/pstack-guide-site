---
title: "pstack vergeleken met gangbare AI-engineeringworkflows"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel III · Parallel werken, Oplevering & Teamstandaarden"
chapter: "18"
canonical_html: "https://pstack.qiwihui.com/nl/explanation/03-comparing-ai-engineering-workflows.html"
markdown_url: "https://pstack.qiwihui.com/nl/explanation/03-comparing-ai-engineering-workflows.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# `pstack` vergeleken met gangbare AI-engineeringworkflows

Zodra een team voorbij ad-hoc chatprompting groeit, is de volgende vraag welk engineering-harness de meest betrouwbare resultaten oplevert. Naast `pstack` worden verschillende open-source workflows breed gebruikt: Matt Pococks `mattpocock/skills` (rond `/grill-me`), `obra/superpowers`, `garrytan/gstack`, `EveryInc/compound-engineering-plugin` en spec-gedreven tools zoals `github/spec-kit` en `BMAD-METHOD`.

Allemaal verwerpen ze ongecontroleerd vibe coding, maar elk optimaliseert een andere bottleneck en slaat geleerde lessen op een andere manier op. Als je begrijpt waar elk systeem in uitblinkt, kun je makkelijker bepalen wanneer je alleen `pstack` gebruikt en wanneer je sterke punten van verschillende tools combineert.

## Overzicht van zes gangbare workflows

| Framework | Startpunt en kenmerkende commando's | Sterkste fase | Hoe lessen behouden blijven | Beste inzetgebied |
| --- | --- | --- | --- | --- |
| `pstack` (Lauren Tan) | Eén `/poteto-mode`-router die 22 Playbooks, 36 Skills en 24 Principles laadt | Runtime-bewijs, brownfield debugging/profiling, multi-model review (`/interrogate`, `/arena`), TLA+/Lean 4 | `/correct`-ladder in 4 lagen: codestructuur, types en tests eerst; prozaregels als laatste | Complexe bestaande codebases, betrouwbaar releasen, teams die bugfixes, performance, refactoring en nachtelijke runs in één systeem willen |
| `mattpocock/skills` (Matt Pocock) | `/grill-me` -> `/to-spec` -> `/to-tickets` -> `/tdd` -> `/code-review` | Interview vóór het coderen langs een beslisboom met aanbevolen antwoorden tot er geen ambiguïteit overblijft | `/grill-with-docs` schrijft ADR's en begrippenlijst-items naar de repo | Onduidelijke specs en nog open API-grenzen waarbij afstemming vóór het coderen moet plaatsvinden |
| `obra/superpowers` (Jesse Vincent) | `brainstorming` -> `writing-plans` -> `subagent-driven-development` -> TDD | Harde procesgates: atomaire taken van 2 tot 5 minuten, een schone subagent per taak, strikte red-green TDD | Modulaire Markdown-skills en tweetrapsreview (spec-naleving, daarna codekwaliteit) | Repositories met uitgebreide tests waar strikte TDD-discipline voorkomt dat agents tests overslaan |
| `garrytan/gstack` (Garry Tan / YC) | `/office-hours`, `/plan-ceo-review` -> `/review` -> `/browse`, `/qa` -> `/ship` | Product- en CEO-framing plus een persistente Chromium-daemon (`/browse`) voor live end-to-end UI-QA | Rolgebaseerde `SKILL.md`-commando's en releases met bewijs in PR en CHANGELOG | Web- en SaaS-startups die browser-verificatie en snelle releases prioriteren |
| `compound-engineering` (EveryInc) | `/ce-explain` -> `/ce-plan` -> `/ce-work` -> `review` -> `/ce-compound` | Terugkoppelingslus na elke taak die lessen vastlegt zodat toekomstige planning ze automatisch ophaalt | YAML-geïndexeerde notities in `docs/solutions/` plus instructiebestanden in de repository | Langlopende product-repo's die doorzoekbare teamkennis over tijd willen laten opbouwen |
| `github/spec-kit` & `BMAD-METHOD` | `/specify` -> Plan -> Tasks (Spec Kit); agile-team met meerdere persona's (BMAD) | Spec-driven development (SDD) met ondertekende formele blauwdrukken vóór codegeneratie | Geversioneerde Markdown-spec-artefacten of agile YAML-blauwdrukken | Greenfield 0-naar-1 modules, standaardisatie over 40+ assistenten (Spec Kit) of volledige agile-rolsimulatie (BMAD) |

## Verdieping: waarin elk systeem verschilt van `pstack`

### 1. Vergeleken met Matt Pococks `/grill-me` (`mattpocock/skills`)

Beide systemen pakken dezelfde onderliggende fout aan: een agent code laten schrijven voordat de verwachtingen helder zijn.

`/grill-me` werkt via een afhankelijkheidsgestuurde beslisboom. Het houdt de grens van openstaande beslissingen bij, stelt alleen vragen waarvan de voorwaarden al vastliggen en geeft bij elk punt een aanbevolen antwoord, zodat mens en agent verborgen aannames wegwerken voordat `/to-spec` en `/to-tickets` draaien.

`pstack` biedt ook framing vooraf via `/in-your-own-words`, `/sharpen`, `/reframe` en contractontwerp, maar trekt een scherpe grens bij technische keuzes: alles wat een experiment kan beslechten moet worden getest met een minimaal prototype in plaats van in de chat te worden bediscussieerd. Alleen echte productvoorkeuren blijven voor de mens over, waarna het zwaartepunt verschuift naar runtime-verificatie en kritische review.

Ze vullen elkaar goed aan: draai eerst `/grill-me` wanneer het productgedrag nog vaag is, en geef de vastgelegde spec daarna door aan `/poteto-mode` voor implementatie, verificatie en PR-oplevering.

### 2. Vergeleken met `obra/superpowers`

Beide frameworks isoleren context met subagents, gebruiken `git worktree`-branches en plannen vóór het bewerken. Het grootste verschil zit in de rigiditeit van TDD en de granulariteit van taken.

`superpowers` maakt red-green TDD tot een onbreekbare regel (productiecode schrijven vóór een falende test betekent verwijderen en opnieuw beginnen) en knipt werk op in taken van 2 tot 5 minuten die door schone subagents per taak worden uitgevoerd onder een tweetrapsreview op spec en kwaliteit.

Het `/tdd` van `pstack` hanteert het uitgangspunt "liever geen nieuwe test dan een slechte test": schrijf eerst een falende test wanneer er een lichte lokale suite bestaat, maar sla broze unit tests met veel mocks in zware scaffolding of UI-paden over ten gunste van echte runtime-verificatiescripts (`/create-verification-skill`), naast profiling (`trace-forensics`) en formele statecharts (TLA+ / Lean 4).

### 3. Vergeleken met `garrytan/gstack`

Beide verwerpen "compileert zonder fouten" als eindstreep en eisen live runtime-bewijs vóór het releasen.

`gstack` verpakt engineeringrollen uit een startup (`/office-hours`, `/plan-ceo-review`, `/plan-eng-review`, `/review`, `/qa`, `/ship`) samen met een persistente lokale browser-daemon (`/browse`), waarmee Web- en SaaS-teams direct een workflow voor browser-QA krijgen.

`pstack` blijft runtime-agnostisch als algemeen engineering-harness: het integreert browserchecks wanneer een project die nodig heeft, maar dekt daarnaast ook low-level latency-profiling, formele concurrency-bewijzen en onbemande uitvoering over meerdere uren.

### 4. Vergeleken met `EveryInc/compound-engineering-plugin`

Beide gaan ervan uit dat conversatiegeheugen tussen sessies faalt en leggen daarom geleerde lessen terug vast in de repository.

`compound-engineering` zet `/ce-compound` in als expliciete afsluitende stap, waarbij gestructureerde notities met YAML-metadata in `docs/solutions/` worden geschreven en regelbestanden worden bijgewerkt zodat volgende `/ce-plan`-runs relevante eerdere fixes ophalen.

Het `/correct` van `pstack` volgt een hiërarchie in vier lagen die eerst kiest voor structurele codewijzigingen, type-constraints, tests en deterministische scripts, en geschreven regels voor de AI als laatste redmiddel behandelt. Het ene systeem richt zich op doorzoekbare teamdocumentatie; het andere richt zich op mechanische preventie in code.

### 5. Vergeleken met `github/spec-kit` en `BMAD-METHOD`

Beide vertegenwoordigen de spec-gedreven stroming, waarin ad-hoc chat wordt vervangen door expliciete blauwdrukfases. `github/spec-kit` koppelt een lichte `specify`-CLI en Markdown-pipeline aan meer dan 40 coding-assistenten, terwijl `BMAD-METHOD` Architect-, PM-, Dev- en QA-persona's orkestreert rond YAML-blauwdrukken.

Die structuur past goed bij greenfield 0-naar-1 modules waar formele documentatie een expliciet eindproduct is. Voor dagelijks onderhoud aan bestaande systemen, zoals het triageren van een regressie, het profileren van een traag endpoint, het behouden van extern gedrag tijdens een refactor of het beantwoorden van PR-reviewthreads, geeft een volledige specificatiecyclus per taak veel overhead. De centrale router van `pstack` laadt alleen op aanvraag het passende Playbook, wat sneller schakelen tussen taken mogelijk maakt.

## Hoe te kiezen en te combineren

Als je één primair harness kiest:

- **Dagelijks brownfield-werk, performance-tuning en kritische review**: begin met `pstack`.
- **0-naar-1 Web/SaaS-productiteratie gericht op live UI-QA**: overweeg `gstack`.
- **Strikte unit-test-first discipline in greenfield- of testintensieve repo's**: bekijk `obra/superpowers`.
- **Formeel spec-beheer over gemengde IDE- en CLI-stacks**: evalueer `github/spec-kit` of `BMAD-METHOD`.
- **Langdurig doorzoekbare engineering-kennisbank**: neem patronen over uit `compound-engineering`.

In de praktijk combineren teams vaak de sterkste fase van elk systeem zonder twee volledige pipelines te onderhouden:

1. **Framing vooraf**: draai `/grill-me` (of `/office-hours` van `gstack`) wanneer eisen en productranden nog vaag zijn.
2. **Uitvoering en verificatie**: geef de vastgelegde briefing door aan `/poteto-mode` voor prototypes, implementatie, runtime-checks en `/interrogate`-review.
3. **Blijvend leren**: zet herhaalbare codeerfouten om in structurele checks met `/correct` van `pstack`, en leg bredere domein- of operationele context vast in repo-docs volgens `compound-engineering`.

## Waar nu verder

- Bekijk single-entry routing en de vier fases van veilige automatisering: [Architectuur en de vier fases van veilige automatisering](02-architecture-and-safe-automation.md)
- Leg contracten en prototypes vast vóór het coderen: [Ontwerpcontracten, aannames doorlichten en prototypes](../how-to/03-design-contracts-and-prototypes.md)
- Vertaal terugkerende lessen naar vangrails in de codebase: [Teamstandaarden, `/correct` en eigen Skills](../how-to/13-team-standards-and-custom-skills.md)
- Controleer wanneer je zware workflows beter overslaat en hoe je kosten beheerst: [Wanneer pstack niet te gebruiken, kostenbeheersing en veelgestelde vragen](../how-to/14-cost-boundaries-and-troubleshooting.md)
