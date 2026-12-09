---
title: "Profileer bottlenecks en optimaliseer performance met /poteto-mode"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel II · Dagelijkse ontwikkeling & Verificatie"
chapter: "09"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/06-profile-and-optimize-perf.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/06-profile-and-optimize-perf.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Profileer bottlenecks en optimaliseer performance met `/poteto-mode`

Wanneer je een AI vraagt om trage code direct te optimaliseren, voegt die vaak snel een cachelaag toe of past een lus aan, en beweert soms zelfs een grote versnelling zonder te meten. Optimaliseren zonder te meten helpt vaak niet en kan subtiele bugs introduceren.

In `pstack` volgt performancewerk het `explain-the-number`-principe: voordat je een prestatiecijfer vertrouwt, rapporteert of erop handelt, identificeer je de echte bottleneck die het beperkt en sluit je meetfouten of stille fouten uit. Gebruik `perf-issue` om één enkel traag endpoint of trage job op te lossen, `trace-forensics` om opgeslagen profilebestanden te inspecteren, `hillclimb` om optimalisatie in meerdere rondes te draaien en `/benchmark-checklist` om elke reeks cijfers te toetsen.

## Scenario 1: Een traag endpoint of trage job oplossen (`perf-issue`)

Wanneer een endpoint of job duidelijk traag is, benoem je het symptoom en je doel direct. De agent legt eerst een baseline-trace vast (een registratie van latency en call-distributie onder echte belasting vóór optimalisatie, gebruikt als referentie voor de vergelijking voor en na), en lokaliseert en verhelpt daarna de bottleneck.

```text
/poteto-mode Het orderoverzicht-endpoint GET /api/orders/summary heeft een P95-latency van 900 ms, en het doel is onder de 250 ms. Leg eerst een baseline-trace vast en controleer die met benchmark-checklist, lokaliseer en verhelp daarna de bottleneck volgens de workflow voor performance-optimalisatie, en vergelijk tot slot de trace-artefacten voor en na de wijziging.
```

**Wat je daarna ziet**:

1. **Eerst de baseline vastleggen en verifiëren.** De agent draait de bijbehorende control-skill om een baseline-trace vast te leggen, controleert met `/benchmark-checklist` of de trace betrouwbaar is en gebruikt die data om de bottleneck te lokaliseren.
2. **De 7 optimalisatieregels op volgorde doorlopen.** De agent test wijzigingen strikt van laagste naar hoogste wijzigingskosten en stopt zodra een lichtere fix het doel haalt, in plaats van blindelings algoritmes te herschrijven:
   1. **Niets doen.** Verwijder werk waarvan niemand het resultaat gebruikt, in plaats van het sneller te maken.
   2. **Eén keer doen, niet herhaaldelijk.** Hergebruik of cache resultaten die al zijn berekend.
   3. **Minder doen.** Verklein de verwerkingsscope, het aantal velden of de batchgrootte.
   4. **Later doen.** Stel werk uit met lazy loading totdat het daadwerkelijk nodig is.
   5. **Buiten het zicht doen.** Verplaats werk naar een asynchrone achtergrondtaak of bereken het vooraf.
   6. **Parallel doen.** Draai onafhankelijke trage stappen gelijktijdig.
   7. **Goedkoper doen.** Stap pas over op andere algoritmes of datastructuren als de eerste zes stappen het doel nog steeds niet halen.
3. **Elke eenheid verifiëren en artefacten vergelijken.** Bij wijzigingen over functiegrenzen heen draait de agent eerst `/architect` om de structuur vast te leggen, draagt de implementatie over aan een subagent, verifieert elke eenheid en legt een trace vast na de fix. Hij laadt beide tracebestanden in SQLite om ze te vergelijken. Onduidelijke resultaten of metingen op het verkeerde codepad falen bij de verificatie. Het eindrapport vermeldt de baseline-waarde, de waarde na de fix, het procentuele verschil en de paden naar de tracebestanden.

**Als je alleen weet dat het "traag" is, maar niet waar**: een omschrijving als "de lijstpagina hapert zodra er veel data is, vooral tijdens het scrollen" is lastig te vertalen naar acceptatiecriteria. Gebruik eerst `/reframe` om het symptoom meetbaar te maken:

```text
/reframe De lijstpagina hapert zodra er veel data is, vooral tijdens het scrollen. Met weinig data werkt het prima.
```

