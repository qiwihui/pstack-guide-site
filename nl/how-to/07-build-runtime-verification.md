---
title: "Herhaalbare runtime-verificatieskills voor je project bouwen"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel II · Dagelijkse ontwikkeling & Verificatie"
chapter: "10"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/07-build-runtime-verification.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/07-build-runtime-verification.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Herhaalbare runtime-verificatieskills voor je project bouwen

Elke keer dat je een nieuw AI-gesprek start, gedraagt de agent zich alsof hij je repository voor het eerst ziet. Hij weet niet hoe hij lokale services moet starten, waar testaccounts vandaan komen of hoe hij echte gebruikerskliks en commando's moet simuleren. Daardoor stopt hij vaak na het draaien van unittests of laat hij weesprocessen achter die lokale poorten bezet houden.

`pstack` biedt hiervoor twee bijbehorende skills. `/create-verification-skill` bouwt rechtstreeks in je repository een projectspecifieke handleiding voor aansturing en bewijsvastlegging als een lokale skill met de naam `/verify-*`. `/maintain-verification-skill` controleert je broncode en draait checks opnieuw op een live instantie nadat bedrijfslogica is gewijzigd, zodat je verificatiedocumentatie in lijn blijft met het daadwerkelijke gedrag.

## Een verificatiehandleiding voor je project genereren met `/create-verification-skill`

Draai `/create-verification-skill` in elke repository waar agents herhaaldelijk webpagina's, HTTP-API's of CLI-tools verifiëren. Een "harness" is hier een scriptbare tool zoals Playwright, `curl` of een pseudo-terminal (PTY) die je applicatie namens een gebruiker aanstuurt.

```text
/create-verification-skill Genereer een lokale verificatieskill voor het ticketbeheerportaal in deze repository. De hoofdinterface is het webbeheerportaal (plus een reeks CLI-importcommando's). De skill moet lokale services starten vanuit een lege datadirectory, het aanmaken van tickets en statusovergangen verifiëren, en screenshots en terminallogs opslaan als bewijs.
```

**Wat je daarna ziet**:

1. **De repository lezen voordat vragen worden gesteld.** De agent controleert opstartscripts, testconfiguraties en documentatie om vijf vragen te beantwoorden: welke interface gebruikers echt aanraken (Surface), hoe de app lokaal wordt gestart (Run), welke tool hem aanstuurt (Drive), welk bewijs moet worden vastgelegd (Observe) en of meerdere instanties naast elkaar kunnen draaien (Isolate). Hij vraagt je alleen wat niet uit de code af te leiden is, zoals ontbrekende lokale inloggegevens of externe sleutels. Als de huidige code niet wil opstarten, lost hij het opstartprobleem op of meldt de blokkade in plaats van stappen te schrijven voor kapotte code.
2. **Een skill genereren voor de volgende onbekende agent.** Het gegenereerde bestand staat op `.cursor/skills/verify-<app>/SKILL.md` (of `.agents/skills/verify-<app>/SKILL.md` in Antigravity) en bevat zes vaste secties:
   - **Launch**: Opstartcommando's vanaf een lege datadirectory naar een volledig gereedstaande toestand, inclusief migraties, seed-data en echte gereedheidssignalen; kortlevende CLI's bouwen eenmalig en openen per run een schone terminalsessie.
   - **Doctor**: Een enkel read-only healthcheck-commando om de draaiende instantie, buildversie, poorteigendom en inlogstatus te verifiëren.
   - **Drive**: Actiestappen op basis van echte knoplabels, ARIA-roles, routepaden of commandprompts in plaats van breekbare schermcoördinaten.
   - **Evidence**: Regels die echte gebruikerspaden vereisen, zowel de acties als de resulterende toestand vastleggen (inclusief weggeschreven bestanden of databaseregels) en aangeven waar het bewijs wordt opgeslagen.
   - **Cleanup**: Stopt alleen processen die door de run zijn gestart en ruimt tijdelijke data op, zonder ooit processen op naam te killen en met behoud van alle bewijsbestanden na het opruimen.
   - **Helpers**: Uitvoerrechten op helperscripts plus gebruiksinstructies in het hoofddocument.
