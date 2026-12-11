---
title: "Kostengrenzen, upgrades en troubleshooting-FAQ"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel III · Parallel werken, Oplevering & Teamstandaarden"
chapter: "19"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/14-cost-boundaries-and-troubleshooting.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/14-cost-boundaries-and-troubleshooting.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Kostengrenzen, upgrades en troubleshooting-FAQ

`pstack` ruilt extra tokens en doorlooptijd in voor subagents, onafhankelijke verificatie en reviewpanels met meerdere modellen. De volledige workflow draaien voor een wijziging van één regel verbrandt quotum en vertraagt je zonder enig voordeel.

Deze handleiding geeft vier operationele vangrails: wanneer je `/poteto-mode` overslaat of verlaat, hoe je token- en modelkosten binnen de perken houdt, hoe je `/poteto-help` gebruikt voor routering zonder uitvoering en een FAQ voor probleemoplossing, en wat je controleert bij een upgrade naar `v0.15.51`.

## Wanneer je `/poteto-mode` niet gebruikt en hoe je afsluit

Bewaar `/poteto-mode` voor taken die echt strikte verificatie, meerstaps planning of lastig terug te draaien wijzigingen vereisen. Blijf in de gewone chat voor:

- **Kleine, vanzelfsprekende aanpassingen**: typefouten herstellen, een enkele configuratieregel bijwerken, één duidelijke hernoeming doorvoeren of eenvoudige formattering.
- **Puur verkennende vragen**: snelle syntaxchecks, begrippen opzoeken of een paar regels lezen zonder code te bewerken of een engineering-oordeel af te geven.

Als je `/poteto-mode` bent gestart als een blijvende Custom Mode (`Option+Enter` op macOS, `Alt+Enter` op Windows, of Use as Mode), kun je op drie manieren uitstappen:

1. Sluit de Custom Mode in de UI om terug te keren naar de gewone chat.
2. Blijf in dezelfde chat bij het wisselen van doel door `new task` te zeggen zodat een nieuw Playbook wordt gekozen, of geef aan dat deze beurt de modus niet nodig heeft.
3. Voor eenmalige grondigheid start je `/poteto-mode` met een gewone `Enter`, zodat de modus alleen aan één bericht wordt gekoppeld en in latere beurten vanzelf vervaagt.

## Houd token- en modelkosten onder controle

Extra tokenverbruik in `pstack` komt voort uit subagents en reviewpanels. Druk de kosten met vier directe knoppen:

1. **Verlaag het reasoning-budget of splits chat- en werkmodellen**: Draai `/setup-pstack` opnieuw en schakel terug van het standaardbudget `large` (`xhigh`) naar `medium` (`high`) of `small` (`medium`). Een sterk model in de hoofdchat combineren met goedkopere, snellere modellen in code- of worker-rollen is een praktische verdeling.
2. **Kort lijsten voor reviewpanels in**: Elke vermelding in `arena runners` of `interrogate reviewers` start één subagent, inclusief aliassen zoals `auto` of `inherit-parent`. Een panel van drie modellen terugbrengen naar twee verlaagt de panelkosten direct met een derde.
3. **Gebruik `auto` of `inherit-parent` om het chatmodel te volgen**: Door niet-kritieke rollen op `auto` of `inherit-parent` te zetten, laat je een eigen model-override weg en draaien subagents op het model van je bovenliggende chat in plaats van een zwaarder model op te halen.
4. **Delegeer routinecontroles en `/swarm` naar snellere tiers**: Wijs `swarm workers` toe aan een snellere tier (`flash` of `flash_lite` in Antigravity voor mechanische scans en batchcontroles) en bewaar diep redeneren voor root-cause debugging en architectuurkeuzes.

```text
/setup-pstack Verlaag het standaardbudget naar medium en breng interrogate reviewers terug naar twee modellen, maar behoud mijn eigen overrides voor code-rollen.
```

## Kostenloze routering en probleemoplossing met `/poteto-help`

Wanneer je twijfelt welke skill past of hoe je een workflow configureert, vraag het eerst aan `/poteto-help`. Het geeft een antwoord, één kopieerbare prompt en een bronlink terug **zonder het werk te starten**, zodat je geen workflow-tokens verbruikt voordat je het plan hebt bevestigd.

```text
/poteto-help Ik wil een kleine PR van een teamgenoot reviewen en de geclaimde snelheidswinst controleren. Welke twee commando's kan ik het best gebruiken? Geef alleen de aanbeveling en prompts, en start het werk niet.
```

