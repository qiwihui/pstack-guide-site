---
title: "Leg contracten, architectuur en prototypes vast vóór het coderen"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel II · Dagelijkse ontwikkeling & Verificatie"
chapter: "06"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/03-design-contracts-and-prototypes.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/03-design-contracts-and-prototypes.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Leg contracten, architectuur en prototypes vast vóór het coderen

Bij het ontwerpen van een nieuwe module of een module-overschrijdende wijziging trappen teams meestal in een van twee valkuilen: ze accepteren de eerste structuur die de agent verzint, of ze blijven een puur tekstueel voorstel bijschaven zonder dat er ook maar één regel uitvoerbare code aan te pas komt.

`pstack` zet ontwerp om in beslissingen die door code worden onderbouwd, in een vaste volgorde. Begin met een caller-gerichte README om het contract vast te leggen, gebruik `/architect` om modulegrenzen en datastructuren te bepalen, test open vragen met losstaande `prototype`-wegwerpvarianten in een tijdelijke map, test uitvoerbare code onder druk met `/interrogate` en splits het werk pas daarna op in een verifieerbaar uitrolplan. Zijn je oorspronkelijke eisen nog vaag, gebruik dan eerst `/in-your-own-words` en `/sharpen` uit [Prompts inkaderen en werk bijsturen](01-frame-prompts-and-steer.md) voordat je aan de onderstaande stappen begint.

Deze gids doorloopt de volledige pre-coderingslus aan de hand van `webhook-guard`, een gedeeld intern package voor verificatie van webhook-handtekeningen en idempotente deduplicatie.

## Schrijf eerst de caller-README om het contract vast te leggen

Wacht bij het bouwen van een library voor collega's of andere services nog even met het aanmaken van source-mappen. Volg het `experience-first`-principe (beschouw de collega die je package aanroept als de eindgebruiker en geef de voorkeur aan minder, goed afgewerkte interfaces boven een veelheid aan ruwe opties) door eerst een caller-gerichte README of tutorial te schrijven. Vervangt het package een verouderd patroon, combineer dit dan met `/teach` om uit te leggen waarom de nieuwe API beter is. Wanneer documentstructuur ertoe doet, voeg je `/technical-writing` toe zodat de tutorial strak blijft en niet uitloopt op breedvoerige achtergrondnotities.

```text
/poteto-mode We willen een gedeeld package genaamd webhook-guard afsplitsen waarmee interne services request-handtekeningen verifiëren en retries dedupliceren. Schrijf eerst een caller-gerichte README-tutorial volgens /technical-writing als doelcontract, met daarin installatie, setup, gebruik van de verificatiemiddleware en foutconventies. Gebruik daarna /teach om uit te leggen waarom dit beter is dan zelfgeschreven verificatie in elke service. Schrijf nog geen implementatiecode.
```

**Wat je hierna ziet**:

1. De agent laat de mappen met bedrijfsbroncode ongemoeid en levert alleen de caller-gerichte README op.
2. Het document legt exacte imports, configuratieopties, foutcodes en minimale gebruiksvoorbeelden vast en dient als het enige doel voor elke volgende architectuur-, prototype- en verificatiecontrole.

Zodra het conceptcontract staat, en randgevallen zoals raw-body-mutatie, replay-vensters of sleutelrotatie nog onderbelicht voelen, draai je eerst een snelle ronde `/in-your-own-words` en `/sharpen` uit [Prompts inkaderen en werk bijsturen](01-frame-prompts-and-steer.md) voordat je verdergaat.

## Leg interface-vormen en state-eigenaarschap vast met `/architect`

Zodra een wijziging meerdere bestanden of modules raakt, draai je `/architect` voordat je productiecode schrijft. Dit brengt twee kernprincipes van ontwerp in de praktijk: `model-the-domain` legt regels vast in getypeerde structuren, state machines of registries zodat ongeldige toestanden niet kunnen worden weergegeven, in plaats van booleans en `if/else`-ketens te verspreiden; `redesign-from-first-principles` integreert nieuwe eisen netjes in plaats van extra flags op een verouderde interface te schroeven, door te vragen wat je vanaf nul zou bouwen en stapsgewijs te migreren.

```text
/architect Ontwerp op basis van het bovenstaande webhook-guard README-contract de interne modulegrenzen en datastructuren voor handtekeningcontroles en idempotency-state. Traceer de bestaande services die het gaan overnemen, stel twee concurrerende interface- en eigenaarschapsontwerpen voor met hun afwegingen en schrijf nog geen productiecode.
```

**Wat je hierna ziet**:

1. De agent traceert elke service, middleware-keten en opslagafhankelijkheid die het package gaat integreren.
2. Hij werkt types, functiesignaturen en moduleverantwoordelijkheden uit voor twee kandidaatvormen en kiest de vorm waarin elk stuk state één eigenaar heeft, elke taak één helder pad volgt en callers het minst hoeven te weten. Bij omvangrijke of betwiste ontwerpen escaleert hij automatisch naar `/arena` om meerdere voorstellen te vergelijken en via cross-review de sterkste onderdelen te combineren.

## Verken opties met wegwerpprototypes (`prototype`)