Het splitst de waarschijnlijke oorzaken op (te veel gerenderde nodes, herberekenen bij elke scroll, long tasks die de main thread blokkeren), geeft aan welke metriek je per oorzaak moet meten en reikt de juiste vaktermen aan, zoals "virtualized list" en "long task". Zodra je de meest waarschijnlijke oorzaak kiest, schrijf je een `/poteto-mode`-prompt met een baseline en een streefwaarde in het bovenstaande formaat.

## Scenario 2: Opgeslagen tracebestanden analyseren (`trace-forensics`)

In tegenstelling tot `runtime-forensics`, dat aan een live proces koppelt, inspecteert `trace-forensics` **opgeslagen lokale trace-artefacten** (zoals `.cpuprofile`, `.json.gz`, `.heapsnapshot` of hang-dumpbestanden). Het leest alleen bestaande data en draait het programma niet opnieuw.

```text
/poteto-mode Volg de trace-forensics-workflow om artifacts/worker.cpuprofile te analyseren. Zoek de traagste call-paden samen met hun bronbestanden en regelnummers. Geef alleen diagnostische conclusies en pas geen code aan.
```

**Wat je daarna ziet**:

1. **Parsen in een geïsoleerde subagent.** Bij grote tracebestanden stuurt de agent een subagent aan om samples, stack frames of nodes in SQLite te laden voor queries, en geeft hij alleen een beknopte samenvatting terug aan het hoofdgesprek zodat ruwe data het contextvenster niet vult.
2. **Hotspots en retainer chains lokaliseren.** Voor latency bouwt de agent de hot call tree op. Voor memory leaks volgt hij de GC retainer chain (het referentiepad dat garbage collection blokkeert) terug naar de bron. Voor hang-dumps identificeert hij geblokkeerde threads en waar ze op wachten.
3. **Koppelen aan broncode en betrouwbaarheid vermelden.** Hete stack frames worden via symboolinformatie gekoppeld aan bestanden en regelnummers, en eventuele ontbrekende symbolen meldt de agent eerlijk. Als er gepaarde bestanden van voor en na bestaan, vergelijkt de agent ze ter bevestiging. Met slechts één enkele trace labelt hij de bevinding als de sterkste hypothese die door de trace wordt ondersteund en levert hij een read-only diagnose zonder code te bewerken.

## Scenario 3: Optimalisatie van een metriek in meerdere rondes (`hillclimb`)

Wanneer het doel geen eenmalige fix is, maar het omlaag brengen van een kernmetriek tot een streefdrempel, gebruik je de `hillclimb`-lus. Die dwingt strikte discipline voor enkelstaps-experimenten af: **verander één hypothese per ronde en meet één keer; behoud en commit de wijziging alleen zelfstandig wanneer de metriek boven de ruisdrempel uitkomt en alle regressiechecks slagen, en draai anders volledig terug**. Er worden nooit ongeverifieerde wijzigingen opgestapeld.

```text
/poteto-mode De nachtelijke billing-settlement-job heeft momenteel een mediane looptijd van 48 seconden. Het doel is om die iteratief te tunen tot de looptijd met meer dan 50% daalt, met minimaal 10 rondes. Volg de hillclimb-workflow: bouw en bevries eerst het meet-harness, en log elke poging in decision.tsv.
```

**Wat je daarna ziet**:

1. **Het meet-harness kalibreren en bevriezen.** De agent kiest een realistische workload die de vertraging reproduceert, legt één metriek en richting vast, en stelt een stopregel in die de streefverbetering koppelt aan een minimumaantal rondes om vroegtijdig stoppen op ruis te voorkomen. Het harness moet slagen voor hoge/lage gevoeligheidschecks en `/benchmark-checklist`, en foutaantallen plus daadwerkelijk uitgevoerd werk afdrukken, voordat het wordt bevroren. Volgende rondes nemen de mediaan over meerdere runs achter een volledig groene regressiepoort.
2. **Een beslissingslog bijhouden.** Met `/show-me-your-work` houdt de agent een ongecommitte `decision.tsv` bij waarin per ronde de hypothese, wijziging, metrieken voor en na, regressiestatus en de beslissing tot behouden of terugdraaien worden gelogd.
3. **Itereren en plateaus doorbreken.** Elke ronde stelt een concrete hypothese voor die in de architectuur is gegrond (volgens de volgorde van de 7 regels, zonder voortijdig te stoppen voordat aan de stopconditie is voldaan). Niet-conflicterende hypotheses gaan naar subagents in aparte worktrees voor parallelle verkenning. Op een plateau wisselt de agent van regelcategorie, combineert hij winsten net onder de drempel of vereenvoudigt hij code, waarbij correctheid en eenvoud altijd vóór ruwe cijfers gaan.

