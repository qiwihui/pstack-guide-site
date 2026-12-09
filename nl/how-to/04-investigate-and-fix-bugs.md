---
title: "Bugs onderzoeken en oplossen met /poteto-mode"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel II · Dagelijkse ontwikkeling & Verificatie"
chapter: "07"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/04-investigate-and-fix-bugs.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/04-investigate-and-fix-bugs.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Bugs onderzoeken en oplossen met `/poteto-mode`

Als je een AI vraagt om een bug direct op te lossen, leest die vaak een paar regels code, gokt een oorzaak en voegt snel wat null-checks toe als pleister. Zulke patches stoppen de foutmelding aan de oppervlakte, maar verbergen het echte probleem.

`/poteto-mode` is het belangrijkste startpunt voor taken in `pstack`. Het kiest op basis van je prompt een passend Playbook en verplicht de agent om de bug eerst te bewijzen met echte runtime-uitvoer, voordat hij de oorzaak vaststelt en de fix verifieert. Deze gids behandelt vier stappen bij het debuggen: read-only onderzoek, diagnose van live processen, het reproduceren en oplossen van bugs, en het gebruik van `/tdd` naast de grenzen voor flaky tests.

## Scenario 1: Read-only codeonderzoek (`investigation`)

Gebruik read-only onderzoek wanneer je eerst wilt zien waarom een stuk logica faalt of welke modules door een wijziging worden geraakt, voordat je besluit code aan te passen. Als je in je prompt aangeeft "alleen read-only onderzoek, pas geen code aan", kiest `/poteto-mode` het `investigation`-Playbook. Het levert alleen bevindingen op en wijzigt geen enkel bestand.

```text
/poteto-mode Onderzoek waarom het login-endpoint voor gebruikers af en toe 401 teruggeeft. Voer alleen een read-only onderzoek uit en pas geen code aan. Geef de betrokken bestandspaden, de flow voor tokenvalidatie en welke branches een 401 veroorzaken.
```

**Wat je daarna ziet**:

1. De agent volgt de call chain vanaf de entry-functie. Als je vraagt waarom de code zo is geschreven, draait hij `/why` om de historische ontwerpkeuze te achterhalen.
2. Het uiteindelijke antwoord geeft een heldere conclusie met relevante bestandspaden, of een tabel die opties en afwegingen vergelijkt. De `git status` van de repository blijft schoon en de agent maakt geen nieuwe branch of PR aan.

Wil je alleen snel zien hoe een module werkt zonder een volledig onderzoek te draaien, roep dan direct `/how` aan (zie [Een onbekende codebase, eigenaarschap en ontwerphistorie begrijpen](02-understand-unfamiliar-code.md)).

**Als je het probleem nog niet kunt benoemen, begin dan met `/reframe`**: sommige bugs kun je alleen aan de hand van het symptoom beschrijven, zoals "wanneer twee mensen dezelfde bestelling bewerken, overschrijft wie het laatst opslaat de wijzigingen van de ander", zonder dat je weet hoe het probleem heet of waar je moet zoeken. Geef het symptoom eerst aan `/reframe`:

```text
/reframe Wanneer twee mensen tegelijk dezelfde bestelling bewerken, overschrijft wie als laatste opslaat zonder waarschuwing de velden die de ander heeft gewijzigd.
```

Je krijgt dan de gangbare vakterm voor dit type probleem (in dit geval een "lost update", meestal opgelost met optimistic locking en een versiecontrole) en `/reframe` herschrijft je beschrijving met die termen. Geef die herschreven beschrijving aan `/poteto-mode` voor het onderzoek, zodat de agent direct controleert of het opslag-endpoint versies checkt, in plaats van een frontend-waarschuwing toe te voegen en het daarbij te laten.

## Scenario 2: Diagnose van live processen (`runtime-forensics`)

