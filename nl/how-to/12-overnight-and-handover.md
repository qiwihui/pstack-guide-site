---
title: "Zelfstandige nachtruns, pauzeren en overdracht"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel III · Parallel werken, Oplevering & Teamstandaarden"
chapter: "15"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/12-overnight-and-handover.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/12-overnight-and-handover.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Zelfstandige nachtruns, pauzeren en overdracht

Als je een AI urenlang zelfstandig laat draaien, komen twee faalmodi snel naar voren. Zonder objectieve eindvoorwaarde stopt hij te vroeg met een zwak resultaat. Of hij laat half afgeronde, niet-gecommitte wijzigingen achter waardoor de volgende sessie opnieuw moet beginnen.

`pstack` breekt lange runs op in verifieerbare, onderbreekbare loops die klaar zijn voor overdracht. Deze gids behandelt het veilig 's nachts draaien van enkelvoudige taken en multi-PR-wachtrijen, het ontwerpen van eigen workflows voor complexe migraties, netjes pauzeren of de branch van een andere sessie overnemen, en snel bijpraten met vier concrete commando's zodra je terug bent.

## Enkelvoudige nachtruns: `autonomous-run` en `/loop`

Als je wilt dat een agent op één doel blijft itereren tot het slaagt, geef dan onder `/poteto-mode` een controleerbaar eindpredicaat op (een objectieve test of een script dat slaagt of faalt) en zeg hem niet te stoppen. Dat routeert naar het `autonomous-run`-Playbook.

```text
/poteto-mode Los de out-of-memory-crash bij grote bestanden in het order-import-endpoint op. Ga door totdat het klaar is en stop niet. Klaar betekent dat het CSV-stressscript met 50k rijen 3 opeenvolgende runs slaagt met een piekgeheugen onder 256MB.
```

**Wat je daarna ziet**:

1. **Leg eerst het eindpredicaat vast**: De agent noteert de verifieerbare eindvoorwaarde voordat hij code aanpast. Loopt hij vast, dan kiest hij een andere aanpak in plaats van de check af te zwakken.
2. **Op schema ontwaken met `/loop`**: Hij gebruikt het ingebouwde `/loop`-commando van de host (geen `pstack`-skill) als timer. Tijdens het wachten op CI of merges combineert hij een watcher-subagent met een langere fallback-heartbeat; anders stemt hij het interval af op de hertesttijd.
3. **Kleine commits en nevenfixes**: Elke ronde past de kleinste door bewijs onderbouwde wijziging toe, verifieert steeds één eenheid volgens `sequence-verifiable-units`, commit de voortgang en draait doodlopende sporen terug. Kapotte skills of aangrenzende kleine bugs krijgen aparte PR's, en elke ronde logt één rij via `/show-me-your-work`. Hij stopt alleen bij onomkeerbare acties, productkeuzes of echte doodlopende situaties.

## Parallelle batchlevering: `autopilot-full` en `autopilot-stack`

Heb je een wachtrij met PR's die meerdere agents parallel moeten uitvoeren, kies dan tussen twee modi op basis van rechten voor auto-merge en stacking:

