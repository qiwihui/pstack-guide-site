---
title: "Een end-to-end feature doorlopen van context tot gemergede PR"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel I · Installatie & Kernprincipes"
chapter: "02"
canonical_html: "https://pstack.qiwihui.com/nl/tutorials/02-end-to-end-feature-walkthrough.html"
markdown_url: "https://pstack.qiwihui.com/nl/tutorials/02-end-to-end-feature-walkthrough.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Een end-to-end feature doorlopen van context tot gemergede PR

Na het afronden van je eerste taak rond een enkel endpoint is de volgende stap om `pstack` toe te passen op een echte module-overstijgende feature. De meest gemaakte fout bij groter werk is de AI vragen om meteen code te schrijven. Zonder afgestemde context of geteste interacties hopen alle wijzigingen zich op in één enorme PR die lastig te reviewen is en snel stukgaat.

Deze tutorial loopt een concreet voorbeeld stap voor stap door van begin tot gemergede PR: het toevoegen van een automatische escalatie- en hertoewijzingsregel voor verlopen, niet-bevestigde supporttickets. Je doorloopt vijf stappen om te zien hoe de fasen van `pstack` van begin tot eind op elkaar aansluiten, met links naar specifieke how-to-gidsen als je dieper op bepaalde opties wilt ingaan.

## Stap 1: Context, broncode en eerdere beslissingen afstemmen

Voordat je aan een module-overstijgende feature begint, stem je vier feiten af met de agent: wat je eerder hebt besproken, hoe de code nu draait, waarom het destijds zo is gebouwd en of de agent je doel echt begrijpt.

Vier read-only commando's nemen hier elk een eigen taak voor hun rekening: `/recall` doorzoekt recente chats en bewaarde context; `/how` stuurt een read-only subagent aan om de huidige runtime-flow en kerntypen te traceren; `/why` onderzoekt de commit-historie en PR-threads en scheidt feiten van aannames; `/in-your-own-words` laat de agent het doel in heldere taal herformuleren.

```text
/recall onze discussie van vorige week over de refactor van ticketrouting, en combineer die met deze nieuwe vereiste: we willen automatische escalatie en hertoewijzing toevoegen voor verlopen, niet-bevestigde tickets. Gebruik eerst /how om de huidige state machine voor tickets en de dispatch-pipeline uit te leggen. Gebruik daarna /why om te controleren waarom er nu alleen handmatige hertoewijzing bestaat en of automatische triggers bewust zijn geblokkeerd. Gebruik tot slot /in-your-own-words om het doel zoals jij het begrijpt opnieuw te formuleren. Schrijf nog geen code.
```

**Wat je hierna ziet**:

1. De agent vat recente discussies samen en traceert vervolgens het startpunt van de dispatch om de huidige runtime-flow, kerntypen en modulegrenzen te laten zien.
2. Voor historische ontwerpkeuzes citeert hij echte commits of PR-threads. Als er geen reden is vastgelegd, meldt hij "niet vastgelegd in de historie" in plaats van een verhaal te verzinnen.
3. Tot slot herformuleert hij het doel en de scope in enkele zinnen. Controleer of de samenvatting overeenkomt met je bedoeling voordat je verdergaat naar het ontwerp.

Zie voor een uitgebreidere workflow rond het traceren van onbekende code en de blast radius [Onbekende code begrijpen en blast radius traceren](../how-to/02-understand-unfamiliar-code.md).

## Stap 2: Verkennen met een wegwerpprototype en interfaces vastleggen

Schrijf geen productiecode zolang het ontwerp nog openligt. Gebruik het `prototype`-playbook om een **wegwerpprototype** in een tijdelijke map te bouwen (sla productieframeworks, abstracties en unit-tests over; plaats concurrerende opties achter één schakelaar, verzamel screenshots of logs om te kiezen en gooi het daarna weg). Zodra je een richting hebt gekozen, schakel je `/architect` in om module-overstijgende datastructuren en interfaces vast te leggen.