Als een run misloopt of een host-configuratie niet meewerkt, zoek dan het symptoom op in deze FAQ:

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| `/poteto-mode` stopte na enkele beurten met werken | Gestart met gewone `Enter`, wat alleen geldt voor één bericht | Start het als een Custom Mode (`Option+Enter` op macOS, `Alt+Enter` op Windows), of zet `/poteto-mode` voor elke nieuwe taak. |
| Een zijvraag werd behandeld als de volgende stap van de vorige taak | Je zit nog binnen de actieve Playbook-context | Zeg `new task`, of geef aan dat deze beurt de modus niet nodig heeft. |
| Nieuwe modelkeuzes uit `/setup-pstack` hadden geen effect | De modelregel wordt alleen bij nieuwe sessies geladen | Open een nieuwe chat en draai de taak opnieuw. |
| Tokenverbruik is veel hoger dan verwacht | Hoog reasoning-budget of brede reviewpanels | Draai `/setup-pstack` opnieuw op `medium` of `small`, kort panellijsten in en sla `/poteto-mode` over bij triviale aanpassingen. |
| Een skill werd niet automatisch geladen | Elke skill behalve `/setup-pstack` stelt `disable-model-invocation: true` in | Typ `/<skill>` expliciet in, of laat `/poteto-mode` deze aanroepen vanuit een Playbook-stap. |
| `/poteto-mode` wordt niet gevonden in Claude Code | Claude Code plaatst plugin-commando's in een namespace met een prefix | Gebruik de `pstack:`-prefix, zoals `/pstack:poteto-mode` en `/pstack:setup-pstack`. |
| Modelregels worden genegeerd in Antigravity | Antigravity leest geen `.mdc` en negeert regels zonder `trigger: always_on` | Controleer of `~/.gemini/config/rules/pstack-models.md` bestaat met `trigger: always_on` in de YAML-frontmatter. |
| Parallelle subagents overschreven elkaars bestanden | Meerdere schrijvers deelden dezelfde werkmap | Geef elke schrijver een eigen Git-worktree, of draai ze in geïsoleerde branch- of cloud-werkruimten. |
| Foutmeldingen over worktree-lockfiles of mapconflicten | Verouderde locks of achtergebleven worktrees van een afgebroken run | Draai `git worktree list` om te checken of geen actieve sessie deze gebruikt, en ruim daarna op via `worktree-cleanup` en `git worktree prune`. |
| Een nachtelijke run bleef bezig maar rondde niets af | `/loop` kreeg een tijdsduur in plaats van een pass/fail-controle | Vervang het timerdoel door een via commando controleerbare eindconditie (zoals groene tests en nul legacy-aanroepers). |
| Het antwoord claimde succes op basis van alleen een groene build | Schending van het principe `prove-it-works` | Antwoord: `Pas prove-it-works toe en toon me de echte commando-output, live flow of opgeslagen state.` |
| Subagent-timeout of quotum uitgeput | Te grote shards of uitgeput quotum op het hoogste modelniveau | Splits `/swarm` op in kleinere shards, draai `/setup-pstack` opnieuw op een lagere tier, of controleer het resterende quotum voordat je de enkele stap opnieuw probeert. |
| Antigravity verbruikt quotum tegen 4x-tarief | Top-level `agents/` in een plugin activeert 4x-quotumbelasting voor custom agents | Installeer via [`pstack-all`](https://github.com/qiwihui/pstack-all) (`npx pstack-all --only agy --yes`), die top-level `agents/` weglaat en subagents routeert via ingebouwde `self` en `research`. |
| Je wilt de `SessionStart`-routeringsinjectie van `pstack-all` uitschakelen | Bundels met hook-ondersteuning injecteren bij sessiestart standaard routeringsinstructies | Voeg `session hook: off` toe aan je modeltabel of stel `PSTACK_SESSION_HOOK=off` in (gevalideerde rol-overrides blijven gewoon gelden). |

## Opmerkingen voor upgrades en migratie

Voer na het bijwerken van de plugin vier snelle controles uit om te bevestigen dat je lokale configuratie aansluit op de huidige release:

1. **Controleer de geïnstalleerde versie**: Bekijk `plugin.json` (`.antigravity-plugin/plugin.json` in Antigravity) om `v0.15.51` te bevestigen. In Claude Code schakelen third-party marketplaces auto-update standaard uit; zet auto-update aan of start een update via het tabblad `/plugin` marketplace. Voor multi-agent installaties beheerd door [`pstack-all`](https://github.com/qiwihui/pstack-all) draai je `npx pstack-all --yes` (of `--only <ids>`) opnieuw om updates te synchroniseren.
2. **Draai `/setup-pstack` opnieuw om verouderde regels te migreren**: Oude regels met `# budget: unlimited` migreren automatisch naar `large` (geen enkele rol draait boven `xhigh`). Standaardwaarden van vóór `# defaults: 3` en vervallen rolregels worden opgeruimd terwijl je bewuste overrides behouden blijven.
3. **Controleer de regelpaden van host-adapters**: Cursor leest `~/.cursor/rules/pstack-models.mdc` (`alwaysApply: true`), Claude Code leest `~/.claude/rules/pstack-models.md` (`pstack-all` controleert ook `.claude/pstack-models.md`), en Antigravity leest `~/.gemini/config/rules/pstack-models.md` (met `trigger: always_on` en uitsluitend de vier tier-enums `inherit`, `pro`, `flash`, `flash_lite`, nooit Cursor-slugs; `pstack-all` controleert eerst `~/.gemini/config/pstack-models.md`). Codex en GitHub Copilot onder `pstack-all` lezen respectievelijk `${CODEX_HOME:-~/.codex}/pstack-models.md` en `${COPILOT_HOME:-~/.copilot}/pstack-models.md`.
4. **Open een nieuwe sessie ter verificatie**: Start een nieuwe chat na het herschrijven van de regel en stuur één controle met `/poteto-help` voordat je echt werk opstart.

## Waar ga je hierna naartoe

- Bekijk voorafgaande prompt-afbakening en sturen in één regel opnieuw: [Prompts aanscherpen en runs bijsturen](./01-frame-prompts-and-steer.md)
- Begrijp lazy loading, modelroutering en cross-host adapters tot in detail: [Architectuur, adapters en veilige automatisering](../explanation/02-architecture-and-safe-automation.md)
- Vergelijk `pstack` met `/grill-me`, Superpowers, `gstack` en spec-driven workflows: [`pstack` vergeleken met gangbare AI-engineeringworkflows](../explanation/03-comparing-ai-engineering-workflows.md)
- Zoek gespecialiseerde setups en terminologie op: [Gespecialiseerde referentie, cross-host setup en begrippenlijst](../reference/04-specialized-reference-and-glossary.md)