- **`autopilot-full` (parallelle levering met auto-merge voor geautoriseerde items in de wachtrij)**: Een coördinator wijst per PR één eigenaar aan, elk direct gebranchet vanaf trunk (zonder stacking). Nadat een eigenaar `/deslop` en `/no-comments` heeft gedraaid en gerebased heeft op de laatste trunk, voert een onafhankelijk `/swarm`-verificatieteam dat de code niet heeft geschreven live checks en audits uit. De coördinator pollt elk uur via `/loop 1h`, vervangt vastgelopen workers op basis van echte neveneffecten in pushes of logs, rapporteert wijzigingen met `/ketchup` (of blijft stil als er niets veranderde) en bevriest alles direct read-only zodra jij stop zegt. Geautoriseerde PR's in de wachtrij worden automatisch gemerged zodra bevestigd is dat de laatste trunk-commits veilig zijn.
- **`autopilot-stack` (gestapelde PR's toegestaan, alles stopt bij handmatige merge)**: Verificatie en polling via `/loop` volgen dezelfde regels met twee verschillen. Ten eerste wordt er nooit automatisch gemerged; elke geverifieerde, groene PR wacht op zijn commit op jouw beslissing. Ten tweede mogen afhankelijke PR's stapelen; wanneer een onderliggende PR wordt bijgewerkt, rebasen bovenliggende PR's automatisch en hergebruiken ze eerder bewijs als hun `git patch-id` ongewijzigd blijft.

## Eigen workflows als geen Playbook past: `/figure-it-out`

Voor migraties over meerdere modules of omvangrijk werk dat je achteraf wilt auditen wanneer geen standaard-Playbook past, draai je `/figure-it-out` zodat de agent de workflow ontwerpt voordat hij code aanraakt.

```text
/figure-it-out Migreer de auth-middleware van legacy-sessies naar stateless tokens zonder inloggen op desktop of mobiel te breken, en laat een auditeerbaar beslissingsspoor achter.
```

**Wat je daarna ziet**:

1. **Scope afbakenen en ordenen op risico (fasen A en B)**: De agent schat de omvang van het werk in, schrijft een falsifieerbaar eindpredicaat, splitst onafhankelijke eenheden op met het hoogste onbekende risico eerst, bouwt het testharnas en de baseline vóór de wijzigingen en draait `/architect` alleen op onomkeerbare splitsingen. Runs van meerdere uren tonen eerst de faselijst voordat ze starten.
2. **Bewijsloop en auditspoor (fasen C tot en met E)**: Elke eenheid vergelijkt echte artefacten met de baseline voor een oordeel `VERIFIED`, `NOT VERIFIED` of `INCONCLUSIVE` (ontbrekend bewijs telt nooit als geslaagd), logt elke stap via `/show-me-your-work` en legt terugkerende lessen aan het eind vast in scripts of checks.

## Netjes pauzeren en branches overnemen: `pause-safely` en `session-pickup`

### Veilig pauzeren met `pause-safely`

Dit Playbook draait alleen wanneer je expliciet vraagt om te pauzeren (het start nooit uit zichzelf als je de agent hebt opgedragen door te gaan). De agent rondt af of draait terug naar een schone, atomaire grens, annuleert geneste subagents en opent of pusht nooit ongevraagd een PR. Hij slaat wijzigingen in de workspace op in een duidelijke `wip:`-commit (en vermeldt zo nodig op regel één dat de tree gebroken is) en schrijft doel, geverifieerde voortgang, vervolgstappen en belangrijke bestanden naar een hervattingsnotitie buiten de chat (zoals `/tmp/auth-migration-resume.md`), met een link naar een bestaand `/show-me-your-work`-logboek in plaats van dat te dupliceren.

### Een eerdere branch hervatten met `session-pickup`

Wanneer je een nieuwe sessie start of een onafgeronde branch overdraagt, hervat je direct met `session-pickup`:

```text
/poteto-mode Neem branch feat/token-migration over via hervattingsnotitie /tmp/auth-migration-resume.md volgens session-pickup, en rond de resterende migratie af.
```

**Wat je daarna ziet**:

1. **Alleen historie binnen de workspace lezen**: Hij bekijkt uitsluitend `agent-transcripts/` van de huidige workspace, cloud-sessielinks of gepushte branch-historie, en zet een subagent in om lange logs samen te vatten.
2. **De draad precies op het hervattingspunt oppakken**: Hij vergelijkt `git log` en `git diff` om afgerond werk te scheiden van resterende stappen, beschouwt het eerdere beslissingsspoor als leidend in plaats van afgerond werk opnieuw te doen, en verifieert overgenomen claims alsnog tegen echte artefacten voordat hij klaar meldt.

## Snel bijpraten en beslissingen auditen bij terugkomst

Na een nachtrun of wanneer je terugkeert naar een oudere thread, kopieer en draai je deze vier commando's direct:

```text
/ketchup
```

```text
/ketchup-video
```

```text
/show-me-your-work Controleer decisions.tsv tegen het transcript van deze sessie, draai daarna een cross-model subagent-review en geef de sectie Attention terug.
```

```text
/recall Praat me bij over het werk van vorige week aan de orderexport en retry-queue, verifieer de huidige git- en PR-status en geef me één aanbevolen vervolgstap.
```

| Tool | Wanneer gebruiken | Kernoutput en gedrag |
| --- | --- | --- |
| `/ketchup` | Terugkomen na afwezigheid om beslissingen te nemen | Read-only samenvatting van alles sinds je laatste bericht, visuals eerst, minder dan 100 woorden platte tekst, plus elk item dat op jou wacht met bewijs, risico en aanbeveling. |
| `/ketchup-video` | Grotere batches die makkelijker te bekijken dan te lezen zijn | Zelfde tijdvak als `/ketchup`, weergegeven als een korte stille landscape diavideo met ondertiteling (zoals `.mp4`) en de openstaande actiepunten eronder als tekst. |
| `/show-me-your-work` | Beslissingen tijdens een nachtrun loggen en auditen | Append-only `decisions.tsv` (timestamp, phase, decision, why, evidence pointer, result) waarin fouten worden vervangen door nieuwe rijen; controleert zichzelf tegen het transcript en draait een cross-vendor model-review voor de sectie `Attention`. |
| `/recall` | Context over meerdere chats opnieuw opbouwen voor de start | Doorzoekt recente workspace-chats parallel naast Git, issues en foutgeschiedenis, checkt de live status en geeft een briefing, getagde threads en één vervolgstap terug. |

## Hoe nu verder

- Terug naar PR's aanmaken, CI opvolgen en gestapeld mergen: [PR's opleveren, CI opvolgen en veilig mergen](./11-pr-shipping-and-babysit.md)
- Lessen uit nachtruns vastleggen in repository-vangrails en persoonlijke skills: [Teamstandaarden en custom skills](./13-team-standards-and-custom-skills.md)
- Begrijpen waarom duurzaam geheugen in de codebase leeft en wat de vier fasen naar veilige automatisering zijn: [Architectuur, adapters en veilige automatisering](../explanation/02-architecture-and-safe-automation.md)
