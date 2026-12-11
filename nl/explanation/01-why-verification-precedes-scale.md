---
title: "Waarom verificatie voorafgaat aan schaalvergroting"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel I · Installatie & Kernprincipes"
chapter: "04"
canonical_html: "https://pstack.qiwihui.com/nl/explanation/01-why-verification-precedes-scale.html"
markdown_url: "https://pstack.qiwihui.com/nl/explanation/01-why-verification-precedes-scale.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Waarom verificatie voorafgaat aan schaalvergroting

Wie voor het eerst met AI-codeertools werkt, deelt vaak dezelfde intuïtie: als één agent snel code schrijft, zou het parallel draaien van vijf of tien agents de opleversnelheid moeten vermenigvuldigen. Zonder verificatiepoort leidt het toevoegen van extra parallelle agents juist tot het omgekeerde. Je krijgt meer gewijzigde regels, wat het handmatige werk van regel-voor-regel reviewen, verborgen bugs opsporen en mislukte herschrijvingen opruimen alleen maar vermenigvuldigt.

Deze achterstand aan handmatige reparaties is **review debt**. `pstack` kiest voor een beheerste aanpak: doorvoer zonder kwaliteitsborging is verspilling. Om snel te kunnen werken, moet je eerst de verificatielus van één enkele agent solide maken. Zodra één agent zelfstandig betrouwbare en verifieerbare resultaten teruggeeft, vermenigvuldigt parallel opschalen de daadwerkelijke opleversnelheid.

## Schaalt parallellisme de opleversnelheid of de review debt?

Stel dat je team 30 backend-endpoints moet bijwerken zodat ze allemaal auth-headers valideren met een nieuwe parserfunctie. Als je vijf gewone agents parallel start, scant elke agent vluchtig een paar regels context, begint zelfstandig te editen en meldt terug: "Klaar, build geslaagd." Op het eerste gezicht heb je in vijf minuten 30 bestanden aangepast. In de praktijk heb je nu vijf inconsistente implementaties op de gok: sommige slaan de branch voor verlopen tokens over, andere voegen overbodige null-checks toe die fouten verbergen, en enkele hebben geen enkel echt request verstuurd.

Een taak die 30 minuten zou moeten kosten, verandert al snel in twee uur code review en productie-debugging. `pstack` voorkomt dit faalpatroon met twee regels. Ten eerste begint elke niet-triviale taak in `/poteto-mode`, dat een Playbook koppelt om reproductie-, verificatie- en opruimstappen vast te leggen. Ten tweede gebruik je bij het verdelen van werk over parallelle subagents de ingebouwde `poteto-agent` in plaats van een generieke subagent. Voordat `poteto-agent` iets wijzigt, leest deze `/poteto-mode` en de index met 24 engineeringprincipes volledig door, zodat elke subagent dezelfde acceptatienorm hanteert tijdens `/swarm` (bulkwerk opsplitsen in parallelle delen over bestanden of modules) of `/arena` (meerdere pogingen op één opdracht uitvoeren en de beste delen samenvoegen; zie [Parallel werk en adversariële code review](../how-to/09-parallel-work-and-code-review.md)).

## Vervang vertrouwen in het model door reproduceerbaar bewijs

De eerste verdedigingslinie tegen een agent die de kantjes ervan afloopt is `prove-it-works` (bewijs met echte uitvoer dat de code werkt). Een veelvoorkomende valkuil bij softwareontwikkeling is vertrouwen op **proxysignalen** (indirecte aanwijzingen dat er iets is veranderd, in plaats van bewijs dat de functionaliteit werkt), zoals:

- Het wijzigingstijdstip van een bestand is bijgewerkt, waardoor het bewerkt lijkt
- De terminal toont "compile succeeded" of "build passed"
- Alleen oude unit tests op basis van mocks (nep-testdata) zijn geslaagd
- De agent beweert in zijn samenvatting dat het "opgelost en geverifieerd" is

Niets hiervan geldt als bewijs. `prove-it-works` vereist dat je het echte artefact rechtstreeks controleert. Pas je een API-endpoint aan, start dan de server, stuur een echt request en inspecteer de response body. Pas je een pagina aan, open dan de UI en controleer de gerenderde weergave. Om wijzigingen te inspecteren, controleer je `git diff`. Faalt een controle, ga dan eerst na of je testmethode of omgeving overeenkomt met de werkelijkheid voordat je het systeem de schuld geeft.

Script elke controle die je anders met het blote oog zou uitvoeren. Gebruik `/create-verification-skill` (dat een herhaalbare end-to-end verificatieskill voor je project genereert; zie [Een runtime-verificatieskill bouwen](../how-to/07-build-runtime-verification.md)) om echte endpoint- of UI-controles om te zetten in herhaalbare scripts. Of je nu één agent draait of meerdere parallel, reviewers kunnen die scripts opnieuw uitvoeren om voor en na te vergelijken.

## Zet handmatige herhaling om in een herbruikbare hefboom

Zodra je duidelijke verificatiecriteria hebt, is de tweede verdedigingslinie `build-the-lever` (bouw eerst het gereedschap voordat je het werk doet). Een "hefboom" is hier het kleinste script, de kleinste generator of **codemod** (een codetransformatiescript dat syntaxbomen nauwkeurig in bulk herschrijft) waarmee je de taak automatisch kunt uitvoeren of verifiëren.