## Controleer elke reeks cijfers met `/benchmark-checklist`

`/benchmark-checklist` is de werkbare vorm van het `explain-the-number`-principe. `perf-issue` en `hillclimb` draaien het automatisch; roep het zelf aan wanneer je daarbuiten een benchmark hebt gedraaid, een versnellingsgetal in een PR wilt zetten of de claim van iemand anders wilt toetsen die te mooi klinkt om waar te zijn (zie [Review PR's van teamgenoten en handel menselijke reviewthreads af](10-review-others-prs-and-threads.md) bij het reviewen van cijfers van teamgenoten):

```text
/benchmark-checklist Toets de claim van 40% versnelling bij de orderexport voordat die in de PR komt: bevestig de actieve limiter, productie-instellingen aan beide kanten, en de medianen plus spreiding over 5 afwisselende rondes.
```

Verifieer zelfs bij een snelle single-run sanity check punten 4 en 7 en vermeld expliciet dat er maar één run heeft plaatsgevonden. Schrijf vóór het draaien je verwachte claim op, lees wat de timer van het script daadwerkelijk meet en controleer de machinebelasting en het aantal cores met `uptime` en `nproc`. Beantwoord daarna deze 7 vragen aan de hand van echt run-bewijs:

1. **Waarom is het niet twee keer zo snel?** Identificeer de limiter die de doorvoer begrenst (zoals single-core CPU, I/O, syscalls of een verzadigde load-generator). Runs met een profiler aangekoppeld tellen niet mee voor eindresultaten.
2. **Draaiden beide kanten met productie-instellingen?** Release-builds, batchtransacties, connection pools en de warme/koude cachestatus moeten overeenkomen, zodat standaardinstellingen zich niet voordoen als codeverschillen.
3. **Versloeg het resultaat fysieke grenzen?** Controleer bandbreedte, rekengrenzen en de wet van Amdahl (het verwijderen van een stap van 10% geeft hooguit ongeveer 11% totale versnelling). De grens overschrijden betekent dat echt werk is overgeslagen.
4. **Waren er stille fouten?** Tel foutpercentages en valideer de correctheid van de uitvoer. Snelle fout-exits leveren vaak nepversnellingen op.
5. **Is het resultaat reproduceerbaar?** Draai minimaal 5 afwisselende A/B-rondes en bekijk de mediaan en spreiding. Verschillen kleiner dan de ruis betekenen geen meetbaar verschil.
6. **Maakt het end-to-end uit?** Koppel microbenchmarks aan end-to-end latency onder realistisch datavolume en concurrency om te bevestigen dat lokale winst ook echte wachttijd verlaagt.
7. **Heeft het werk daadwerkelijk binnen het getimede venster gedraaid?** Bevestig dat requests de server hebben bereikt, dat de code de data heeft gelezen en geschreven, en dat de code de resultaten heeft verwerkt, zodat niet-geïtereerde generators, async calls zonder await of dead-code elimination worden uitgesloten.

Begin het eindrapport met het oordeel (sneller, trager, geen meetbaar verschil of niet doorslaggevend), gevolgd door cijfers met eenheden, aantallen rondes, spreiding en de actieve limiter. Als je de limiter niet kunt benoemen of een van beide kanten zonder tuning draaide, markeer je het oordeel als niet doorslaggevend.

## Hoe nu verder

- Als een vertraging ook gepaard gaat met intermitterende fouten of een idle CPU-spin in een live proces, ga je terug naar [Bugs onderzoeken en oplossen met `/poteto-mode`](04-investigate-and-fix-bugs.md) voor `runtime-forensics`.
- Voor het toetsen van een benchmarkclaim van een teamgenoot tijdens code review lees je [Review PR's van teamgenoten en handel menselijke reviewthreads af](10-review-others-prs-and-threads.md).
- Om de kosten van `hillclimb` over meerdere rondes af te wegen tegen de opbrengst en te weten wanneer je moet stoppen, zie [Kostengrenzen, upgrades en veelgestelde vragen voor probleemoplossing](14-cost-boundaries-and-troubleshooting.md).
