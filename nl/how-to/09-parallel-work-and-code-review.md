---
title: "Parallel ontwikkelen en code review vanuit meerdere invalshoeken"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel III · Parallel werken, Oplevering & Teamstandaarden"
chapter: "12"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/09-parallel-work-and-code-review.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/09-parallel-work-and-code-review.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Parallel ontwikkelen en code review vanuit meerdere invalshoeken

Wanneer één enkele AI code schrijft langs één gedachtelijn, kiest deze bij de eerste stap vaak de verkeerde structuur of lost een directe fout op terwijl neveneffecten verderop over het hoofd worden gezien. Door het werk te verdelen over onafhankelijke agents die parallel draaien, komen blinde vlekken in het ontwerp eerder aan het licht.

Deze gids richt zich op parallel ontwerpen en pre-release review op je eigen branch, en behandelt zes `pstack`-tools. Gebruik `/arena` om concurrerende implementaties tegen elkaar uit te spelen en de beste onderdelen samen te voegen, `/swarm` om batchcontroles parallel uit te voeren en `/interrogate` voor een adversariële review die uitsluitend op bewijs steunt. Gebruik `/blast-radius` om verborgen impactgrenzen te verifiëren, `/no-comments` met `comment-sicko` om comments te verwijderen die slechte code maskeren, en `/typescript-best-practices` om typeconstraints aan te scherpen. Zie voor het reviewen van een PR van een teamgenoot of het afhandelen van externe reviewthreads [Review PR's van teamgenoten en handel menselijke reviewthreads af](./10-review-others-prs-and-threads.md).

## Scenario 1: Concurrerende implementaties uitspelen en het beste samenvoegen (`/arena`)

Wanneer een module geen enkele standaardoplossing kent, zoals het refactoren van authenticatiemiddleware of het ontwerpen van een job-retry-wachtrij, biedt `/arena` een veiliger pad dan één enkele generatieronde. De tool stelt eerst een **rubric** op: een kleine set acceptatiecriteria die objectief te scoren zijn. Meerdere modellen implementeren de wijziging vervolgens onafhankelijk in geïsoleerde workspaces, en een cross-model judge beoordeelt elke kandidaat aan de hand van die rubric. Tot slot kiest de leidende agent de helderste base branch en neemt sterke ideeën van de andere kandidaten handmatig over.

```text
/arena Ontwerp een idempotency-validatielaag voor de order-refund-flow. Deze moet gelijktijdige deduplicatie en out-of-order betaalcallbacks ondersteunen, en opzichzelfstaande unit tests bevatten. Elke kandidaat moet eerst zijn ontwerpafwegingen benoemen, en vervolgens scoren en samenvoegen op basis van uitbreidbaarheid en duidelijke grenzen.
```

**Wat je vervolgens ziet**:

1. **Rubric vastleggen en workspaces isoleren**: De agent somt 3 tot 6 scoorbare criteria op en volgt `separate-before-serializing-shared-state`, waarbij elke kandidaat zijn eigen Git-worktree of outputdirectory krijgt zodat bewerkingen geen gedeelde state overschrijven.
2. **Parallel implementeren en kruislings scoren**: Kandidaat-agents starten tegelijkertijd en leggen vast welke alternatieve benaderingen zij hebben afgewezen. Zodra ze klaar zijn, scoren read-only judge-agents elk criterium op de rubric en bevelen een base branch aan.
3. **De beste delen overnemen en verifiëren**: De leidende agent leest elke branch, kiest de best onderhoudbare branch en kopieert handmatig een of twee sterke ideeën uit de andere kandidaten daarheen. Als kandidaten het grotendeels eens zijn, neemt de agent de consensus direct over. Wijken ze te ver uiteen, dan scherpt de agent de eisen aan en start opnieuw. Hij sluit af door tests te draaien op de uiteindelijke code.

## Scenario 2: Dekking opsplitsen en batchtaken parallel draaien (`/swarm`)

`/arena` beantwoordt wie één taak het beste schrijft. `/swarm` pakt situaties aan waarin veel vergelijkbare controles of onafhankelijke subtaken in één enkele thread te lang duren. Je kunt het werk opsplitsen in niet-overlappende shards, bijvoorbeeld gegroepeerd per directory of endpoint, of meerdere agents laten racen onder een vooraf vastgelegde selectieregel zoals `first pass`, `rank all` of `best-of`.

Gelijktijdige uitvoering volgt eveneens `separate-before-serializing-shared-state`. Geef elke worker een eigen bestand, branch of resultaatdirectory en voeg pas samen bij het uitlezen van de outputs. Serialiseer toegang structureel met een lockfile, één enkele writer of sequentiële fases alleen wanneer één gedeeld schrijfdoel een echte invariant is, en vertrouw nooit alleen op prompt-instructies.

```text
/swarm Controleer of alle 12 admin-endpoints onder src/api/ op commit 8f3a21c admin-rolvalidatie en paginatielimieten afdwingen. Splits het werk parallel op in 4 module-shards en voeg voor elk gevonden defect een reproductiecommando en response toe.
```

**Wat je vervolgens ziet**:

1. **Scope en commit-anker vastleggen**: De agent legt voltooiingsvoorwaarden en groeperingsregels vast. Wanneer een taak verificatie of prestatiemeting omvat, legt de prompt de exacte Git-commit-SHA en steekproefregels vast.
2. **Onafhankelijk rapporteren**: Elke subagent retourneert uitsluitend een `PASS`-, `ISSUES`- of `BLOCKED`-status met runtime-bewijs. Wanneer problemen worden gevonden, somt deze elk aantoonbaar defect op.
3. **Aggregeren tot een overzichtstabel**: Elk resultaat waarin de commit-SHA of het meetbereik ontbreekt, wordt teruggestuurd voor een nieuwe run. Ontbreken die gegevens nog steeds, dan noteert de leidende agent het als een controlegat in plaats van geslaagd, en levert vervolgens een overzichtstabel en een eenregelige issuelijst.

## Scenario 3: Adversariële bugjacht en impactanalyse (`/interrogate` en `/blast-radius`)

Vóór het mergen van een PR verbergt code die "er goed uitziet" vaak subtiele defecten. `pstack` splitst grondige pre-release zelfreview op in twee stappen:

- **`/interrogate` (adversariële review)**: De agent herformuleert eerst de intentie van de wijziging met `/in-your-own-words` en kopieert vervolgens branch-diffs en niet-gecommitte wijzigingen naar aparte worktrees. Review-agents moeten echte tests of reproductiescripts draaien om te bewijzen dat een defect het beoogde gedrag breekt. Stijlhaarkloverijen en niet-geverifieerde gissingen worden geschrapt.
- **`/blast-radius` (impactanalyse)**: Deze controle speurt naar breuken die `grep` niet kan vinden, zoals intern dependency-gedrag onder vastgepinde versies, async microtask- en component-unmount-timing, databasevelden, JSON-wireformats of lees- en schrijfacties over taalgrenzen heen. De analyse identificeert het ene kritieke feit dat de wijziging veilig houdt en draait een script tegen echte code om dat te verifiëren.

```text
/interrogate Review de wijzigingen aan de betaalcallback op de huidige branch ten opzichte van main, en behoud alleen defecten die door een echt commando zijn gereproduceerd. Draai daarna /blast-radius om te verifiëren of serialisatieformaten en async retries invloed hebben op downstream reconciliatietaken.
```

**Wat je vervolgens ziet**:

1. **Alleen gereproduceerd bewijs behouden**: `/interrogate` draait elk reproductiecommando opnieuw, behoudt alleen reproduceerbare bevindingen die de intentie schenden, voegt bevindingen met dezelfde grondoorzaak samen en meldt hoeveel gissingen zijn geschrapt. Breekt er niets, dan rapporteert het geen geverifieerde bevindingen en blijft de code onaangeroerd.
2. **Verbale garanties vervangen door live controles**: `/blast-radius` geeft aan hoever het kritieke veiligheidsfeit is bewezen (van een mondelinge claim of bestandsregel tot het draaien van een script of reproduceren in de live app), scheidt bevestigde risico's van vrijgegeven controles en voegt het goedkoopste pre-merge regressiescript toe. Bij brede wijzigingen draait het `/arena` over meerdere modellen.

## Scenario 4: Ruiscomments verwijderen en TypeScript-types aanscherpen

Door AI gegenereerde code laat vaak procesvertelling, uitgecommente dode code of `eslint-disable`- en `@ts-ignore`-directives achter die echte fouten verbergen. Wanneer je `/no-comments` draait, scant de `comment-sicko`-subagent de gewijzigde bestanden of de diff tegen `main` en staat slechts vijf commentcategorieën toe: licentieheaders, externe dependency-eigenaardigheden die via `/why` of omliggende context zijn bevestigd, `// prettier-ignore` of pure opmaakdirectives, doc-comments van publieke API's en links naar issues of RFC's. Al het andere wordt verwijderd en slechte workaround-code wordt gemarkeerd als `MUST KILL`.

De leidende agent beoordeelt het rapport en blokkeert bewerkingen buiten de scope. Als een structurele refactor nodig is, roept hij eerst `/architect` aan en lost de grondoorzaak op. Zodra hij een "niet verwijderen"-constraintcomment tegenkomt, stelt hij voor de regel eerst vast te leggen in types, tests of CI, en verwijdert de comment pas nadat je bevestigt dat de code is geland.

Combineer dit voor `.ts`- en `.tsx`-bestanden met `/typescript-best-practices` om fouten al tijdens het compileren af te vangen:

- **Discriminated unions**: Onderscheid toestanden met een `kind`-tag en voeg `const _exhaustive: never = x;` toe in de `default`-branch van `switch` zodat ontbrekende cases de compilatie laten falen.
- **Validatie aan de rand**: Behandel externe invoer als `unknown` en parseer deze bij het toegangspunt met een schemabibliotheek (zoals `z.infer`) naar domeintypes of branded types, terwijl `any`, `Record<string, unknown>` en `as`-casts buiten de binnenste modules blijven.
- **Geldige vormen en echte tests**: Gebruik `[T, ...T[]]` voor niet-lege arrays, geef de voorkeur aan objectparameters buiten hot paths, en vervang zware mocking en `console.log` door echte tests en gestructureerde logs. Zie voor alle 16 TypeScript-regels [Gespecialiseerde referentie, cross-host setup en begrippenlijst](../reference/04-specialized-reference-and-glossary.md).

```text
/no-comments Controleer de nieuw toegevoegde comments en lint-onderdrukkingen op deze branch. Audit na de opschoning de typedefinities in src/billing/ met /typescript-best-practices om any en onnodige as-casts te verwijderen.
```

**Wat je vervolgens ziet**:

1. **Ruis opruimen vóór het oplossen van grondoorzaken**: `comment-sicko` verwijdert uitsluitend ruiscomments en markeert `MUST KILL`-workarounds zonder businesslogica aan te passen. De leidende agent beoordeelt het rapport, past minimale fixes op de grondoorzaak toe en vat verwijderde regels, herstelde onderdelen en vast te leggen constraints samen.
2. **Strakkere types zonder gedragsafwijking**: Toegangspunten parseren externe invoer schoon, misleidende type guards verdwijnen en echte tests bevestigen dat gedrag ongewijzigd blijft.

## Veelvoorkomende valkuilen en bijstuurzinnen

| Wat je ziet | Wat het werkelijk betekent | Antwoord hiermee |
| --- | --- | --- |
| `/interrogate` meldt naamgevingshaarkloverijen en hypothetische risico's | De review is afgedwaald naar meningen zonder commando's te draaien | `Volg de interrogate-regels en schrap elk punt zonder een echt commando en falende output.` |
| `/blast-radius` somt alleen aanroepers en mondelinge geruststellingen op | Er is alleen grep gedraaid en het verborgen veiligheidsfeit is nooit getest | `Benoem het ene veiligheidsfeit waarop deze wijziging steunt, en draai een script tegen echte code om dat te bewijzen.` |
| `/no-comments` verwijdert een comment en voegt een extra `if`-nullcheck toe | Een lokale patch heeft de door `MUST KILL` gemarkeerde grondoorzaak gemaskeerd | `Voeg geen defensieve nullchecks of workarounds toe. Los de door comment-sicko gemarkeerde grondoorzaak op of refactor deze.` |

## Waar je hierna naartoe gaat

- Inkomende PR's reviewen, performanceclaims toetsen en reageren op reviewthreads: [Review PR's van teamgenoten en handel menselijke reviewthreads af](./10-review-others-prs-and-threads.md)
- Een PR openen, CI in de gaten houden en veilig mergen na zelfreview: [Verstuur PR's, houd CI in de gaten en merge veilig](./11-pr-shipping-and-babysit.md)
- Alle 16 TypeScript-regels volledig opzoeken: [Gespecialiseerde referentie, cross-host setup en begrippenlijst](../reference/04-specialized-reference-and-glossary.md)
