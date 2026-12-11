---
title: "/poteto-mode starten, prompts aanscherpen en tussentijds bijsturen"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel I · Installatie & Kernprincipes"
chapter: "03"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/01-frame-prompts-and-steer.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/01-frame-prompts-and-steer.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# `/poteto-mode` starten, prompts aanscherpen en tussentijds bijsturen

Bij het prompten van een AI komen twee veelvoorkomende fouten voor: te vaag blijven of elke stap tot in detail voorschrijven. Alleen "optimaliseer dit" zeggen dwingt de agent om de acceptatiecriteria te raden, terwijl het hardcoderen van stappen en skill-volgorde de ingebouwde Playbook-gates omzeilt. Deze handleiding behandelt wanneer je `/poteto-mode` inschakelt, hoe je `/poteto-help` raadpleegt zonder execution-tokens te verbruiken, hoe je prompts aanscherpt voordat je code schrijft en hoe je in een enkele zin bijstuurt.

## `/poteto-mode` starten, wisselen van taak en triviale wijzigingen overslaan

Je kunt `/poteto-mode` op twee manieren activeren:

- **Trigger voor een enkele beurt (druk op `Enter`)**: Selecteer `/poteto-mode` en druk op `Enter`. De regels gelden alleen voor die ene beurt en vervagen naarmate het gesprek groeit, wat goed past bij kleine, opzichzelfstaande taken.
- **Custom Mode (druk op `Option+Enter` of `Alt+Enter`)**: Selecteer `/poteto-mode` in het skills-menu en druk op `Option+Enter` op macOS of `Alt+Enter` op Windows (of klik op "Use as Mode"). De modus blijft elke beurt actief totdat je deze afsluit (ondersteund in het Cursor Agents-venster en de CLI; voeg in clients zoals Antigravity `/poteto-mode` toe wanneer je een nieuwe taak start).

**Sla `/poteto-mode` over bij kleine, vanzelfsprekende wijzigingen**: Een typefout herstellen, een enkele tekstregel aanpassen of een duidelijke lokale wijziging doorvoeren hoort thuis in een gewone chat. `/poteto-mode` start subagents en draait verificatie-gates, dus bewaar het voor werk dat grondigheid vereist (zie [Kostenbeheersing, grenzen en troubleshooting](14-cost-boundaries-and-troubleshooting.md)).

Begin met `new task` wanneer je binnen hetzelfde gesprek overstapt naar een niet-gerelateerd onderwerp:

```text
/poteto-mode new task. Zoek uit waarom gebruikersvoorkeuren na uitloggen in de lokale cache blijven staan. Voer alleen een read-only onderzoek uit en wijzig geen enkele code.
```

**Wat je vervolgens ziet**: `new task` verwijdert de vorige checklist en kiest een nieuw Playbook voor een read-only onderzoek. Zolang het onderwerp hetzelfde blijft, houden korte vervolginstructies zoals `continue` of `work until done` de actieve checklist in beweging.

## Vraag eerst `/poteto-help` zonder execution-tokens te verbruiken

Wanneer je twijfelt welke skill, welk Playbook of welke setup-optie bij een taak past, vraag het dan aan `/poteto-help` in plaats van te gokken met `/poteto-mode`. `/poteto-help` blijft strikt read-only: het bewerkt geen code, start geen run en verbruikt geen execution-tokens voor subagents. Het kiest de juiste skill en geeft je een prompt die je kunt kopiëren en versturen.

```text
/poteto-help Ik moet controles voor gelijktijdige deduplicatie toevoegen aan ons payment-webhook-endpoint en weet niet met welke skill of welk Playbook ik moet beginnen. Raad een aanpak aan en geef me een prompt die ik kan kopiëren.
```

**Wat je vervolgens ziet**: De agent legt alleen uit wat je moet kiezen en hoe je de vraag stelt, zonder aan het werk te beginnen. Als `/setup-pstack` of een projectspecifieke verificatie-skill ontbreekt en relevant is, geeft de agent dat ook aan en levert vervolgens een kopieerbare prompt voor `/poteto-mode`.

