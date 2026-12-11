---
title: "Een onbekende codebase, eigenaarschap en ontwerpgeschiedenis begrijpen"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel II · Dagelijkse ontwikkeling & Verificatie"
chapter: "05"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/02-understand-unfamiliar-code.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/02-understand-unfamiliar-code.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Een onbekende codebase, eigenaarschap en ontwerpgeschiedenis begrijpen

Code aanpassen die je niet begrijpt is de snelste manier om subtiele regressies te introduceren, en dat geldt voor zowel mensen als agents. AI-wijzigingen gaan meestal om een van twee redenen mis: de agent begreep je doel verkeerd, of handelde zonder voldoende context. [Prompts opstellen en werk bijsturen](01-frame-prompts-and-steer.md) behandelt het eerste probleem. Deze gids pakt het tweede aan met vijf read-only verkenningsskills in `pstack`.

## Kies de juiste skill voor je vraag

Kies voordat je onbekende code aanpast het read-only startpunt dat bij je vraag past:

| Commando | Wanneer te gebruiken | Bewijs dat het leest | Wat het oplevert |
| --- | --- | --- | --- |
| `/how` | Hoe een subsysteem werkt, welke laag of package nieuwe logica bezit | Actuele broncode en aanroepketens | Architectuur op senior-niveau, runtime-flow en plaatsingsadvies |
| `/why` | Ontwerpoverwegingen, incident-postmortems, legacy-drempelwaarden | Git-commits, PR-discussies en wijzigingsgeschiedenis | Onderbouwd beslissingsverloop met onderscheid tussen feiten, afleidingen en hiaten |
| `/teach` | Een subsysteem, PR of keuze van een agent echt begrijpen | Voert `/how` en `/why` parallel uit en combineert beide | Uitleg in gewone taal met stapsgewijze diagrammen |
| `/recall` | Recent werk, eerdere beslissingen en actieve bugs oppakken | Recente lokale chats, gedeelde tickets en actuele repo-status | Beknopte statussamenvatting, getagde threads en één concrete vervolgstap |
| `/reframe` | Vreemde legacy-patronen ontcijferen voordat je AI laat wijzigen | Jouw omschrijving en gerelateerde repository-bestanden | 8 tot 12 vaktermen, patronen uit verwante domeinen en een herschrijving |

## Runtime-gedrag en eigenaarschap traceren (`/how`)

Wanneer je een onbekende module overneemt of nieuwe logica toevoegt aan een bestaande repo, zijn de meest gemaakte fouten het plaatsen van code in de verkeerde laag, het dupliceren van een bestaande helper of het missen van een verborgen invariant in de aanroepketen. Stel `/how` precies de vraag die je hebt, of die nu over de runtime-flow gaat of over plaatsing en eigenaarschap.

```text
/how Hoe ontdubbelen we uitgaande notificaties? Zit er een N+1-query in het laden van abonnees? Als ik filtering voor stille uren per gebruiker toevoeg, welke package en laag moeten die dan bezitten?
```

**Wat je hierna ziet**:

1. De agent start één read-only subagent om de codebase te verkennen zonder bestanden te wijzigen.
2. Het antwoord legt de aanroepketen tijdens runtime, de belangrijkste datastructuren en niet-vanzelfsprekend gedrag uit op het niveau van een senior engineer die je inwerkt, en geeft duidelijk aan welke package en laag de nieuwe logica moeten bezitten en waarom.

## Ontwerpoverwegingen, postmortems en legacy-drempelwaarden traceren (`/why`)

Broncode laat alleen zien wat het systeem vandaag doet. Het vertelt je niet waarom een retry-limiet op 5 is gezet, of dat een vreemde fallback-branch uit een oude productiestoring voortkomt. Laat een agent niet gissen op basis van de huidige code, maar gebruik `/why` om het historische archief te lezen.

```text
/why Waarom is de retry-limiet voor betalingswebhooks op 5 gezet? Kwam dat voort uit een incident-postmortem of was het een ruwe schatting, en geldt die beperking vandaag nog steeds?
```

**Wat je hierna ziet**:

1. De agent leest de commits die de code hebben geïntroduceerd, PR-discussies, latere revisies en gekoppelde verslagen in plaats van alleen op basis van de code te gissen.
2. Het antwoord citeert wat auteurs daadwerkelijk hebben geschreven, markeert zijn eigen afleidingen expliciet als afleidingen en geeft aan wat het archief niet beantwoordt. Vaststellen dat niemand ooit een reden heeft opgeschreven is op zichzelf al een relevante bevinding.

`/why` en `/how` zijn goed te combineren. Als je vermoedt dat rommelige code historische beperkingen verbergt, vraag de agent dan om eerst `/why` en daarna `/how` uit te voeren, zodat je zowel de voorgeschiedenis als de huidige runtime-flow ziet.

## Echt begrip opbouwen met heldere walkthroughs (`/teach`)

Soms is een korte samenvatting niet genoeg. Je hebt een solide mentaal model nodig voordat je een risicovolle wijziging doorvoert, of je wilt verifiëren dat een PR de grondoorzaak oplost in plaats van een symptoom. Voer `/teach` uit en formuleer je vraag als "overtuig me", zodat de uitleg een toetsbare redenering wordt.

