---
title: "Vang concurrency- en state-machine-bugs af met formele verificatie en statecharts"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel II · Dagelijkse ontwikkeling & Verificatie"
chapter: "11"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/08-formal-verification-and-statecharts.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/08-formal-verification-and-statecharts.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Vang concurrency- en state-machine-bugs af met formele verificatie en statecharts

Unittests en live verificatie dekken de paden die je actief aanstuurt. Concurrency-bugs, zoals twee requests die tegelijk de voorraad van hetzelfde artikel onder nul trekken of een job-lease die halverwege een schrijfoperatie verloopt, zijn in routinetests zelden betrouwbaar te reproduceren.

Pas voordat je locks toevoegt of een lock-protocol modelleert eerst `separate-before-serializing-shared-state` toe: vraag je af of gelijktijdige actoren echt hetzelfde bestand, dezelfde key of hetzelfde state-object hoeven te muteren. Wanneer actoren onafhankelijke feiten publiceren, geef dan elke actor een eigen bestand, key of directory en voeg ze bij het lezen samen om gedeelde mutaties eerst te elimineren. Alleen wanneer één gedeeld schrijfdoel een echte invariant is (zoals een niet-negatieve voorraad of het nooit twee keer gelijktijdig uitvoeren van dezelfde job), moet je structureel serialiseren met een lock, een single writer of compare-and-swap, en dat vervolgens onderbouwen met formele verificatie over elke mogelijke interleaving binnen de gestelde grenzen.

In `pstack` vormen drie commando's samen één lus: `/create-formal-verification-skill` maakt het verificatie-asset aan, `/maintain-formal-verification-skill` houdt modellen gesynchroniseerd terwijl de code evolueert, en `/statechart` zet TLA+-modellen om in voor de business leesbare statecharts en visualiseert Lean 4-bewijzen direct vanuit de brontaal.

## Scenario 1: Formele verificatie opzetten voor kritieke invarianten (`/create-formal-verification-skill`)

Voor kritieke logica die unittests zelden raken, zoals locks, lease-verlengingen, retry-idempotentie of stateful workflows, geef je het betreffende onderdeel mee aan `/create-formal-verification-skill` om een herhaalbare project-specifieke verificatieskill te genereren.

```text
/create-formal-verification-skill De voorraadreservering en timeout-vrijgave in deze repository kunnen tot oververkoop leiden wanneer gelijktijdige bestellingen en annuleringen tegelijk binnenkomen. Bouw formele verificatie voor deze code en controleer of de invariant "gereserveerde voorraad plus resterende voorraad is altijd gelijk aan totale voorraad" standhoudt.
```

**Wat je vervolgens ziet**:

1. **Kies het juiste hulpmiddel voor de eigenschap.** De agent richt zich op de sterkste businessgarantie in de code in plaats van op een makkelijke randfunctie. Voor gelijktijdige event-volgorde kiest hij standaard voor **TLA+**-modelchecking. Voor eigenschappen over invoer of datastructuren in de code zelf geeft hij de voorkeur aan een verifier op codeniveau voor die taal, of valt hij terug op generatieve invoertests tegen echte code en legt uit waarom.
2. **Lever een repo-lokale skill op die aan de broncode gekoppeld is.** Hij genereert een dedicated skill (bijvoorbeeld `/verify-stock`) waarin elke atomaire modelstap verwijst naar echte functies en bestandspaden, inclusief verificatiegrenzen, aannames en de `sync commit` waarop het model voor het laatst overeenkwam met de code.
3. **Maak de code expres stuk om te bewijzen dat de check bugs afvangt.** Vóór de oplevering draait de agent de nieuwe skill eenmaal, breekt tijdelijk een regel lokale code (zoals het verwijderen van een lock of het omdraaien van de aftrekvolgorde), bevestigt dat de check dit opmerkt en draait de tijdelijke wijziging weer terug. Als de huidige code de invariant nu al schendt, toont hij het tegenvoorbeeld stap voor stap in codetermen zonder regels af te zwakken of productiecode aan te passen.

## Scenario 2: Modellen gesynchroniseerd houden na refactors (`/maintain-formal-verification-skill`)