## Formuleer je doel en acceptatiecriteria in plaats van skills op te sommen

Heldere zinnen die beschrijven wat er opgelost moet worden en hoe dat geverifieerd wordt, werken beter dan een lange specificatie. Neem maximaal vijf elementen op:

1. **Doel**: Wat er nu kapot is, of welke functionaliteit je wilt toevoegen.
2. **Acceptatiecriteria**: Een duidelijke slaag/faal-controle ("maak het beter" of "draai twee uur" telt niet).
3. **Verificatiebewijs**: Ruwe commando-uitvoer, een schermopname van UI-stappen, opgeslagen databaserecords of metrics voor en na de wijziging.
4. **Bekende aanwijzingen**: Waargenomen symptomen, reproductiestappen, logfragmenten of ticket-ID's om blind zoeken te voorkomen.
5. **Echte randvoorwaarden**: Regels zoals "reproduceer eerst", "read-only, bewerk geen code", "geen verandering in extern gedrag" of "bevestig voor het bewerken".

```text
/poteto-mode De sluitingstaak voor order-timeouts verstuurt dubbele notificaties bij gelijktijdige aanroepen; taak 3042 in de testomgeving heeft dit probleem gereproduceerd. Reproduceer het eerst lokaal, vind de grondoorzaak en los het op zonder een lock te gokken. Acceptatiecriteria: 20 gelijktijdige aanroepen versturen slechts één notificatie. Plak de uitvoer van het load-testscript voor en na de fix.
```

Laat twee dingen weg: **schrijf niet voor hoe er gewerkt moet worden en som geen skills in volgorde op** (playbooks bepalen de volgorde van gates al, en handmatige volgorde slaat vaak controles over; noem een skill alleen om een standaardfase te overschrijven), en **houd je eigen vermoeden over de oorzaak achter** totdat de agent het probleem opnieuw heeft geformuleerd, zodat het onderzoek zich niet blindstaart op jouw aanname.

## Vier manieren om je prompt aan te scherpen voordat je code bewerkt

Wanneer een vereiste nog vaag is of de context onduidelijk is, gebruik je deze vier read-only skills om het probleem af te bakenen voordat er code wordt aangepast. Geen van deze skills raakt bestanden aan; kies op basis van waar je vastloopt:

| Waar je vastloopt | Gebruik | Wat je krijgt |
| --- | --- | --- |
| De invoer is rommelig (een lang ticket, een chat-thread) en je bent bang dat de AI het verkeerd leest | `/in-your-own-words` | Een herformulering van het doel en de grenzen die je kunt corrigeren |
| Je weet wat je wilt bouwen, maar vermoedt dat de vraag te oppervlakkig is | `/sharpen` | Waar een senior engineer ook op zou letten, plus een herschreven prompt |
| Je kunt het symptoom beschrijven maar niet benoemen, dus je weet niet waarop je moet zoeken | `/reframe` | Vaktermen, oplossingen uit aanverwante vakgebieden en je beschrijving herschreven met die termen |
| Je begrijpt de code die je wilt aanpassen niet goed | `/teach` | Hoe de huidige code draait en waarom deze zo is ontworpen |

Je kunt ze combineren: herformuleer eerst als de invoer rommelig is, draai `/reframe` als je het probleem niet kunt benoemen en gebruik daarna `/sharpen` om de vraag te verdiepen voordat je het resultaat naar `/poteto-mode` stuurt. Sla het aanscherpen over wanneer de opdracht al helder is.

### 1. Controleer het begrip met `/in-your-own-words`

Laat de agent bij een rommelig bugrapport of een lange thread eerst het doel en de grenzen in gewone taal herformuleren:

```text
/in-your-own-words Lees de bovenstaande ticket-thread en herformuleer in gewone taal het werkelijke doel en het op te lossen probleem. Bewerk nog geen code.
```