Sta je voor een nieuwe UI-interactie, de volgorde van framework-hooks of een algoritmische keuze zonder precedent in de codebase, pas dan `exhaust-the-design-space` toe: stop met discussiëren in proza en draai het `prototype` Playbook in een tijdelijke werkmap om 2 tot 3 schakelbare lichtgewicht varianten naast elkaar te bouwen. Dit is de enige fase waarin je codekwaliteit en test-gates overslaat. Het doel is ontwerpvragen tegen minimale kosten te beslechten met geobserveerd bewijs, het prototype weg te gooien en de echte feature daarna schoon op te bouwen.

```text
/poteto-mode Bouw een wegwerpprototype voor de integratie van webhook-guard in een tijdelijke map dat twee Express-opties vergelijkt: een raw-body-middleware op routeniveau versus een globale custom body parser. Meet voor beide het gedrag van handtekeningverificatie en randgevallen rond het replay-venster, toon de geobserveerde uitvoer en beveel één optie aan. Raak geen bronbestanden van het project aan.
```

**Wat je hierna ziet**:

1. De agent bouwt lichtgewicht schakelbare varianten in een aparte tijdelijke map zonder productiesteigers of abstractielagen.
2. Hij test elke variant live (maakt screenshots voor UI-opties, of stuurt echte requests en randgevallen voor backend-opties), vergelijkt afwegingen op basis van geobserveerde data, meldt het tijdelijke pad en geeft expliciet aan dat het prototype wegwerpcode is en niet naar productie mag.

## Test onder druk met `/interrogate` en leg het plan vast

Verspil `/interrogate` nooit aan een puur tekstueel ontwerpdocument. De regel is dat alleen defecten overblijven die bewezen zijn met falende uitvoer tegen echte code. Zonder uitvoerbare code kunnen aanvallende reviewers bevindingen niet verifiëren en verzinnen ze uiteindelijk hypothetische risico's. Draai `/interrogate` zodra je uitvoerbare prototype of branch-diff bestaat:

```text
/interrogate Voer een sceptische review uit op het huidige webhook-guard-prototype en -contract. Behoud alleen fouten in randgevallen die reproduceerbaar zijn met echte commando's en het README-contract daadwerkelijk breken, en negeer stijl- of naamgevingsfutiliteiten.
```

Zodra contract, architectuur en randgevallen zijn uitgekristalliseerd, vraag je `/poteto-mode` om het definitieve ontwerp vast te leggen in een uitvoerbare uitrol-checklist. Voor werk dat meerdere PR's beslaat, schakelt dit automatisch door naar het `multi-phase-plan` Playbook:

```text
/poteto-mode Het ontwerp staat vast. Splits de uitrol van webhook-guard op in kleine, afzonderlijk verifieerbare PR's. Elke stap moet terug te voeren zijn op concreet README-gebruik en een uitvoerbaar runtime-acceptatiecommando bevatten, niet alleen "pass unit tests". Begin nog niet met coderen.
```

**Wat je hierna ziet**:

1. `/interrogate` zet meerdere geconfigureerde modellen aan het werk als tegenstanders die het prototype proberen te breken, en splitst het rapport in `Findings` (alleen betrouwbare, met commando's gereproduceerde bugs die de bedoeling schenden) en `Dropped` (weggefilterde vermoedens met reden, die je kunt inspecteren en overrulen).
2. Het uitrolplan vermeldt de volgorde, afhankelijkheden, geraakte bestanden en runtime-acceptatiecontroles zonder voortijdig productiecode aan te passen. De uitvoering begint pas wanneer jij de agent expliciet opdracht geeft door te gaan.

## Veelvoorkomende afwijkingen en snelle bijsturing

| Wat je ziet | Wat er misging | Antwoord met dit bericht |
| --- | --- | --- |
| De agent begint productiebestanden te schrijven voordat README en grenzen vaststaan | Contract- en architectuurvergrendeling overgeslagen en interne details te vroeg vastgelegd | `Stop met het schrijven van productiecode. Stem eerst het caller-README-contract af en vergelijk twee /architect-vormen.` |
| De agent draait `/interrogate` op een puur tekstueel voorstel vóór het prototypen | Er is nog geen uitvoerbare code voor verificatie met aanvallende commando's | `Bouw eerst een minimaal uitvoerbaar prototype in een tijdelijke map en draai daarna /interrogate tegen echte run-resultaten.` |
| De agent kopieert tijdelijke `prototype`-code rechtstreeks naar productiemappen | Wegwerpcode voor ontwerpkeuzes vermengd met productiestandaarden | `Dat prototype is alleen om richting te kiezen. Behoud de bevindingen en herimplementeer schoon in productiemappen onder het feature Playbook.` |
| Opgesplitste plantaken zeggen alleen "implementeer module en haal unit tests" | Acceptatiecriteria zijn vaag en losgekoppeld van het README-contract | `Koppel elke taak aan een echt caller-scenario in de README en voeg een uitvoerbaar runtime-acceptatiecommando toe.` |

## Hoe nu verder

- Om een vaag idee aan te scherpen en verborgen randvoorwaarden boven tafel te krijgen voordat je een contract schrijft, ga je terug naar [Prompts inkaderen en werk bijsturen](01-frame-prompts-and-steer.md).
- Zodra het ontwerp vaststaat en je klaar bent om schoon te implementeren of te refactoren, ga je verder met [Features bouwen en veilig refactoren met `/poteto-mode`](05-build-features-and-refactor.md).
- Om op grotere schaal concurrerende oplossingen, parallelle deeltaken of sceptische reviews uit te waaieren, lees je [Parallel werk, oplossingsraces en code review](09-parallel-work-and-code-review.md).