Het grootste risico bij formele verificatie is niet een falende run, maar een verouderd model dat stilzwijgend slaagt nadat de businesscode verder is ontwikkeld. Draai na grote merges of refactors in centrale stateful code `/maintain-formal-verification-skill` om de verificatie weer in lijn te brengen met de huidige code.

```text
/maintain-formal-verification-skill We hebben zojuist de refactor-PR voor het sluiten van verlopen bestellingen gemerged. Controleer of de formele verificatie voor voorraad en bestellingen nog overeenkomt met de huidige code en maak onderscheid tussen een verouderd model en een nieuwe bug.
```

**Wat je vervolgens ziet**:

1. **Respecteer grenzen, draai eerst en bekijk daarna de diff.** De agent past alleen modellen, hulpscripts en de verificatieskill zelf aan, nooit productiecode. Hij draait de bestaande checks zoals ze zijn en inspecteert vervolgens elke broncodewijziging vanaf `sync commit`, inclusief hernoemde of opgesplitste functies en nieuwe schrijfpaden naar dezelfde state.
2. **Werk modellen bij en verifieer opnieuw met fault injection.** Nadat het model is bijgewerkt zodat het weer aansluit op de nieuwe code en de check slaagt, injecteert de agent opnieuw een tijdelijke fout om te bevestigen dat de bijgewerkte check regressies nog steeds afvangt.
3. **Lever een van vier expliciete oordelen.** Elke check geeft `in sync` terug (komt nog overeen), `updated` (bijgewerkt naar de nieuwe code en geverifieerd), `bug` (model komt overeen met de huidige code, maar de code breekt de invariant, inclusief stappen van het tegenvoorbeeld en de introducerende commit), of `blocked` (exacte blokkade). Updates aan de verificatie landen in een eigen afzonderlijke wijziging.

## Scenario 3: TLA+-modellen omzetten in voor de business leesbare statecharts (`/statechart`)

Tegenvoorbeelden in platte tekst overtuigen engineers, maar productmanagers en designers moeten het gedrag in hun eigen termen kunnen zien. `/statechart` draait `TLC` in een tijdelijke map buiten de repo (en installeert `TLC` en Java automatisch via `mise` bij de eerste run), vertaalt interne velden via een `--view`-module naar gewone businesstaal en genereert een kleurgecodeerde Mermaid-statechart.

```text
/statechart Genereer een statechart voor het TLA+-model voor terugbetalingsgoedkeuring en uitbetaling. Vervang variabelnamen door duidelijke businesstermen, toon beoordeling en uitbetaling als twee parallelle regio's, markeer het kortste pad dat de regel "een terugbetaalde bestelling kan niet opnieuw worden uitbetaald" schendt en speel dat pad opnieuw af tegen de echte code.
```

**Wat je vervolgens ziet**:

1. **Kies de juiste diagramvorm en houd het leesbaar.** De view-module kiest automatisch een plat diagram, een genest parent-child-diagram of een diagram met parallelle regio's op basis van `state()`, en voegt gelijkwaardige tussenliggende states en uitkomsten samen om rond de 20 pijlen of minder te blijven. Boven de 500 states tekent het bij een regelschending alleen het kortste foutpad zodat het diagram leesbaar blijft.
2. **Markeer falende nodes duidelijk.** Nodes gemarkeerd met `breaks` schenden een regel in elke onderliggende modelstate, `mayBreak` betekent dat slechts enkele onderliggende states falen, en `bugPath` volgt het kortste pad naar de fout. Voorkom het samenvoegen van gezonde en falende states onder één label, zodat `breaks` niet verwatert naar `mayBreak`.
3. **Speel tegenvoorbeelden opnieuw af tegen echte code.** Voor elk gemarkeerd bugpad speelt de agent elke stap opnieuw af in tests of een lokale omgeving. Als echte code dat pad niet kan bereiken, beschouwt hij eerst het model als fout en noteert hij elk extern detail dat het model heeft weggelaten.

## Scenario 4: Lean 4-bewijzen direct visualiseren (`v0.15.50`)

