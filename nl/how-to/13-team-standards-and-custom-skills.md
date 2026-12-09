---
title: "Teamstandaarden en custom skills"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel III · Parallel werken, Oplevering & Teamstandaarden"
chapter: "16"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/13-team-standards-and-custom-skills.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/13-team-standards-and-custom-skills.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Teamstandaarden en custom skills

Een AI in de chat corrigeren beschermt alleen het huidige gesprek; een nieuwe sessie maakt dezelfde fout opnieuw. Een nieuwe agent kijkt naar de bestanden die hij opent en kopieert nabijgelegen patronen, waardoor lange promptregels snel verwateren.

Deze handleiding laat zien hoe je herhaalde fouten uit je repository weert met `/correct`, opgeblazen agent-gerichte documentatie top-down doorlicht en snoeit met `/no-prose`, sessielessen omzet in skill-updates met `/reflect`, custom skills bouwt en blind test met `/automate-me`, `authoring-a-skill` en `eval`, en documentatie scherp houdt met `/technical-writing`, `/unslop` en `/bro`. Voor het opzetten van een webhook-knoppenpagina via Tailscale met `/make-bot-ui`, zie [Gespecialiseerde referentie en woordenlijst](../reference/04-specialized-reference-and-glossary.md).

## Weer herhaalde fouten uit de repo met `/correct`

Zodra dezelfde fout twee keer voorkomt in een repository, draai je `/correct` om de repository zelf te fixen. Het commando scant recente commits, reverts, PR-reviewopmerkingen en workaround-opmerkingen om fouten te groeperen, en past vervolgens de sterkste passende vangraillaag toe:

1. **Architectuurisolatie**: Houd één eigenaar per state en één toegangspad per taak, verberg interne modules zodat foutieve imports falen, voeg handmatige synclijsten samen en verwijder legacy-patronen en dode code.
2. **Types en statische checks**: Zorg dat ongeldige states niet compileren. Als foute code toch compileert, voeg dan een lint-regel of CI-check toe waarvan de foutmelding precies het bestand of de functie noemt die je wel moet gebruiken. Dwing dit bij legacy-repo's eerst af op nieuwe wijzigingen.
3. **Gedragstests**: Repareer of verwijder tests die nog steeds slagen wanneer het echte gedrag stukgaat.
4. **Documentatie en regeltabel**: Leg alleen conventies vast die menselijk oordeel vereisen, houd een tabel bij van regels naar handhaving en verwijder een regel zodra de codestructuur de fout onmogelijk maakt.

```text
/correct Recente PR's blijven de order-state-machine omzeilen en werken databasevelden rechtstreeks bij, waardoor callbacks worden overgeslagen. Audit de commitgeschiedenis en reviewopmerkingen op terugkerende fouten, blokkeer ze eerst met modulegrenzen en lint, en bewijs dat de nieuwe check fouten uit het verleden opvangt.
```

**Wat je vervolgens ziet**:

1. De agent presenteert bewijs per foutcategorie, legt de gekozen laag uit en waarom hogere lagen zijn overgeslagen, commit fixes per categorie en bewijst dat hetzelfde lokale en CI-commando historische fouten opvangt.
2. Elke noodzakelijke uitzondering wordt inline geannoteerd met een reden, vervaldatum en goedkeurder.

## Licht opgeblazen agent-documentatie door en snoei met `/no-prose`