3. **De feature-kaart initialiseren.** De agent maakt `features/README.md` aan als index samen met 3 tot 5 kernfeature-bestanden, elk met vier vaste secties: `Sub-features`, `How to get to it (user POV)`, `Driving it with <harness>` en `Gotchas`. Als ontbrekende seed-data een flow blokkeert, markeert de agent die als gefaald en documenteert hij waarom in `Gotchas` in plaats van checks af te zwakken.
4. **Eén volledige end-to-end-check draaien vóór oplevering.** De agent draait Launch, Doctor, ten minste één feature-aansturing, bewijsvastlegging en Cleanup, en verifieert daarna of het bewijs na het opruimen behouden is gebleven. Als dat bewijs faalt, gebruik de gegenereerde uitvoer dan niet.

## `/verify-*` aanroepen tijdens dagelijkse ontwikkeling

Zodra je verificatiehandleiding is gegenereerd en de proefrun is geslaagd, verwijs je ernaar in `/poteto-mode`-taken bij het bouwen van features of het oplossen van bugs, of roep je het gegenereerde commando rechtstreeks aan (bijvoorbeeld `/verify-order-portal` voor een project met de naam `order-portal`):

```text
/verify-order-portal Verifieer "tickettoewijzing" en "statusovergangen" aan de hand van de feature-kaart, en sla voor-en-na-screenshots plus records van databasewijzigingen op.
```

**Wat je daarna ziet**:

1. De agent draait de `Doctor`-check uit de handleiding en volgt daarna de ingangspunten voor gebruikers en aanstuurcommando's in `features/` voor de gevraagde flows.
2. Als een paginaknop, API-veld of CLI-flag afwijkt van de feature-kaart, stopt hij en rapporteert hij de exacte afwijking of het faalbewijs in plaats van een workaround-pad te gokken.

## Interne CLI's en ops-scripts ontwerpen voor mensen en agents (`build-the-lever`)

Het committen van de verificatieskill is stap één; pas vervolgens het `build-the-lever`-principe toe. Zodra agents sessie na sessie wegwerpscripts blijven schrijven om door de UI te klikken, testdata te seeden of databasetoestand te inspecteren, stop dan met het betalen van die tokenbelasting en commit een kleine control-CLI die `/verify-*` in plaats daarvan aanroept.

Een interne control-CLI die zowel mensen als agents betrouwbaar gebruiken heeft zes eigenschappen:

- **Enkele combineerbare subcommando's**: elk commando verricht echt werk in plaats van tientallen dunne wrappers aan te bieden.
- **`--dry-run` op destructieve acties**: bekijk de impact vooraf voordat je state wist, batches terugdraait of meldingen verstuurt.
- **Geleidelijke feature-ontdekking**: subcommando's tonen gespecialiseerde opties stapsgewijs in plaats van elke flag tegelijk te dumpen.
- **Bruikbare foutmeldingen**: fouten vertellen de aanroeper welke flag hij moet aanpassen of welk voorbereidend commando hij als volgende moet draaien.
- **Uitgebreide `--help`-tekst**: duidelijke flags, randvoorwaarden en minimale uitvoerbare voorbeelden.
- **Machine-leesbare JSON-uitvoer**: een `--json`-flag zodat agents gestructureerde velden schoon parsen in plaats van breekbare regexes te gebruiken.

Maak tijdens het bouwen van die hefboom ook de lokale dev-setup herhaalbaar: neem seed-data, vaste testgebruikers en één commando op dat de omgeving elke keer identiek opzet. Vraag de agent om die direct te bouwen:

```text
/poteto-mode Agents blijven wegwerpscripts schrijven om ticket-fixtures te seeden en overgangstoestanden te inspecteren. Pas build-the-lever toe om een kleine control-CLI toe te voegen (met subcommando's seed, reset en inspect) met ondersteuning voor --help, --json en --dry-run op reset, koppel die aan /verify-order-portal en bewijs live dat het werkt.
```