Vanaf `v0.15.50` bevat `/statechart` ingebouwde Lean 4-bewijscompilatie voor `.lean`-bestanden die zijn vastgezet op Lean `v4.34.1` of losstaande `.lean`-bestanden, zodat je bewijzen nooit met de hand hoeft te herschrijven naar TLA+.

```text
/statechart Analyseer de stelling refund_preserves_balance in refund_proof.lean. Zet de lemma-afhankelijkheidsgraaf en het bewijsschema om in diagrammen in duidelijke taal, en controleer op sorry, ongecontroleerde native code of eigen axioma's.
```

**Wat je vervolgens ziet**:

1. **Geïsoleerde build en lemma-graaf in gewone taal eerst.** Voor Lake-packages kopieert de agent de package naar een tijdelijke map buiten je checkout voordat hij draait, zodat `.lake/` nooit de repo vervuilt. Eén run genereert `lemmas.mmd` (de lemma-afhankelijkheidsgraaf die als eerste wordt getoond, met dikke lijnen langs onbewezen paden), een optioneel gedetailleerd bewijsschema `proof.mmd` (dat ruwe tactics verbergt tenzij `--tactics` wordt meegegeven) en een volledig auditrapport in `report.md`.
2. **Door de compiler afgedwongen soundness-regels.** Een `--view`-module mag namen vertalen of schone ondersteunende lemma's verbergen, maar de compiler verbiedt het verbergen van de doelstelling, elke node met `sorry` of een falende stap, ongecontroleerde native code (zoals `native_decide`) of elk eigen axioma, en laat een view nooit een onbewezen tak groen kleuren.

Zie [Gespecialiseerde referentie, cross-host setup en begrippenlijst](../reference/04-specialized-reference-and-glossary.md) voor volledige `--view`-exportsignaturen, regels voor het verbergen van pijlen voorbij 20 transities, Pele SVG-renderlimieten, dark-mode-styling en de complete Lean 4-exitcodereferentie.

## Veelgemaakte fouten en snelle correcties

| Wat je ziet | Wat er misging | Antwoord met dit bericht |
| --- | --- | --- |
| De agent verklaart dat de code vrij is van concurrency-bugs nadat het model slaagt | Formele verificatie geldt alleen binnen de vastgestelde grenzen en aannames, niet voor het hele systeem | `Som de grenzen, aannames en niet-afgedekte codepaden voor deze verificatie op.` |
| Nadat een tegenvoorbeeld verschijnt, stelt de agent voor de invariant te versoepelen of gevallen weg te filteren | Het afzwakken van de regel verbergt een echte fout in plaats van die bloot te leggen | `Zwak geen invarianten af en bewerk geen businesscode. Som de volledige stappen van het tegenvoorbeeld op in codetermen.` |
| Nadat stateful logica is gerefactord, slaagt de oude verificatie nog steeds direct | Het model is afgedreven van de huidige code en mist nieuwe schrijfpaden | `Draai /maintain-formal-verification-skill om elke wijziging sinds de laatste sync commit te auditen en fault injection opnieuw uit te voeren.` |
| Meerdere actoren schrijven naar één state-bestand en de agent springt direct naar een complex lock | `separate-before-serializing-shared-state` werd overgeslagen voordat gekeken is of delen kan worden geëlimineerd | `Controleer eerst of elke actor zijn eigen bestand of key kan schrijven en bij het lezen kan samenvoegen; ontwerp en verifieer pas een lock als één gedeelde writer een echte invariant is.` |

## Hoe nu verder

- Om eerst live-app-aansturing en bewijschecks voor alledaagse wijzigingen op te zetten, ga je terug naar [Bouw herhaalbare runtime-verificatieskills voor je project](07-build-runtime-verification.md).
- Om complex implementatiewerk te parallelliseren en adversariële multi-model-reviews te draaien, ga je verder met [Parallel ontwikkelen en code review vanuit meerdere invalshoeken](09-parallel-work-and-code-review.md).
- Raadpleeg [Gespecialiseerde referentie, cross-host setup en begrippenlijst](../reference/04-specialized-reference-and-glossary.md) voor exacte `/statechart`-view-signaturen, Pele-renderparameters en Lean 4-exitcodes.