```text
/teach Loop met me door hoe deze PR job-retries verandert. Overtuig me ervan dat dit de grondoorzaak oplost in plaats van een symptoom te maskeren.
```

**Wat je hierna ziet**:

1. De agent oriënteert zich in de geraakte code, voert `/how` en `/why` parallel uit (of slechts één van beide bij een kleine wijziging) en verwerkt de bevindingen in gewone taal, met behoud van de betrouwbaarheidskanttekeningen van `/why`.
2. Zodra drie of meer bewegende onderdelen op elkaar inwerken, bouwt de agent een korte reeks stapsgewijze diagrammen die steeds één onderdeel toevoegen in plaats van één enorm schema aan het eind neer te zetten.

`/teach` werkt ook goed voor de eigen beslissingen van de agent, bijvoorbeeld door te vragen waarom hij een bepaalde structuur boven een queue verkoos en welke afwegingen daarbij zijn gemaakt. Door de agent zijn eigen keuze te laten uitleggen, dwing je hem terug de code in om elke bewering met bewijs te staven.

## Eerdere context herstellen voordat je gaat wijzigen (`/recall`)

Wanneer jij of je team vorige week aan een onderdeel werkte en er vandaag een nieuwe bug of vervolgtaak binnenkomt, is de agent in een nieuwe chat blind voor eerdere beslissingen, mislukte pogingen en teruggedraaide fixes. Voer `/recall` uit voordat je code aanpast.

```text
/recall Praat me bij over het exportwerk van vorige week, wat er stukging of is teruggedraaid, en eventuele fouten die nog in productie optreden, en lees daarna dit nieuwe ticket.
```

**Wat je hierna ziet**:

1. De agent zet de scope vast (standaard de laatste 7 dagen in de actieve workspace), zoekt breed door je recente lokale chattranscripten terwijl hij parallel het gedeelde archief doorloopt (issues, eerdere fixes, fouttrackers), en verifieert branches en PR's live met `git` en `gh`.
2. Je krijgt een vierdelig overzicht terug: een samenvatting van maximaal 5 punten, één regel per thread met een vaste statustag (zoals `[merged #N]`, `[open PR #N]`, `[in flight <branch>]` of `[reverted #N]`), terugkerende problemen en teruggedraaide pogingen, en één concrete vervolgstap.

Als je één specifieke onvoltooide chat of branch wilt hervatten in plaats van thread-overstijgende context op te halen, gebruik dan het Playbook `session-pickup` binnen `/poteto-mode` in plaats van `/recall`.

## Vreemde legacy-patronen benoemen voordat je ze wijzigt (`/reframe`)

Bij het lezen van oude code kom je vaak een onbekend patroon tegen dat je alleen via de werking kunt beschrijven, zoals het wegschrijven van een rij naar een statustabel binnen een zakelijke transactie en het pollen daarvan vanuit een achtergrond-worker. Een AI vragen dat patroon aan te passen in informele bewoordingen leidt al snel tot broze maatwerkoplossingen. Voer eerst `/reframe` uit om de gangbare vakterminologie op te halen.

```text
/reframe Telkens wanneer de order-service een ordertabel bijwerkt, voegt hij in dezelfde transactie een rij toe aan pending_events, en een cron-worker pollt die tabel om downstream-updates te versturen. Hoe heet dit patroon, en welke valkuilen zijn belangrijk bij het aanpassen ervan?
```

**Wat je hierna ziet**:

1. Als je beschrijving bij meer dan één probleem past, somt het eerst de kandidaten en onderscheidende signalen op, en leert je vervolgens 8 tot 12 doeltreffende vaktermen gekoppeld aan je code (in dit geval wijzend naar het transactional outbox-patroon, at-least-once delivery en idempotente consumers) met geverifieerde referenties.
2. Het leent oplossingen uit 2 tot 3 verwante vakgebieden en geeft daarbij aan waar elke analogie spaak loopt, benoemt blinde vlekken die je niet had genoemd, en herschrijft je omschrijving met de vaktermen zodat je volgende `/architect`- of `/poteto-mode`-prompt het echte mechanisme raakt.

## Hoe nu verder

- Zodra je de code begrijpt en klaar bent om een scherpe taakprompt te schrijven, ga je verder met [Prompts opstellen en werk bijsturen](01-frame-prompts-and-steer.md).
- Wanneer je klaar bent om nieuwe interfaces of grenzen boven op die module te ontwerpen, lees je [Contracten, architectuur en prototypes vastleggen vóór het coderen](03-design-contracts-and-prototypes.md).
- Als je onderzoek naar een actieve bug wijst, ga dan naar [Bugs onderzoeken en oplossen met `/poteto-mode`](04-investigate-and-fix-bugs.md).
- Als je de PR of een lange discussie-thread van een teamgenoot beoordeelt, bekijk dan [PR's van anderen beoordelen, threads triageren en snelheidsclaims toetsen](10-review-others-prs-and-threads.md).