**Wat je vervolgens ziet**: De agent maakt geen bestanden aan en bewerkt geen code, maar geeft alleen een heldere herformulering terug. Een misverstand in een enkele zin corrigeren kost veel minder dan verkeerde code weggooien.

### 2. Verdiep je prompt met `/sharpen`

Wanneer je verzoek te oppervlakkig aanvoelt, gebruik je `/sharpen` om het te verdiepen zonder de scope uit te breiden:

```text
/sharpen Voeg een lokaal cache-fallback-mechanisme toe aan onze module voor het laden van configuratie.
```

**Wat je vervolgens ziet**: Zonder iets te implementeren geeft de agent vier beoordelingen (op welk extra detail een top-engineer let, welke ruwe bronnen eerst gelezen moeten worden, welke methoden en tools van toepassing zijn, en welk extern bewijs het resultaat verifieert) en levert daarna een herschreven prompt op die experimenteel toetsbare keuzes overlaat aan prototypes en productbeslissingen aan jou.

Zo verandert de prompt ongeveer (illustratief; de echte uitvoer hangt af van je code):

```text
Voor: Voeg een lokaal cache-fallback-mechanisme toe aan onze module voor het laden van configuratie.

Na: Wanneer de config-service onbereikbaar is, moet de config-loader terugvallen op een lokale cache zodat de app nog steeds kan opstarten.
Lees eerst de huidige config-loading code en recente incidentnotities van de config-service om de faalmodi te bevestigen (timeout, leeg antwoord, verouderde versie).
Bouw voor de locatie van de cache, de vervaltijd en het gedrag bij corruptie een minimaal prototype voor elke keuze die een experiment kan beslechten en adviseer een optie.
Acceptatie: met de config-service losgekoppeld start de app vanuit de cache; na herstel pikt de app de nieuwe configuratie op. Plak echte runtime-logs voor beide stappen.
Of er een melding moet komen bij fallback en hoe verouderd een configuratie mag zijn, zijn productbeslissingen. Som ze op zodat ik kan kiezen.
```

**Nadat je de herschrijving krijgt**: verwijder onderdelen die je niet nodig hebt, beantwoord de opgesomde productvragen en plak de bewerkte prompt in `/poteto-mode`. Ongewijzigd doorsturen laat die productkeuzes open, waardoor de agent alsnog stopt om te vragen.

### 3. Voeg vaktermen toe met `/reframe`

Wanneer je een symptoom kunt omschrijven maar niet in vaktermen kunt benoemen, geef je de beschrijving en gerelateerde bestanden mee aan `/reframe`:

```text
/reframe Op onze pagina voor datasynchronisatie overschrijven niet-opgeslagen lokale formulierinvoer en server-pushes elkaar bij een zwak netwerk.
```

**Wat je vervolgens ziet**: Als het symptoom dubbelzinnig is, somt de agent eerst mogelijke probleemcategorieën en onderscheidende signalen op. Daarna geeft hij 8 tot 12 gerangschikte vaktermen (met definities, geverifieerde links naar open-sourceprojecten of papers en hoe je elke term in prompts gebruikt), leent oplossingen uit 2 of 3 aangrenzende vakgebieden met vermelding waar de analogie spaak loopt, benoemt ontbrekende aandachtspunten en herschrijft je beschrijving met de nieuwe termen.

De beschrijving verandert ongeveer als volgt (illustratief):

```text
Voor: Op onze pagina voor datasynchronisatie overschrijven niet-opgeslagen lokale formulierinvoer en server-pushes elkaar bij een zwak netwerk.

Na: De synchronisatiepagina heeft een gelijktijdig schrijfconflict (concurrent write conflict): het lokale concept van de gebruiker (optimistic update) en de door de server gepushte versie hebben geen conflictdetectie, waardoor degene die als laatste aankomt de andere overschrijft (last-write-wins).
Voeg een versienummer toe aan elk record en vergelijk dit met het lokale concept wanneer een push binnenkomt. Voeg niet-conflicterende velden automatisch samen; bewaar bij een conflict op hetzelfde veld beide waarden en laat de gebruiker kiezen.
Niet genoemd maar de moeite waard om te bevestigen: of meerdere bewerkingen die offline zijn gemaakt in volgorde opnieuw moeten worden afgespeeld.
```