```text
/poteto-mode Voor de configuratie van de escalatieregel bij verlopen tickets hebben we nog niet gekozen tussen een vaste drempeltabel en een beleid met meerdere escalatieniveaus. Bouw een omschakelbaar wegwerpprototype in een tijdelijke map, simuleer de triggerresultaten voor verschillende ticketprioriteiten en deel screenshots ter vergelijking. Pas geen broncode van het project aan. Zodra we een richting hebben gekozen, gebruik je /architect om het formele datamodel en de scheduler-interface te ontwerpen.
```

**Wat je hierna ziet**:

1. De agent bouwt twee omschakelbare varianten in een geïsoleerde tijdelijke map, draait realistische voorbeelddata en deelt screenshots of triggerlogs, waarbij hij het prototype markeert als uitsluitend bedoeld voor de keuze en niet geschikt om te mergen.
2. Nadat je een optie hebt gekozen, traceert `/architect` de geraakte subsystemen en stelt hij schone datamodellen en scheduler-interfaces voor.

Zie voor contract-first README-ontwerp, afwegingen bij prototypes en details over `/architect` [Eerst contracten en prototypes ontwerpen](../how-to/03-design-contracts-and-prototypes.md).

## Stap 3: Opsplitsen in verifieerbare PR-fasen met `multi-phase-plan`

Wanneer het ontwerp vaststaat en de wijziging meer dan twee of drie bestanden beslaat, gebruik je het `multi-phase-plan`-playbook om het werk op te splitsen voordat je gaat coderen. Dit playbook vereist dat open technische vragen eerst met prototypes zijn opgelost en levert alleen het planbestand op, waarna het stopt voor jouw goedkeuring.

```text
/poteto-mode Werk het bevestigde ontwerp voor escalatie van verlopen tickets uit in een meerfasig PR-plan. Splits het op in kleine, onafhankelijke, mergebare eenheden, specificeer per PR de afhankelijkheden en de drie verificatiegates, en stop voor mijn bevestiging nadat je het pad naar het plan hebt geleverd.
```

**Wat je hierna ziet**:

1. Het plan opent met een overzicht van de wijziging, PR-nummers in mergevolgorde en een afhankelijkheidsgraaf die laat zien welke PR's parallel kunnen aftakken, welke afhangen van eerdere PR's en welke bestanden elke PR mag aanpassen.
2. Elke PR krijgt een eigen sectie met een enkel doel, zichtbare resultaten en drie verificatiegates: unit-tests (`unit`), live verificatie op de echte UI of CLI (`live`) en prestatiecontroles met een `main`-baseline en faaldrempels (`perf`). Keur het plan goed voordat de implementatie begint.

## Stap 4: Gefaseerd implementeren, opschonen en adversariële review uitvoeren

Na goedkeuring voer je elke PR één voor één uit met het `feature`-playbook. De hoofdagent bewaakt interfaces en acceptatiecriteria, delegeert het schrijfwerk aan subagents, verzamelt live runtime-bewijs en organiseert kleine commits. Draai twee rondes voordat je commit:

- **Ruis verwijderen**: Gebruik `/deslop` (uit de bijbehorende plugin `cursor-team-kit`; vraag indien niet geïnstalleerd direct om ongegronde checks en ongerelateerde wijzigingen te verwijderen) en `/unslop` om code en tekst aan te scherpen, en vervolgens `/no-comments` zodat een onafhankelijke reviewer opvulcommentaar verwijdert en echte randvoorwaarden omzet in types of tests.
- **Adversariële review**: Draai `/interrogate` zodat verschillende modellen commando's uitvoeren tegen de echte code om bugs te vinden, waarbij alleen defecten overblijven die door reproductie zijn aangetoond.

```text
/poteto-mode Voer PR-1 uit het plan uit (datamodel voor escalatieregels en kern van de scheduler). Verifieer na afloop met echte scheduler-commando's, draai /no-comments om de diff op te schonen en draai /interrogate met focus op dubbele triggers en randgevallen rond concurrency. Lever de wijzigingen en het verificatiebewijs op.
```

**Wat je hierna ziet**:

1. De agent blijft binnen de bestandsscope en verificatiegates van PR-1, voegt voor- en na-output van echte scheduler-commando's toe en bereidt kleine commits voor.
2. `/no-comments` verwijdert commentaar dat slechts de code navertelt en adviseert om "niet wijzigen"-waarschuwingen om te zetten in tests of types.
3. `/interrogate` rapporteert echte risico's ondersteund door live reproductie (plus verworpen valse meldingen), klaar voor geprioriteerde fixes.