De beslissing om een hefboom te bouwen hangt niet af van hoe vaak je een bewerking herhaalt. Het hangt ervan af of de taak triviaal genoeg is om in één oogopslag op te lossen. Zodra een wijziging verder gaat dan een of twee voor de hand liggende regels, schrijf je een klein hulpmiddel in plaats van handmatig te editen of een dozijn agents te laten gokken. Volg drie stappen:

1. **Los eerst één voorbeeld handmatig op**: Kies een representatief bestand of endpoint, werk het bij via het echte pad, test het en breng de randgevallen in kaart.
2. **Schrijf het kleinste idempotente hulpmiddel en test opnieuw**: Zet die stappen om in een minimaal script (zonder een zwaar framework te bouwen), zorg dat het **idempotent** is (meerdere keren uitvoeren levert exact hetzelfde resultaat op) en draai het opnieuw op je eerste voorbeeld om te bewijzen dat het werkt.
3. **Paralleliseer alleen wat het hulpmiddel niet kan dekken**: Wanneer je nog steeds meerdere subagents nodig hebt om losse delen te verwerken, leg dan de exacte stappen, het acceptatiecontract en de grenzen vast in een read-only Skill voor die subagents voordat je ze parallel start.

Het volgen van dit principe laat een duidelijk spoor achter in je diff: een opnieuw uitvoerbaar script, codemod of verificatiebestand. Deterministische tools zijn altijd betrouwbaarder dan meer parallelle agents op een probleem zetten.

## Veranker herhaalde lessen in structurele vangrails

Zelfs met strikte verificatie per taak loopt langdurige samenwerking tegen een terugkerend probleem aan: een fout waar je de AI vorige week voor waarschuwde, keert terug in een nieuwe sessie of bij parallelle runs. Veel teams reageren hierop door hun prompts steeds langer te maken, tot het contextvenster vol raakt en de agent de regels alsnog mist.

`encode-lessons-in-structure` vraagt om een andere reactie. Zodra je dezelfde regel voor de tweede keer in een prompt herhaalt, of dezelfde categorie fouten corrigeert, stop je met het toevoegen van proza. Verplaats de regel naar een **structurele vangrail**, zoals een lint-check, type-constraint, metadata-tag, runtime-assertie of verificatiescript. Nadat je meerdere correcties hebt verzameld, kun je ook `/correct` gebruiken (dat herhaalde correcties omzet in repo-regels of geautomatiseerde checks; zie [Teamstandaarden en eigen skills](../how-to/13-team-standards-and-custom-skills.md)) om die lessen vast te leggen.

Bewaar tekstregels (gekoppeld aan foute voorbeelden) alleen voor beoordelingskeuzes die context vereisen en niet door een machine kunnen worden beslist. Overal waar een tool of typesysteem een constraint kan afdwingen, vervang je mondelinge herinneringen door structuur.

## Hoe drie verdedigingslinies betrouwbaar parallellisme ondersteunen

| Principe | Veelvoorkomende fout die het blokkeert | Achtergelaten artefact | Waarde voor parallellisme |
| --- | --- | --- | --- |
| `prove-it-works` | "Build geslaagd" en verbale samenvattingen presenteren als werkende code | Echte uitvoer of opnieuw uitvoerbare verificatiescripts | Elke branch bewijst zichzelf zelfstandig zonder debugging aan mensen over te laten |
| `build-the-lever` | Meerdere agents bulkbewerkingen laten forceren tot inconsistente implementaties | Minimaal idempotent script, codemod of read-only Skill | Verandert gelijktijdig gokken in deterministische batchuitvoering |
| `encode-lessons-in-structure` | Vertrouwen op steeds langere prompts die agents vergeten in drukke sessies | Lint-regels, type-constraints en runtime-checks | Naarmate de parallelle schaal groeit, dwingen machines de regels automatisch af |

Met deze drie verdedigingslinies ingebouwd in `/poteto-mode` is parallelle uitvoering geen gok meer. Je kunt `/swarm` draaien om grote refactors over delen op te splitsen, of `/interrogate` uitvoeren (waarbij verschillende modellen een diff adversarieel reviewen en alleen gereproduceerde bugs rapporteren; zie [Parallel werk en adversariële code review](../how-to/09-parallel-work-and-code-review.md)) om de reviewkwaliteit te bewaken. Maak eerst de lus voor één agent solide, en parallelle schaling wordt een echte snelheidsvermenigvuldiger.

## Verder lezen

- Pas deze verificatiementaliteit toe op de eerste stap van dagelijks engineeringwerk in [Onbekende code begrijpen en blast radius traceren](../how-to/02-understand-unfamiliar-code.md).
- Bouw herhaalbare runtime-controles op projectniveau in [Een runtime-verificatieskill bouwen](../how-to/07-build-runtime-verification.md).
- Leer hoe `pstack` omgaat met routing, lazy loading, modeltoewijzingen en veilige automatisering in [Architectuur: routing, modelrollen en veilige automatisering](02-architecture-and-safe-automation.md).