Sommige problemen zijn in statische broncode niet zichtbaar, zoals 100% CPU-gebruik terwijl het proces idle is, een gestaag groeiend geheugengebruik of haperende pagina-animaties. Vraag de agent in zulke gevallen om het draaiende proces te inspecteren in plaats van te gissen vanuit bronbestanden. Het `runtime-forensics`-Playbook verplicht de agent om eerst live runtime-data te verzamelen en afwijkingen terug te herleiden naar regelnummers in de broncode.

```text
/poteto-mode Het lokale background-workerproces blijft op 100% CPU staan terwijl het idle is. Volg de runtime-forensics-workflow om een live CPU-profile vast te leggen. Zoek de drukste call stacks en de bijbehorende regelnummers in de broncode. Toon eerst het diagnostisch bewijs en pas geen code aan.
```

Hierbij legt een "CPU-profile" de gesampelde uitvoertijd van functies vast, en een "heap snapshot" het actuele geheugengebruik.

**Wat je daarna ziet**:

1. De agent start het doelproces of koppelt eraan en legt een echt profile- of snapshotbestand vast. Hij geeft de ruwe data door aan een subagent om de belangrijkste call stacks te extraheren, zodat grote uitvoer je gespreksvenster niet vult.
2. Het antwoord vermeldt het pad naar het profilebestand, de namen van de hotspot-functies en de bijbehorende regelnummers in de broncode. De agent past geen code aan totdat jij bevestigt.

## Scenario 3: Bugs reproduceren en oplossen (`bug-fix`)

Zodra je bevestigt dat een bug opgelost moet worden, geef je `/poteto-mode` de symptomen, de stappen om de bug te triggeren en het verwachte resultaat. Het kiest het `bug-fix`-Playbook en verbiedt de agent om een fix te gokken.

```text
/poteto-mode Wanneer de productlijst oplopend op prijs wordt gesorteerd met paginatie, verdwijnen er items op pagina 2 als meerdere producten dezelfde prijs hebben. Reproduceer dit eerst tegen het lokale endpoint, zoek de oorzaak, los het op en plak de curl-uitvoer voor en na de fix.
```

**Wat je daarna ziet**:

1. **Eerst lokaal reproduceren.** De agent triggert de bug zelf in een echte omgeving, zoals door de lokale API aan te roepen, een CLI-commando te draaien of de pagina te openen. Hij vraagt jou niet om de reproductie zelf uit te voeren.
2. **Inperken met binary search.** De agent somt mogelijke oorzaken op en sluit ze een voor een uit met logs of breakpoints totdat hij concreet runtime-bewijs heeft. Als twee wijzigingen onder dezelfde hypothese de bug niet verhelpen, stopt hij, verwerpt die hypothese en herstart het onderzoek.
3. **Interfaces vastleggen voor de fix.** Als de fix functie-interfaces over meerdere bestanden wijzigt, draait de agent eerst `/architect` om de structuur te bevestigen voordat hij gaat bewerken. Wanneer er een lichtgewicht lokaal testpad bestaat, schrijft hij eerst een falende regressietest en past daarna de fix toe.
4. **Opnieuw testen in dezelfde omgeving.** Na de fix draait de agent de check opnieuw in exact dezelfde omgeving waarin hij de bug heeft gereproduceerd. Hij plakt de ruwe uitvoer die het falen voor de fix en het slagen na de fix laat zien.

## Scenario 4: Fixes aansturen met `/tdd` en omgaan met flaky tests

Wanneer een bug een duidelijk, goedkoop lokaal testdoel heeft, roep je `/tdd` aan om de fix in een red-, green- en refactor-cyclus vast te leggen. Zodra de bug duidelijk in de context staat, werkt zelfs een korte prompt als `/tdd implement`:

```text
/tdd implement Schrijf voor de ontbrekende items bij het pagineren van producten met gelijke prijs eerst de kleinste falende regressietest en bevestig waarom die faalt, pas de minimale fix toe totdat de test groen wordt, ruim daarna op en plak de testuitvoer voor en na de fix.
```

**Wat je daarna ziet**:

1. **Eerst red, dan green, dan opschonen.** De agent kiest het dichtstbijzijnde bestaande testbestand, schrijft een gerichte test die het beoogde gedrag vastlegt (en niet de huidige implementatie spiegelt), verifieert dat de test om de verwachte reden faalt, past de kleinste productiefix toe, draait opnieuw tot alles groen is en refactort licht zonder bestaande assertions af te zwakken.
2. **Duidelijke grens: liever geen nieuwe test dan een slechte test.** Als het toevoegen van een unittest een zware test-harness, breekbare mocks, trage end-to-end-infrastructuur of brede wijzigingen aan ongerelateerde fixtures vereist, dwingt `/tdd` geen unittest af en gebruikt het in plaats daarvan de dichtstbijzijnde echte uitvoerbare check (een gericht script, een CLI-reproductiecommando, browserautomatisering of log-assertion).
3. **Omgaan met flaky tests.** Bij intermitterende fouten maakt de agent de test eerst deterministisch (door klokken, seeds of uitvoervolgorde te beheersen) en documenteert hij precies welk signaal wordt vastgelegd voordat de fix landt. Als bewijs van falen vooraf niet deterministisch kan worden geproduceerd, legt hij uit waarom en noemt hij de dichtstbijzijnde regressiecheck die in plaats daarvan is gebruikt.

## Hoe je de AI kunt corrigeren als hij stappen overslaat

Zelfs met `/poteto-mode` ingeschakeld slaat een agent soms stappen over. Zodra je een van deze signalen ziet, kopieer je het bijbehorende antwoord en stuur je dat zonder je volledige prompt te herschrijven:

| Wat je ziet | Wat er misging | Antwoord met dit bericht |
| --- | --- | --- |
| Je vroeg alleen om onderzoek, maar de agent begint bestanden aan te passen | Hij overschreed de read-only-grens en paste code aan zonder bevestiging | `Ik vroeg alleen om onderzoek naar de oorzaak, niet om codewijzigingen. Draai je aanpassingen terug en ga verder met het opsporen van de oorzaak.` |
| De agent zegt "build geslaagd" of "opgelost" zonder runtime-uitvoer | Hij verving echte functionele verificatie door een build-check | `Pas het prove-it-works-principe toe. Plak de uitvoer voor en na de fix vanaf het echte endpoint of de pagina, niet alleen build-logs.` |
| De agent voegt `if`-null-checks toe zonder de bug te reproduceren | Hij maskeert symptomen in plaats van de oorzaak op te lossen | `Pas het fix-root-causes-principe toe. Toon runtime-bewijs dat het probleem triggert voordat je de oorzaak aanpast.` |
| De agent schrijft breekbare tests vol mocks of verwijdert een flaky assertion | Hij schond "liever geen nieuwe test dan een slechte test" en de regels voor determinisme | `Verwijder mock-zware tests die aan internals hangen en gebruik de dichtstbijzijnde uitvoerbare check. Maak bij een flaky fout eerst de trigger deterministisch en documenteer het vastgelegde signaal.` |

## Hoe nu verder

- Om symptomen en acceptatiechecks vanaf de eerste prompt scherper te formuleren, ga je terug naar [Prompts scherp formuleren en werk bijsturen](01-frame-prompts-and-steer.md).
- Om een onbekend subsysteem of de ontwerphistorie te begrijpen voordat je gaat debuggen, lees je [Een onbekende codebase, eigenaarschap en ontwerphistorie begrijpen](02-understand-unfamiliar-code.md).
- Om herhaalde lokale reproductie- en bewijschecks vast te leggen in een herbruikbare repo-skill, bekijk je [Herhaalbare runtime-verificatieskills voor je project bouwen](07-build-runtime-verification.md).
- Om terugkerende debug-checks en engineeringregels voor je team vast te leggen, raadpleeg je [Teamstandaarden, TypeScript-regels en custom skills vastleggen](13-team-standards-and-custom-skills.md).