## Je feature-kaart synchroon houden met `/maintain-verification-skill`

Naarmate bedrijfscode evolueert, raken feature-kaarten en aanstuurscripts verouderd (bekend als doc drift). Draai `/maintain-verification-skill` minstens één keer per dag (idealiter als geplande automatisering) of na grote updates, zodat de agent documentatie afstemt op de broncode en een volledige live verificatie opnieuw draait.

```text
/maintain-verification-skill Controleer de verificatieskill in deze repository, check het nieuwe batch-export-endpoint en de foutmeldingen voor rechten, werk verouderde items in de feature-kaart bij en draai een volledige live pass.
```

**Wat je daarna ziet**:

1. **Strikte bewerkingsgrens: raak nooit applicatiecode aan.** Bewerkingen blijven strikt binnen de directory van de verificatieskill (`SKILL.md`, `features/` en helperscripts). Foute documentatie of verouderde scripts worden hersteld; echte regressies in de app worden gelogd als productdefecten zonder applicatiecode te bewerken of documentatie af te zwakken om ze te verbergen.
2. **Controleer eerst de broncode parallel en draai daarna elke feature live.** Na het controleren van `features/README.md` auditen read-only subagents elk feature-bestand parallel tegen de broncode, waarna de hoofdagent **elke feature** live aanstuurt en al het bewijs intact en zonder achtergebleven processen achterlaat.
3. **Slechts drie heldere uitkomsten:** `clean` (volledige dekking zonder bewerkingen en zonder PR), `changed` (één PR met alleen live geverifieerde doc- of scriptfixes), of `blocked` (benoemt het ontbrekende recht, de ontbrekende omgevingsvariabele of externe afhankelijkheid zonder PR).

## Veelgemaakte fouten en hoe je ze corrigeert

| Wat je ziet | Wat er misging | Antwoord met dit bericht |
| --- | --- | --- |
| De agent stopt na het schrijven van documentatie zonder live run-bewijs | Hij leverde een ongetest concept op | `Volg stap 4 van create-verification-skill: draai een volledige run van Launch, Doctor, Drive, bewijsvastlegging en Cleanup, en bevestig dat de bewijsbestanden na het opruimen behouden blijven.` |
| Tijdens onderhoud bewerkt hij applicatiecode of verwijdert falende stappen | Hij overschreed de bewerkingsgrens van de verificatiedirectory | `Onderhoud mag geen applicatiecode aanpassen of acceptatiepaden afzwakken. Log een productregressie apart als productdefect en pas alleen documentatie of scripts binnen de verify-directory aan.` |
| Twee instanties botsen en verstoren lokale state | Isolatiechecks blokkeerden het aansturen van een gedeelde instantie niet | `Deze app ondersteunt geen parallelle instanties. Werk Doctor en de isolatieregels in SKILL.md bij zodat het hergebruiken van een draaiende gedeelde instantie expliciet wordt geweigerd.` |

## Hoe nu verder

- Zet je nieuwe `/verify-*`-commando direct in bij het dagelijks debuggen in [Bugs onderzoeken en oplossen met `/poteto-mode`](04-investigate-and-fix-bugs.md).
- Ga voor concurrency-races en state-machine-randgevallen die live runs zelden raken door naar [Concurrency- en state-machine-bugs afvangen met formele verificatie en statecharts](08-formal-verification-and-statecharts.md).
- Lees voor het standaardiseren van teamregels en het verpakken van meer repository-skills [Teamstandaarden, TypeScript-regels en custom skills vastleggen](13-team-standards-and-custom-skills.md).
- Bekijk om te zien waarom betrouwbare verificatie vóór het opschalen van parallelle agents moet komen [Waarom verificatie voorafgaat aan schaalvergroting](../explanation/01-why-verification-precedes-scale.md).