Zie voor volledige workflows rond multi-model review en parallel werken [Parallel werken en adversariële code review](../how-to/09-parallel-work-and-code-review.md).

## Stap 5: De PR openen, CI bewaken en verifiëren voor het mergen

Zodra de lokale live checks slagen, ga je door naar oplevering. `opening-a-pr` organiseert commits in een geïsoleerde `worktree` (een aparte Git-werkmap), schoont de diff op en opent een PR die direct klaar is voor review. `babysit` werkt conflicten, reviewthreads en CI op volgorde af tot de PR klaar is om te mergen (zonder zelf te rebasen, te force-pushen of op merge te klikken). Voor een PR-stack (waarbij elke PR aftakt van de vorige) stuurt `shipping` een onafhankelijke verificatie-agent aan om elke PR op het echte oppervlak te testen en laat het onderste slagende segment van onderaf mergen.

```text
/poteto-mode Volg opening-a-pr in een geïsoleerde worktree om een PR klaar voor review te openen voor de huidige fase, en gebruik daarna babysit in drive-modus om reviewthreads en CI af te handelen tot de PR klaar is om te mergen. Zodra de PR-stack gereed is, draai je shipping voor onafhankelijke verificatie en om van onderaf te mergen.
```

**Wat je hierna ziet**:

1. De geopende PR is geen draft, blijft onder de 40 regels en bevat alleen relevante context, wijzigingen, blast radius en verificatiebewijs.
2. `babysit` filtert ruis en valse positieven weg, lost echte problemen op en reageert met commit-hashes. Bij conflicten of een verouderde base-branch stopt hij en noemt de branch die een rebase nodig heeft.
3. `shipping` gaat voor het mergen niet alleen op groene CI af; een onafhankelijke agent doorloopt eerst de echte gebruikersflow voordat er van onderaf wordt gemerged, en stopt bij de eerste PR die de verificatie niet haalt.

Zie voor alle regels rond het openen van PR's, het afhandelen van threads en gestapelde merges [PR's opleveren, babysitten en gestapelde merges](../how-to/11-pr-shipping-and-babysit.md).

## Zo herstel je wanneer de workflow afdwaalt

| Wat je ziet | Welke gate is overgeslagen | Antwoord hiermee |
| --- | --- | --- |
| De agent stelt een ontwerp voor voordat hij de huidige code of doelen heeft gecontroleerd | Afstemming van context en doel | `Stop voorlopig met ontwerpen. Controleer eerst de huidige status met /recall, /how en /why, en herformuleer het doel daarna met /in-your-own-words.` |
| De agent test ideeën in productiemappen met volledige architectuur | Wegwerpprototype mengen met productiecode | `De aanpak staat nog niet vast. Verplaats dit als omschakelbaar prototype naar een tijdelijke map en pas geen productiecode aan.` |
| De agent begint direct na het schrijven van het plan met het aanpassen van bedrijfslogica | De pauzegate van `multi-phase-plan` omzeild | `multi-phase-plan levert alleen het planbestand op. Draai de codewijzigingen terug en wacht op mijn bevestiging voordat je begint.` |
| Er blijft overbodig commentaar staan voor de commit, of een PR wordt direct gemerged | Opschoning of onafhankelijke verificatie overgeslagen | `Draai eerst /no-comments en /interrogate op de diff en voer voor het mergen onafhankelijke verificatie uit via shipping.` |

## Waar je hierna naartoe kunt

- Leer hoe je scherpere prompts schrijft en in één zin bijstuurt in [`/poteto-mode` starten, prompts aanscherpen en tussentijds bijsturen](../how-to/01-frame-prompts-and-steer.md).
- Begrijp de technische onderbouwing achter verificatie door een enkele agent voor opschaling in [Waarom verificatie voorafgaat aan schaling](../explanation/01-why-verification-precedes-scale.md).
- Duik in patronen voor dagelijks featurewerk en incrementeel refactoren in [Features bouwen, refactoren en scope beheersen](../how-to/05-build-features-and-refactor.md).
