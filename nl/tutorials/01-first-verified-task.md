---
title: "Quickstart: installeren, configureren en je eerste geverifieerde taak uitvoeren"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel I · Installatie & Kernprincipes"
chapter: "01"
canonical_html: "https://pstack.qiwihui.com/nl/tutorials/01-first-verified-task.html"
markdown_url: "https://pstack.qiwihui.com/nl/tutorials/01-first-verified-task.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Quickstart: installeren, configureren en je eerste geverifieerde taak uitvoeren

Wanneer je voor het eerst AI gebruikt om code te schrijven, past het vaak een bestand aan en verklaart het werk voor voltooid. Soms controleert het alleen of de code compileert, terwijl het endpoint bij echte requests alsnog faalt. `pstack` dwingt een standaardworkflow af die eerst datastructuren vastlegt, wijzigingen minimaal houdt en de code verifieert in een draaiende omgeving. Deze tutorial leidt je door drie taken: de plugin installeren, modelbudgetten configureren met `/setup-pstack` en je eerste geverifieerde API-taak uitvoeren met `/poteto-mode`.

## Stap 1: installeer de `pstack`-plugin

Kies de installatiestappen voor jouw hosttool. Wil je ook tools voor opschoning en terminal- of UI-aansturing (`/deslop`, `control-cli`, `control-ui`), dan kun je na afloop de aanvullende plugin `cursor-team-kit` installeren.

- **Cursor**: Typ `/add-plugin pstack` in het chatveld en druk op Enter om te installeren.
- **Claude Code**: Voer deze twee commando's in deze volgorde uit om de marketplace toe te voegen en de plugin te installeren:

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

In Claude Code krijgen plugin-commando's een prefix. Gebruik `/pstack:setup-pstack` in plaats van `/setup-pstack`, en `/pstack:poteto-mode` in plaats van `/poteto-mode`. Daarnaast schakelt Claude Code automatische updates voor externe marketplaces standaard uit. Voer `/plugin` uit, open het tabblad **marketplaces**, selecteer `cursor-plugins` en zet **enable auto-update** aan. Je kunt ook handmatig updaten met `claude plugin update pstack@cursor-plugins`.

- **Antigravity**: De plugin staat in de globale directory `~/.gemini/config/plugins/pstack` of in de werkruimtedirectory `.agents/plugins/pstack`. Na installatie heb je geen prefix nodig. Typ `/setup-pstack` of `/poteto-mode` rechtstreeks in de chat.

## Stap 2: voer `/setup-pstack` uit om modellen en reasoning-budgetten te configureren

Nadat je de plugin hebt geïnstalleerd, voer je `/setup-pstack` in de chat in (of `/pstack:setup-pstack` in Claude Code). Dit commando detecteert welke modellen beschikbaar zijn in je sessie en schrijft een globaal regelbestand weg dat elke engineering-rol koppelt aan een modeltier.

De configuratie draait om twee concepten: **reasoning-budgetten** en **roltoewijzingen**:

- **Reasoning-budget**: Dit bepaalt hoeveel redeneerstappen een model zet voordat het code of conclusies teruggeeft. Hogere budgetten leveren stabielere beslissingen op, maar duren langer en verbruiken meer tokens. `/setup-pstack` biedt drie niveaus: `large` (komt overeen met `xhigh` reasoning, gelijk aan de ingebouwde standaard), `medium` (zakt één niveau naar `high`) en `small` (zakt twee niveaus naar `medium`). Begin bij je eerste run met `large` of `medium`.
- **Roltoewijzingen**: `pstack` gebruikt niet voor elke taak dezelfde instelling. Het verdeelt het werk over vier rolgroepen: uitvoeringsrollen die code schrijven en bugs oplossen (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`), `judgment and prose` voor uitleg en beslissingen, `swarm workers` voor batchgewijze mechanische aanpassingen of controles, en reviewpanels waarin meerdere modellen uitkomsten vergelijken of auditen (`arena runners`, `arena cross-judge pool`, `interrogate reviewers`).

Configuratiepaden en syntax verschillen per hosttool. Cursor schrijft `~/.cursor/rules/pstack-models.mdc` met `alwaysApply: true`, waarbij expliciete modelnamen of `inherit-parent` of `auto` worden gebruikt om je actieve chatmodel te volgen. Claude Code schrijft `~/.claude/rules/pstack-models.md`. Antigravity schrijft `~/.gemini/config/rules/pstack-models.md` met een `trigger: always_on`-header, en gebruikt vier tierwaarden: `inherit`, `pro`, `flash` en `flash_lite`.

**Wat je vervolgens ziet**:

1. De agent scant je omgeving op beschikbare modelnamen of tiers en signaleert verouderde velden als er al een ouder regelbestand bestaat.
2. Hij vraagt je in een dialoogvenster of in tekst om je reasoning-budget (`large`, `medium` of `small`) en of de standaard-rolkoppeling gegenereerd moet worden.
3. Nadat je bevestigt, schrijft hij het globale regelbestand weg, dat in elk nieuw gesprek actief wordt. Je kunt `/setup-pstack` op elk moment opnieuw uitvoeren om het bij te werken.
4. Aan het einde kan hij vragen of je een verificatie-Skill voor de huidige repository wilt genereren met `/create-verification-skill` of `/create-formal-verification-skill`. Sla deze stap bij je eerste run over en voeg dit later toe zodra je eerste taak is geslaagd.

## Stap 3: voer je eerste geverifieerde taak uit met `/poteto-mode`

Nu je modellen zijn geconfigureerd, kun je starten met je eerste echte ontwikkeltaak. Typ `/` in het chatveld, kies `/poteto-mode` en schrijf je verzoek er direct achter. In Cursor druk je op `Option+Enter` op Mac of `Alt+Enter` op Windows om `/poteto-mode` vast te zetten voor het hele gespreksvenster. Drukken op `Enter` past het alleen toe op dat ene bericht.

De onderstaande prompt beschrijft een kleine backend-API-taak voor je eerste run. Deze verplicht de agent om na het aanpassen de lokale server te starten en zowel geldige als ongeldige requests te testen met `curl`:

```text
/poteto-mode Voeg de queryparameter overdue=true toe aan het lokale taakservice-endpoint GET /api/tasks. Geef alleen onvoltooide taken terug waarvan de vervaltijd vóór de huidige tijd ligt, en geef 400 terug als overdue een ongeldige waarde krijgt. Bevestig eerst de datastructuren, voeg gedragstests toe, start daarna de lokale server, voer curl uit tegen zowel een geldig verzoek als een 400-foutgeval en plak de daadwerkelijke output.
```

**Wat je vervolgens ziet**:

1. **Herformuleer het doel en stel een checklist op.** De agent begint niet meteen bestanden aan te passen. Hij bevestigt je doel en de kleinst benodigde scope in een of twee zinnen, koppelt het `feature` Playbook en somt de uitvoeringsstappen op.
2. **Leg eerst structuren en grenscontroles vast.** Volgens `foundational-thinking` specificeert de agent eerst de datastructuren voor de queryparameter en de filtervelden van de taak voordat hij code schrijft. Volgens `boundary-discipline` valideert hij `overdue` aan de endpointgrens en geeft bij ongeldige waarden direct 400 terug in plaats van foute invoer dieper in de interne logica door te geven.
3. **Doe minimale aanpassingen en schrijf gedragstests.** Onder `laziness-protocol` houdt de agent de wijzigingen klein en laat hij niet-gerelateerde refactoring achterwege. Onder `test-behavior-not-implementation` voegt hij endpoint-gedragstests toe voor drie externe uitkomsten: verlopen onvoltooide taken worden teruggegeven, voltooide of niet-verlopen taken worden weggefilterd en ongeldige parameters geven 400 terug.
4. **Draai de server voor live bewijs.** Onder `prove-it-works` mag de agent niet afsluiten met alleen de melding dat tests of compilatie zijn geslaagd. Hij start de lokale server, voert `curl` uit met zowel geldige als ongeldige invoer en plakt de daadwerkelijke HTTP-statuscodes en JSON-payloads in zijn antwoord.

## Stap 4: controleer de output en gebruiksgrenzen

Wanneer het eindantwoord binnenkomt, controleer je drie punten om te bevestigen dat het resultaat aan de norm voldoet:

- **Bewijs van live uitvoering is opgenomen.** Het antwoord toont testoutput die na de laatste wijziging is gedraaid, plus ruwe `curl`-responses voor zowel de geldige query als het 400-foutgeval.
- **De diff blijft binnen de scope.** Voer `git diff` uit en controleer of de wijzigingen alleen de bestanden voor de `overdue`-query en de bijbehorende tests raken, zonder extra compatibiliteits-shims of niet-gerelateerde opmerkingen.
- **Toegepaste principes zijn expliciet.** `/poteto-mode` benoemt de principes die de run hebben gestuurd en legt uit welke beslissing elk principe heeft veranderd, zodat je ziet of er een verificatiestap is overgeslagen.

Houd één grens in gedachten wanneer je met `pstack` begint: `/poteto-mode` start subagents op en dwingt volledige verificatie-gates af, waardoor het meer tokens verbruikt dan een normale chatbeurt. Gebruik voor kleine, voor de hand liggende aanpassingen zoals het fixen van een typefout of het bijwerken van één regel tekst liever een gewone chat, en bewaar `/poteto-mode` voor werk dat grondigheid vereist. Zie [Kostenbeheersing, grenzen en probleemoplossing](../how-to/14-cost-boundaries-and-troubleshooting.md) voor het afstellen van budgetten en probleemoplossing.

Weet je bij een volgende taak niet zeker welk commando past, typ dan `/poteto-help` en beschrijf wat je wilt doen. Het kiest de bijpassende Skill en geeft je een prompt die je kunt kopiëren en uitvoeren.

## Hoe nu verder

- Volg een volledige module-overstijgende feature, van contextafstemming en wegwerpprototypes tot een gemergede PR, in [Doorloop een end-to-end feature van context tot gemergede PR](02-end-to-end-feature-walkthrough.md).
- Leer hoe je verifieerbare prompts schrijft, `/poteto-help` bevraagt en tijdens een run bijstuurt in [`/poteto-mode` starten, prompts aanscherpen en tussentijds bijsturen](../how-to/01-frame-prompts-and-steer.md).
- Lees waarom `pstack` eerst de verificatie van één agent borgt voordat het parallel opschaalt in [Waarom verificatie voorafgaat aan schaling](../explanation/01-why-verification-precedes-scale.md).