`/correct` en `/no-prose` werken vanuit tegengestelde richtingen: `/correct` legt repository-vangrails bottom-up vast op basis van terugkerende agent-fouten, terwijl `/no-prose` (standaard met `disable-model-invocation: true`) ongestructureerde agent-gerichte Markdown binnen de scope (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/**`, `.cursor/skills/**` en architectuurdocumentatie) top-down doorlicht in vier stappen:

1. **Inventariseer en classificeer**: Leg bij audits over meerdere bestanden de bestandsgrootte in bytes per bestand en het totaal aantal bytes vast, en classificeer elke afzonderlijke bewering als "herhaalt code of types", "mechanisch afdwingbaar" of "onherleidbaar beoordelingspunt".
2. **Dwing eerst af en verwijder overbodige tekst**: Pas `principle-encode-lessons-in-structure` toe om tekst te schrappen die al door code, types of linters wordt afgedekt. Zet afdwingbare regels om in types, lints waarvan de foutmelding het alternatief noemt, of tests, controleer of elke nieuwe check echte overtredingen opvangt en verwijder de vervangen tekst volledig (bewaar nooit dubbele tekst naast checks en verwijder nooit speculatief runtime- of beveiligingsvangrails). Verklein altijd-actieve rootbestanden. Als er geen proza overblijft, of alleen beknopte niet-codeerbare operationele en beleidsvangrails, stop dan zonder een overbodige ablatie te draaien.
3. **Draai een geblindeerde ablatie met drie armen**: Wanneer overgebleven tekst nog onderbouwing vereist, volg je `eval` om 1 of 2 echte taken te kiezen met objectieve rubrics en geautomatiseerde probe-tests, registreer je de snoeidrempel vooraf en draai je 3 geïsoleerde replicaties per arm op schone commits (A: volledige instructies en skills, B: alleen domeininstructies, C: minimale root-instructies zonder skills of extra docs). Controleer ruwe transcripten op daadwerkelijk geopende bestanden en lekken tussen runs, en draai probe-tests plus cross-vendor blinde beoordeling uitsluitend op geschoonde diffs en artifacts.
4. **Snoei volgens de regel en codeer faalwijzen**: Vat medianen, spreidingen, slagingspercentages van probes en byte-verschillen over A/B/C samen, verwijder tekst die de drempel niet haalt en zet terugkerende faalwijzen over replicaties om in tests, types of lints in plaats van meer tekst te schrijven.

```text
/no-prose Audit AGENTS.md in de root en .cursor/rules/ in deze repo, zet controleerbare conventies om in lints of tests, verwijder dubbele tekst en draai vervolgens een geblindeerde ablatie met drie armen op de overgebleven tekst.
```

## Zet sessielessen om in skill-aanpassingen met `/reflect`

`/correct` werkt je productrepo bij; `/reflect` werkt skills bij. Draai `/reflect` voordat je een sessie afsluit, zodat het transcript wordt doorzocht op correcties die jij hebt gemaakt, CLI-eigenaardigheden die de agent ontdekte, repo-context die je moest uitschrijven, gemiste live checks en skills die niet zijn getriggerd.

Het bewaart alleen lessen die zes maanden later nog gelden, toekomstig gedrag veranderen en horen bij skills die in de sessie zijn gebruikt, en stript commit-SHA's, versienummers en checks die beter door een linter worden afgehandeld. Wanneer een skill had moeten triggeren maar dat miste, scherpt het de `description` van de skill aan.

```text
/reflect Bekijk de testcommando's die ik heb gecorrigeerd en de checks die in deze sessie zijn overgeslagen, en stel duurzame wijzigingen op voor de bijbehorende skills.
```

**Wat je vervolgens ziet**:

1. De agent presenteert drie lijsten (**voorgestelde wijzigingen**, **afgewezen punten** en **kandidaten voor automatisering**) en wacht op jouw goedkeuring voordat hij bestanden bewerkt.
2. Read-only plugin-caches worden nooit rechtstreeks aangepast. In plaats daarvan kopieert de agent de skill naar `.cursor/skills/<skill>/` of `~/.cursor/skills/<skill>/` (`.agents/skills/` of `~/.gemini/config/skills/` in Antigravity) om de kopie te bewerken, en pusht of opent nooit automatisch een PR.

## Bouw custom workflow-skills en test ze blind (`eval`)

### Genereer een persoonlijke mode-skill en schrijf taak-skills

Om agents consequent jouw antwoordstijl, verificatielat en PR-gewoonten te laten volgen, draai je `/automate-me`. Het controleert op een bestaande persoonlijke `-mode`-skill (en doorzoekt bij het bijwerken alleen de geschiedenis sinds de laatste wijziging), start parallelle subagents over segmenten van workspace-transcripten, behoudt patronen die over meerdere segmenten bevestigd worden en vult gaten op met meerkeuzevragen. Daarna roept het `/create-skill` aan om `<handle>-mode` te genereren (standaard met `disable-model-invocation: true`), draait `/unslop` en opent een PR vanuit een schone worktree.

```text
/automate-me Scan mijn chats in deze workspace van de afgelopen drie weken en zet mijn terugkerende gewoonten voor verificatie, PR-omvang en beknopte antwoorden om in een persoonlijke mode-skill. Toon me het concept voordat je een PR opent.
```

Om een enkelvoudige taak-skill te schrijven of bij te werken, laat je die via `/poteto-mode` lopen zodat het Playbook `authoring-a-skill` draait. Dit valideert `name`, `description` en padverwijzingen, schrapt tekst die geen beslissingen verandert, verwijst naar verwante skills via hun pad in plaats van ze te kopiëren, voegt testcases toe voor structurele skills en levert op via `opening-a-pr`.

```text
/poteto-mode Schrijf een project-skill voor het controleren van backward compatibility van databasemigraties voor een release. Volg authoring-a-skill om triggers, paden en voorbeelden te valideren, en bereid de skill voor in een geïsoleerde worktree.
```

### Test skill-wijzigingen blind met `eval`

Een model rechtstreeks vragen of een nieuwe skill beter is, levert vertekende antwoorden op omdat het de regelnamen spiegelt. Laat `/poteto-mode` het op de wijziging geschaalde Playbook `eval` draaien (sla volledige evals over bij mechanische fixes en gebruik alleen controles die de merge-beslissing kunnen veranderen):

1. **Registreer vooraf en ontwerp controles**: Bevries varianten, taken, beoordelingschecks, exclusieregels en promotiedrempels voordat je draait. Koppel elke variant aan een ongewijzigde controlearm op identieke `(task, model)`-cellen, voeg een negatieve controletaak toe wanneer wijzigingen risico geven op over-triggering of ballast, en draai minimal-subset- of leave-one-out-ablaties bij meerdelige wijzigingen. Definieer eerst deterministische gedragschecks en houd een privé-rubric met 3 tot 6 criteria aan voor uitsluitend subjectieve dimensies.
2. **Schoon omgevingen op en draai een baseline-pilot**: Zet geïsoleerde werkmappen en organische gebruikersprompts klaar (noem nooit `eval`, `test`, `judge`, `experiment`, `rubric`, `score`, `compare`, `benchmark`, `candidate` of `arena`, en vraag workers nooit om zelf skills te rapporteren). Draai eerst één baseline-pilot voordat je opschaalt om plafond- of vloereffecten uit te sluiten.
3. **Draai parallelle replicaties met op bias gecontroleerde blinde beoordeling**: Draai meerdere modellen parallel via `/arena`, met `k >= 2` onafhankelijke pogingen wanneer stochastische variantie het eindoordeel kan doen kantelen (rapporteer de spreiding of `pass^k`, en markeer verschillen binnen de ruis als onbeslist). Draai eerst deterministische checks (sla de beoordelaar over als die de uitkomst beslechten); gebruik anders een geblindeerde cross-vendor beoordelaar, wissel de A/B-volgorde om over twee rondes bij paarsgewijze vergelijkingen (tel omkeringen als gelijkspel) en controleer op breedsprakigheidsbias.
4. **Audit transcripten en bekijk geblindeerde paren**: Lees `agent-transcripts/` van de actieve workspace rechtstreeks (glob nooit over `~/.cursor/projects/*/`) om te bevestigen dat de testarm de variant heeft geopend en de controlearmen nul contaminatie hadden. Wanneer uitval of niet-naleving voorkomt, rapporteer dan intention-to-treat-totalen vóór per-protocol-segmenten. Voor proza of beoordelingskwaliteit bedoeld voor mensen geef je geblindeerde baseline-versus-variant-paren uit en lees je ze handmatig door om te promoveren, in te korten of af te wijzen.

## Houd documentatie scherp met `/technical-writing`, `/unslop` en `/bro`

- **`/technical-writing`**: Licht documentatie en RFC's door over vier lagen. Kies één Diátaxis-modus (tutorial, how-to, reference of explanation) zonder te mengen, schrijf procedures met "je" en de bedrijvende vorm (nooit "simpelweg", "eenvoudig" of "snel"), zet voorwaarden vóór acties, houd één instructie per zin aan en haal het resultaat door `/unslop`.
- **`/unslop`**: Verwijdert AI-opvulling, lege bijvoeglijke naamwoorden, gedachtestreepjes, decoratieve emoji's en abstract jargon, en vervangt vage termen door concrete mechanismen of getallen.
- **`/bro`**: Wanneer het laatste antwoord van een agent bedolven is onder jargon, typ je `/bro` om direct een kortere herformulering in gewone taal te krijgen.

```text
/technical-writing Audit docs/release.md, verwijder gemengde achtergrondtekst, herschrijf stappen als directe opdrachten en controleer elk bestandspad.
```

```text
/unslop Verwijder AI-opvulling, gedachtestreepjes en abstracte metaforen uit dit concept-postmortem, met behoud van concrete feiten en getallen.
```

```text
/bro
```

## Hoe nu verder

- Begrijp lazy loading, cross-host-adapters en het ontwerp van codebase-geheugen: [Architectuur, adapters en veilige automatisering](../explanation/02-architecture-and-safe-automation.md)
- Leer over kostengrenzen, wanneer je uit `/poteto-mode` stapt en veelgestelde vragen voor troubleshooting: [Kostenbeheersing, grenzen en troubleshooting](./14-cost-boundaries-and-troubleshooting.md)
- Zoek de Tailscale-koppeling van `/make-bot-ui`, de 16 TypeScript-regels en de woordenlijst op: [Gespecialiseerde referentie en woordenlijst](../reference/04-specialized-reference-and-glossary.md)
