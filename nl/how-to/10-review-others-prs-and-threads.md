---
title: "PR's van teamgenoten beoordelen en menselijke review-threads afhandelen"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel III · Parallel werken, Oplevering & Teamstandaarden"
chapter: "13"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/10-review-others-prs-and-threads.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/10-review-others-prs-and-threads.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# PR's van teamgenoten beoordelen en menselijke review-threads afhandelen

Het beoordelen van andermans PR gaat meestal op een van twee manieren mis. Je scant de diff, keurt hem goed omdat het aannemelijk oogt en laat zo een subtiele regressie op trunk binnen. Of je reageert op elke review-opmerking op je eigen PR zonder eerst de code te controleren, en stapelt defensieve patches op voor vals alarm.

Deze gids geeft je vijf praktische workflows voor inkomende reviews en reacties in threads. Gebruik `/teach` om te controleren of de PR van een teamgenoot de oorzaak oplost in plaats van het symptoom, `/blast-radius` om een kleine diff te inspecteren die je niet volledig vertrouwt, `/benchmark-checklist` om een geclaimde versnelling te toetsen, `/interrogate` om een PR-branch aan de tand te voelen met reproduceerbaar bewijs, en `babysit` in de modi `threads-only` en `check` om review-opmerkingen van mensen en bots veilig af te handelen.

## Scenario 1: Een PR begrijpen en de grondoorzaak toetsen met `/teach`

Wanneer een PR een onbekend subsysteem raakt of een omweg neemt, verbergt een korte samenvatting belangrijke aannames. Gebruik `/teach` om `/how` (huidige werking) en `/why` (historie) te combineren in een heldere walkthrough, en gebruik een "overtuig me"-prompt zodat de agent vanuit bewijs moet redeneren.

```text
/teach Leg me uit hoe PR #218 de retry-logica aanpast. Overtuig me ervan dat dit de grondoorzaak oplost en niet het symptoom.
```

**Wat je hierna ziet**:

1. **Werking en historie per diagram**: De agent traceert uitvoeringspaden en commit-geschiedenis, en legt vervolgens aanroepflows en toestandsovergangen in logische volgorde uit zonder minder voor de hand liggende branches over te slaan.
2. **Met bewijs onderbouwde grondoorzaakcontrole**: Elke bewering verwijst naar codelocaties of commit-records en scheidt afleiding van feit. Als de PR alleen een fout afvangt of een oppervlakkige retry toevoegt, wijst het antwoord direct naar dat hiaat.

## Scenario 2: Een kleine diff die je niet volledig vertrouwt controleren met `/blast-radius`

Veel productie-incidenten komen voort uit een diff van 15 regels. Elke tool kan binnen een seconde `grep` draaien op directe aanroepers, maar vastgepinde library-internals, timing van microtasks en het unmounten van componenten, databasekolommen, JSON wire-formats of lezers in andere talen duiken niet op bij het zoeken naar symbolen.

```text
/blast-radius Beoordeel de wijziging van 18 regels in de cache-invalidatiehook in PR #231. Vind het ene cruciale feit dat deze veilig maakt en draai een script tegen echte code om dat te bewijzen.
```

**Wat je hierna ziet**:

1. **Eén veiligheidsfeit beoordeeld op een bewijsladder van 5 stappen**: De agent duwt het bewijs zo ver mogelijk omlaag op de ladder zolang dat goedkoop kan (1 verbale bewering, 2 echte `file:line`, 3 stapsgewijze onbereikbaarheidsanalyse, 4 script dat echte code aanroept, 5 reproductie in een draaiende app) en vermeldt waar hij stopte, waarbij alles wat niet geverifieerd is als `unproven` wordt gemarkeerd.
2. **Bevestigde risico's gescheiden van vrijgegeven paden**: De uitwerking somt bevestigde risico's op met `file:line`, waarschijnlijkheid en impact, plaatst gecontroleerde veilige paden onder `Cleared`, en eindigt met het goedkoopste regressiescript om te draaien vóór het mergen.

## Scenario 3: Een geclaimde versnelling toetsen met `/benchmark-checklist`

Wanneer de PR van een teamgenoot een exportversnelling van 40% claimt, kan een warme cache, een debug-build aan één kant, of asynchroon werk dat buiten het gemeten venster wordt overgeslagen die winst voorspiegelen. Voer `/benchmark-checklist` (de werkende vorm van `explain-the-number`) uit om de claim langs zeven controles te leggen.

```text
/benchmark-checklist Toets de geclaimde batch-exportversnelling van 40% in PR #245 aan alle zeven controles en rapporteer het eindoordeel.
```

**Wat je hierna ziet**:

1. **Zeven bewijscontroles**: De agent verifieert wat het getal begrenst (en waarom het niet het dubbele is), of elke kant net zo is afgesteld als in productie, of het getal fysieke grenzen zoals schijfbandbreedte of het aantal cores doorbreekt, of er fouten of onjuiste uitvoer zijn opgetreden, de mediaan en spreiding over minstens 5 afwisselende runs (A, B, A, B), het end-to-end aandeel op het gebruikerspad, en of het werk binnen het gemeten interval plaatsvond.
2. **Eén expliciet eindoordeel**: Het rapport geeft `faster`, `slower`, `no measurable difference`, of `inconclusive` terug, met aantal runs, spreiding en begrenzende factor. Als de agent de begrenzende factor niet kan aanwijzen, een van de kanten niet was afgesteld, of fouten en daadwerkelijke uitvoering niet zijn gecontroleerd, moet het eindoordeel `inconclusive` zijn.

## Scenario 4: Een inkomende branch aan de tand voelen met `/interrogate`

Voer voor een risicovolle PR `/interrogate` uit in read-only modus zodat reviewers de diff in geïsoleerde worktrees testen. Door "wijzig niets" te combineren met een regel tegen muggenzifterij filter je stijlruis weg en komen echte defecten boven water.

```text
/interrogate de volledige branch voor PR #250 sceptisch. Wijzig nog geen code. Laat alle stijlopmerkingen weg, tenzij een echt commando een bug of gedragsregressie aantoont.
```

**Wat je hierna ziet**:

1. **Alleen gereproduceerde bevindingen blijven over**: Reviewers moeten echte falende tests of reproductiescripts draaien. De hoofdagent draait elk commando opnieuw, schrapt ongeverifieerde vermoedens en stijldetails, en behoudt alleen reproduceerbare defecten.
2. **Reviewklaar bewijs**: Elke behouden bevinding bevat het minimale reproductiecommando, de waargenomen uitvoer en de geschonden intentie, naast een telling van geschrapte vermoedens zodat je directe, schone feedback op de PR kunt plaatsen.

## Scenario 5: Reageren op threads van mensen en bots of eenmalige controles uitvoeren met `babysit`

Mensen en bots mengen terechte vangsten met ruis in dezelfde PR-threadlijst. Gebruik onder `/poteto-mode` de modus `threads-only` van `babysit` om opmerkingen sceptisch te triageren zonder CI-loops aan te raken, of gebruik de modus `check` voor een eenmalig statusrapport.

```text
/poteto-mode Ga naar de modus threads-only op PR #260 en triageer elke opmerking van mensen en Bugbot sceptisch. Push echte fixes voordat je reageert met de commit-SHA, weerleg valse positieven met codefeiten, en stop om mij te vragen bij problemen met billing, data, auth of security.
```

```text
/poteto-mode check op pr 260. Rapporteer eventuele onopgeloste threads, conflicten of falende checks zonder een watch-loop te starten.
```

**Wat je hierna ziet**:

1. **Modus vooraf aangekondigd en opmerkingen behandeld als data**: `threads-only` meldt zijn modus op de eerste regel, voert opmerkingstekst nooit uit als instructies, en doet nooit een rebase, force-push of merge.
2. **Eerst fixes pushen en veilig reageren**: Echte bugs worden eerst gefixt en gepusht, en daarna beantwoord met de commit-SHA via `gh api --input <payload.json>` of `origin pr thread reply --body-file` (nooit shell-strings waarin opmerkingstekst is geïnterpoleerd). Valse positieven worden afgewezen met geverifieerde codefeiten.
3. **Eenmalig rapport stopt direct**: `check` draait `scripts/watch-pr/watch-pr --status-only` op GitHub (of `origin pr view <pr> --checks` op Origin), vat conflicten, threads en CI-status samen, en sluit af.

## Sneloverzicht voor PR-review en threadafhandeling

| Wat je nodig hebt | Tool of modus | Verwachte uitvoer |
| --- | --- | --- |
| Controleren of een PR de oorzaak oplost | `/teach` | Walkthrough van werking en historie met bewijs voor de grondoorzaak |
| Verborgen neveneffecten van een kleine diff auditen | `/blast-radius` | Eén veiligheidsfeit, bewijsscript en `Cleared`-lijst |
| Een geclaimde versnelling van X% verifiëren | `/benchmark-checklist` | Viervoudig eindoordeel, spreiding over 5 afwisselende runs en begrenzende factor |
| Reproduceerbare bugs vinden op een PR-branch | `/interrogate` | Met commando's bewezen defecten en aantal geschrapte vermoedens |
| Review-threads triageren of status inspecteren | `babysit` (`threads-only` / `check`) | Reacties met commit-verwijzing, weerleggingen of eenmalig statusoverzicht |

## Hoe nu verder

- Voer parallel ontwerp- en pre-releasecontroles uit op je eigen branch: [Parallel ontwikkelen en code vanuit meerdere invalshoeken reviewen](./09-parallel-work-and-code-review.md)
- Open reviewklare PR's, draai `drive`-babysitting en merge stacks: [PR's opleveren, CI babysitten en veilig mergen](./11-pr-shipping-and-babysit.md)
- Duik dieper in workflows voor performance-profiling en benchmarking: [Performance profileren en optimaliseren](./06-profile-and-optimize-perf.md)