**Nadat je de termen krijgt**: stuur de herschreven prompt direct naar `/poteto-mode`, of draai nog een keer `/sharpen`. Termen zoals "concurrent write conflict" en "versiecontrole" sturen de agent richting beproefde patronen in plaats van een ad-hoc patch.

### 4. Leer de code en afwegingen met `/teach`

Draai `/teach` voordat je een onbekende module bewerkt, of wanneer je bewijs wilt dat een voorgestelde fix de grondoorzaak aanpakt. Het draait `/how` (werking) en `/why` (ontwerphistorie) parallel en legt beide uit met stapsgewijze visualisaties:

```text
/teach Leg uit hoe de auth-middleware vandaag sessies valideert en waarom de rechtenlijst niet rechtstreeks in het token is geplaatst.
```

**Wat je vervolgens ziet**: De agent blijft read-only en legt de runtime-flow en eerdere ontwerpafwegingen helder uit, zodat je nieuwe logica in de juiste laag plaatst.

## Stuur in een enkele zin bij wanneer de uitvoering afdrijft

`/poteto-mode` laadt aan het begin van de chat de index van de Principles. Als de uitvoering halverwege de bocht afsnijdt of afdrijft, stuur dan een korte regel die je doel herhaalt of het principe benoemt; de agent meldt vervolgens welke beslissing is gewijzigd:

| Waargenomen afwijking | Antwoord met dit bericht |
| --- | --- |
| De agent begint bestanden te bewerken voordat je om codewijzigingen hebt gevraagd | `Mijn doel op dit moment is alleen het probleem te reproduceren, niet om code te wijzigen. Draai je wijzigingen terug en ga terug naar reproductie.` |
| De agent meldt alleen dat de build is geslaagd, zonder echte runtime-uitvoer | `Pas het principe prove-it-works toe. Plak de echte commando- of endpoint-uitvoer, niet alleen build-logs.` |
| De agent voegt null-checks toe op aanroepplaatsen zonder de grondoorzaak te zoeken | `Pas het principe fix-root-causes toe. Gebruik runtime-bewijs om te lokaliseren waar de fout voor het eerst optreedt en los het bij de bron op.` |
| De agent stopt om bevestiging te vragen bij een kleine, omkeerbare wijziging | `Pas het principe never-block-on-the-human toe. Kies een redelijke optie voor omkeerbare wijzigingen, ga door en rapporteer het resultaat.` |
| De agent stapelt nieuwe code bovenop dode code of speculatieve guards | `Pas het principe subtract-before-you-add toe. Verwijder eerst dode code en overbodige validators en bouw daarna verder op de eenvoudigere basis.` |
| De agent voegt single-caller wrappers of moeilijk traceerbare veranderlijke status toe | `Pas het principe minimize-reader-load toe. Inline doorgeef-wrappers en verklein de scope van veranderlijke status.` |
| De agent behoudt een oude interne API-shim in plaats van aanroepers te migreren | `Pas het principe migrate-callers-then-delete-legacy-apis toe. Migreer alle aanroepers en verwijder de oude API in dezelfde stap.` |

## Waar je verder kunt gaan

- Traceer onbekende codepaden en controleer de impact voor het bewerken in [Onbekende code begrijpen en impact in kaart brengen](02-understand-unfamiliar-code.md).
- Leg interfaces en concurrerende opties vast voordat je codeert in [Eerst contracten en prototypes ontwerpen](03-design-contracts-and-prototypes.md).
- Stem modelbudgetten af, beheers tokenverbruik en los veelvoorkomende setup-problemen op in [Kostenbeheersing, grenzen en troubleshooting](14-cost-boundaries-and-troubleshooting.md).
- Bekijk alle 24 engineering-principes en wanneer elk principe geldt in [Overzicht van de principes](../reference/03-principles-reference.md).
