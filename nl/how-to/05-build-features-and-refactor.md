---
title: "Features bouwen en veilig refactoren met /poteto-mode"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel II · Dagelijkse ontwikkeling & Verificatie"
chapter: "08"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/05-build-features-and-refactor.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/05-build-features-and-refactor.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Features bouwen en veilig refactoren met `/poteto-mode`

Wanneer je een AI rechtstreeks vraagt om een feature toe te voegen of oude code op te schonen, schrijft die vaak al logica voordat datastructuren en modulegrenzen vaststaan. Nieuwe features hangen dan aan elkaar met boolean flags, en refactors veranderen ongemerkt het bestaande gedrag of laten compatibiliteits-shims achter.

Als de vereisten nog vaag zijn of je eerst een caller-README, vooraf bepaalde `/architect`-grenzen of een wegwerpprototype nodig hebt, rond dan eerst [Leg contracten, architectuur en prototypes vast vóór het coderen](03-design-contracts-and-prototypes.md) af. Zodra het ontwerp staat, behandelt deze handleiding de drie kern-playbooks voor implementatie in `/poteto-mode`: `feature`, `refactoring` en `visual-parity`.

## Scenario 1: Een nieuwe feature bouwen (`feature`)

Bij het bouwen van een feature verzorgt de hoofdagent het ontwerp en de verificatie, terwijl subagents de code schrijven. Het kernbegrip is **datavorm** (data shape): business-state vastleggen in heldere structuren in plaats van ad-hoc condities. Gebruik expliciete state machines in plaats van verspreide booleans, configuratietabellen of registries in plaats van lange `if/else`-ketens, en getypeerde modellen in plaats van op elke aanroepplek het veldformaat te gokken. Noem `/typescript-best-practices` in je prompt zodra je `.ts`- of `.tsx`-bestanden aanraakt om de TypeScript-regels expliciet te laden.

```text
/poteto-mode Voeg regels voor coupon-stacking toe aan het e-commerce checkout-endpoint: sta één platformcoupon en één winkelcoupon toe, sluit gemarkeerde actie-artikelen uit en houd responses zonder coupon op byteniveau identiek. Bevestig eerst de datavorm en modulegrenzen, implementeer daarna en verifieer tegen het lokale endpoint.
```

**Wat je daarna ziet**:

1. **Bevestig eerst grenzen en doorvoer-checkpoints.** De agent traceert de betrokken subsystemen (en roept bij module-overschrijdend werk automatisch `/architect` aan om de datavorm vast te leggen) en benoemt vier parallellisatie-checkpoints: blokkerende randvoorwaarden, conflictvrije bestanden of lagen, hoe gedeelde muteerbare state wordt gesplitst en de kleinst mogelijke veilige slice.
2. **Delegeer geïsoleerde implementatie aan subagents.** De hoofdagent geeft subagents exacte bestandspaden, de gekozen datavorm en acceptatiecontroles mee. Wanneer meerdere degelijke implementaties concurreren, vergelijkt hij ze via `/arena` en voegt hij de sterkste onderdelen samen.
3. **Verifieer live en schoon vóór het committen.** Na de implementatie controleert hij het gedrag op het echte endpoint of de UI, verwijdert hij dode code en beschrijvend commentaar vóór het committen (je kunt ook `/no-comments` draaien om commentaar door een onafhankelijke reviewer te laten beoordelen) en deelt hij de diff op in kleine commits die elk schoon bouwen en verifiëren.

## Scenario 2: Structureel refactoren zonder gedragsverandering (`refactoring`)

Refactoren verandert alleen de codestructuur, nooit het externe gedrag. Als het opschonen een ontbrekende feature of een echte bug blootlegt, splits dat dan af naar een aparte taak en land eerst de structurele opschoning. Gebruik `/figure-it-out` voor repo-brede herstructurering en het `refactoring`-playbook voor gericht dagelijks refactorwerk.

Twee maatstaven sturen deze workflow. Een **characterization pin** legt het huidige echte gedrag vast met characterization tests, output-snapshots of equivalentiescripts voordat de structuur wordt aangeraakt; alleen compileren en statische lint tellen niet. **Leesbelasting** (reader load) meet hoeveel vertakkingen, sprongen en verborgen condities iemand in gedachten moet houden tijdens het lezen van de code. Het verlagen van die leesbelasting is de enige maatstaf voor een geslaagde refactor.

```text
/poteto-mode De notificatieverzender mengt logica voor e-mail, sms en in-app-berichten in één functie van 400 regels en is lastig te onderhouden. Splits dit op in afzonderlijke kanalen zonder iets aan het verzendgedrag te veranderen: voeg eerst characterization tests toe, verwijder ongebruikte code voordat je de structuur herschikt, migreer alle callers en verwijder de oude interface in één slag, en bewijs dat de uitvoer voor en na overeenkomt.
```

**Wat je daarna ziet**:

1. **Leg de baseline vast en pas `subtract-before-you-add` toe.** De agent traceert alle callers en legt een characterization-baseline vast. Voordat hij nieuwe structuur introduceert, verwijdert hij dode code, inlined hij dunne wrappers met één aanroepplek en schrapt hij speculatieve guards zodat de nieuwe vorm op een eenvoudiger basis rust.
2. **Stap schoon over met `migrate-callers-then-delete-legacy-apis`.** Bij het hervormen van een interne interface migreert hij elke caller in dezelfde slag naar de nieuwe API, werkt hij tests bij op het nieuwe contract, verwijdert hij de oude interface en verouderde tests van interne details in plaats van compatibiliteits-shims te laten staan, en controleert hij strings en commentaren op verouderde namen.
3. **Convergeer met `outcome-oriented-execution` en bewijs equivalentie.** Tijdens geplande herschrijvingen met duidelijke fasegrenzen optimaliseert de agent voor een schone, verifieerbare eindtoestand in plaats van wegwerp-compatibiliteitslijm te schrijven voor tussenstappen (waarbij afgebakende, omkeerbare tijdelijke breuk binnen vastgestelde grenzen is toegestaan zolang gerichte high-signal checks op aangeraakte delen blijven draaien en bij oplevering volledige statische en runtime-verificatie plaatsvindt). Zijn eindantwoord documenteert wat er structureel is gewijzigd, wat de baseline bewaakt en hoe de leesbelasting is gedaald, en draait elke wijziging terug die de leesbelasting niet verlaagt.

## Scenario 3: Pixelnauwkeurige UI-migratie (`visual-parity`)

Bij het migreren van een oude componentenbibliotheek naar een nieuw stylingsysteem of het herbouwen van frontendpagina's zie je op het oog al snel een margeverschil van 1 pixel of een afwijkende state over het hoofd. `visual-parity` hanteert image diff als enige acceptatiedrempel en verbiedt het aanpassen van referentiescreenshots of test-harnesses puur om controles te laten slagen.

```text
/poteto-mode Migreer de verouderde modal- en paginatiecomponenten naar het nieuwe design-tokensysteem. Leg eerst visuele baseline-screenshots vast voor elke interactieve state, migreer gedeelde primitieven voordat je één component per keer afhandelt, en itereer met image diff tot het pixelverschil nul bereikt.
```

**Wat je daarna ziet**:

1. **Vergrendel eerst de baselines.** De agent legt baseline-screenshots vast voor elke interactieve state van de oude componenten als blokkerende randvoorwaarde en past tijdens de migratie nooit baselines of testscripts aan. Als een baseline zelf fout oogt, stopt hij en vraagt jou om bevestiging.
2. **Migreer eerst gedeelde primitieven en werk daarna één component per keer af.** Gedeelde primitieven worden als eerste gemigreerd, gevolgd door losse componenten (in parallelle worktrees wanneer ze onafhankelijk zijn) die met `/loop` worden geïtereerd tot de image diff nul is.

## Veelvoorkomende afwijkingen en snelle bijsturing

| Wat je ziet | Wat er misging | Antwoord met dit bericht |
| --- | --- | --- |
| De agent begint met brede feature-edits over meerdere bestanden zonder interfaces te definiëren | Hij sloeg het grensontwerp over en begon meteen te coderen | `Stop met implementatiecode schrijven. Draai eerst /architect om de datavorm en modulegrenzen vast te leggen.` |
| De agent begint code op te splitsen voordat er gedragstests zijn toegevoegd | Hij mist een characterization pin en vertrouwde alleen op build of lint | `Herstel eerst de structuur. Volg het refactoring-playbook om characterization tests toe te voegen voordat je gaat splitsen.` |
| Gerefactorde code behoudt doorstuur-wrappers en compatibiliteitsflags | Hij schond `migrate-callers-then-delete-legacy-apis` | `Verwijder de compatibiliteits-shims en oude paden. Migreer elke caller in één slag naar de nieuwe interface en verwijder verouderde tests.` |
| De agent past referentiescreenshots aan of verruimt diff-drempels om te slagen | Hij ondermijnde de enige acceptatiedrempel van `visual-parity` | `Herstel de oorspronkelijke baseline-screenshots en test-harness en los daarna de echte stylingafwijking op tot de image diff nul bereikt.` |

## Hoe nu verder

- Als de wijziging modules overschrijdt of er open ontwerpvragen overblijven, ga je terug naar [Leg contracten, architectuur en prototypes vast vóór het coderen](03-design-contracts-and-prototypes.md).
- Om nieuwe features en refactors automatisch tegen je live applicatie te verifiëren, ga je verder met [Herhaalbare runtime-verificatieskills voor je project bouwen](07-build-runtime-verification.md).
- Om onafhankelijke modules over parallelle workers te verdelen en adversariële reviews te draaien vóór het opleveren, lees je [Parallel werk, solution races en adversariële review](09-parallel-work-and-code-review.md).
