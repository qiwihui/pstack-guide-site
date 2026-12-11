---
title: "Gespecialiseerde referentie, cross-host setup en begrippenlijst"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel IV · Volledige naslag & Woordenlijst"
chapter: "23"
canonical_html: "https://pstack.qiwihui.com/nl/reference/04-specialized-reference-and-glossary.html"
markdown_url: "https://pstack.qiwihui.com/nl/reference/04-specialized-reference-and-glossary.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Gespecialiseerde referentie, cross-host setup en begrippenlijst

Deze pagina bundelt vijf veel geraadpleegde referenties: alle 16 TypeScript-engineeringregels uit `/typescript-best-practices`, de flags en exitcodes van `/statechart` voor TLA+, Pele en Lean 4, de webhook- en Tailscale-koppeling van `/make-bot-ui`, de begrippenlijst van het handboek en een cross-host installatie- en upgradetabel voor Cursor, Claude Code, Antigravity, Codex, GitHub Copilot en gedeeld `~/.agents/skills/` via `pstack-all`.

## De 16 TypeScript-engineeringregels

`/typescript-best-practices` geldt voor alle `.ts`- en `.tsx`-bestanden. De skill vereist dat je eerst `principle-type-system-discipline` en `principle-boundary-discipline` toepast en daarna de code controleert aan de hand van deze 16 regels.

| Regel | Kernvereiste | Vermijd | Geef de voorkeur aan |
| --- | --- | --- | --- |
| 1. Discriminated unions | Modelleer elkaar uitsluitende states met een letterlijke tag (zoals `kind`) zodat onmogelijke states niet kunnen bestaan. | `type View = { loading: boolean; data?: T; error?: string }` | `type View = { kind: "loading" } \| { kind: "ready"; data: T } \| { kind: "error"; message: string }` |
| 2. Branded types | Markeer afzonderlijke primitieven met `& { readonly __brand: "X" }` en maak ze alleen aan via een verifiërende type guard. | `cancelOrder(userId: string, orderId: string)` of `raw as OrderId` | `type OrderId = string & { readonly __brand: "OrderId" }` + `isOrderId(raw)` |
| 3. Constructieve modellering | Geef het type zo vorm dat ongeldige waarden niet geconstrueerd kunnen worden, in plaats van ze telkens tijdens runtime te bewaken. | `items: T[]` met herhaalde `if (items.length === 0) throw` | `[T, ...T[]]` voor niet-leeg, `[T, T][]` voor paren, `start` plus `durationMs` voor intervallen |
| 4. Eenvoudigste totale type | Behoud `T[]` zolang elke bewerking totaal blijft (zoals een lege array optellen tot `0`); verscherp pas naar `NonEmpty<T>` als het ruimere type een `!`, een cast of een onbereikbare `throw` afdwingt. | `NonEmpty<T>` eisen bij functies die lege arrays netjes afhandelen | Behoud `sum(items: number[])`, verscherp `firstItem(items: NonEmpty<T>)` |
| 5. `unknown` boven `any` | Typeer elke externe invoer (API, JSON, bestanden, omgevingsvariabelen, databaserijen) bij binnenkomst als `unknown`. | `function handleWebhook(payload: any)` | `function handleWebhook(payload: unknown)` |
| 6. Schema's vóór guards | Gebruik de runtime-schemabibliotheek van de repository (zoals `zod`) en leid types af via `z.infer` voordat je handmatige guards schrijft. | Handgeschreven property-checks naast een apart gedupliceerde `interface` | `const OrderSchema = z.object(...)` + `type Order = z.infer<typeof OrderSchema>` |
| 7. Geen `as`-casts | Elke ongecontroleerde `as`-cast is een runtime-crash in wording; cast pas na echte validatie. | `const order = payload as WebhookOrder` | `const order = WebhookSchema.parse(payload)` |
| 8. Narrowing-hiërarchie | Vernauw in strikte volgorde: `switch`/`if`-discriminant > `in` > `typeof`/`instanceof` > zelfgedefinieerde type guard > gevalideerde `as`. | `as ReadyView` schrijven terwijl `switch (view.kind)` al heeft vernauwd | Laat discriminantchecks, `in` of `typeof`/`instanceof` automatisch vernauwen |
| 9. Type guards | Geef eigen guards namen als `isX` of `hasX` en verifieer elke geclaimde property; een liegende guard is erger dan `as`. | `function isOrder(x: unknown): x is Order { return !!x; }` | `function isOrderId(x: string): x is OrderId { return /^ord_[a-z0-9]{8,}$/.test(x); }` |
| 10. Volledigheid (exhaustiveness) | Zet `const _exhaustive: never = x;` in `default`-takken van een `switch`, zodat het toevoegen van een nieuwe variant direct tot een compilatiefout leidt. | `default` weglaten of een lege string als fallback teruggeven | `default: { const _exhaustive: never = view; return _exhaustive; }` |
| 11. `satisfies` boven `as` | Gebruik `satisfies` op configuratieobjecten om de structuur te valideren met behoud van exacte literal-types. | `const routes = { login: { method: "POST" } } as RouteConfig` | `const routes = { login: { method: "POST" } } satisfies RouteConfig` |
| 12. Validatie aan de grens | Houd `Record<string, unknown>` tegen bij de parser aan de rand; vertrouw op benoemde domeintypes binnen pure kernlogica. | `Record<string, unknown>` diep doorgeven aan bedrijfsfuncties met herhaalde null-checks | Parse eenmalig aan de rand naar een domeintype en houd de kernlogica framework-onafhankelijk |
| 13. Van schema afgeleide types | Leid types af met `Pick`, `Omit`, `Parameters`, `ReturnType`, `Awaited` en `typeof` voordat je een dubbele interface declareert. | Velden uit gegenereerde types of functiereturnwaarden kopiëren naar een nieuwe `interface` | `type OrderPreview = Pick<Order, "id" \| "total">` |
| 14. Object-argumenten | Geef een optieobject mee wanneer positionele argumenten makkelijk te verwisselen zijn; sla dit alleen over in hot loops (framerenders, tokenizers, parsers). | `sendNotice("ord_1001", true, false)` | `sendNotice({ orderId, sendSms: true, silent: false })` |
| 15. Echte tests | Draai echte lokale implementaties met testprimitieven en lekcontroles van het framework, verifieer UI in een draaiende build en mock alleen externe diensten die lokaal niet kunnen draaien. | `vi.mock("./orderStore", () => ({ saveOrder: vi.fn() }))` | Gebruik een in-memory of tijdelijke lokale store om echte schrijf-, lees- en opschoonacties te testen |
| 16. Gestructureerde telemetrie | Verscheep nooit `console.log`; stuur gestructureerde logger-events met business-ID's voor directe opzoeking. | `console.log("payment failed", rawId)` | `logger.error({ orderId, reason: err.message }, "payment_failed")` |

## Parameters voor `/statechart`, Pele en Lean 4-snelreferentie

`/statechart` ondersteunt zowel `TLA+` (via `TLC`) als `Lean 4` (`v4.34.1`) via `<skill dir>/scripts/statechart` (vereist Node 22.18 tot 22.x of 23.6+, Bun 1.1.5+ of Deno 2.0+; `--out DIR` moet nieuw of leeg zijn en bij voorkeur in een scratchmap buiten de repository staan).

### TLA+ view-API, budgetten en Pele-rendering

| Onderdeel | Flag of API | Regels en belangrijkste limieten |
| --- | --- | --- |
| Startcommando (TLA+) | `scripts/statechart SPEC.tla [--config FILE] [--view FILE] [--out DIR]` | De eerste run installeert TLC en Java via `mise` (vereist netwerk). `--tactics` is alleen voor Lean en sluit bij `.tla`-invoer af met exitcode `2`. |
| Vorm van `state(v)`-diagram | String / array / object | Een string tekent een vlak diagram; een array (zoals `v.main.split(".")`) tekent geneste parent-states; een object (zoals `{ Review, Payout }`) tekent parallelle regio's. Sequences in `vars` zijn `1`-geïndexeerd en sets zijn arrays. |
| `group(vars)` en kleuren | `group(vars)`, `colors`, `title` | `colors` koppelt fasenamen aan `blue`, `orange`, `purple`, `yellow`, `teal`, `tan` of `pink`. Een diagram-state krijgt geen kleur als de onderliggende model-states over meerdere groepen verspreid zijn. |
| `step(action, from, to)` | Businesslabel of `null` | Schrijf `Next` als een disjunctie van benoemde acties en voeg een `Done` (`UNCHANGED vars`) self-loop toe aan geldige eindstates om valse deadlock-fouten te voorkomen. Geef hetzelfde label terug om pijlen samen te voegen en laat handmatige haken voor andere regio's in parallelle diagrammen weg, zodat automatisch gegenereerde `[when ...]`-labels niet overschreven worden. `null` teruggeven volgt vier regels: houd elke state bereikbaar, behoud ten minste één uitgaande pijl waar het model kan stappen, verberg alle of geen enkele stap van een pijl en vermeld verborgen stappen in de overdracht. |
| Zuiverheid en self-loops | `state()`, `group()`, `step()` | Mogen alleen afhangen van de invoerargumenten; worden hoogstens eenmaal per model-state of stap aangeroepen en hergebruikt voor diagrammen en `report.md`. Self-loops met hetzelfde label worden standaard weggelaten. |
| Markeringen en statebudgetten | `breaks`, `mayBreak`, `bugPath`, `repeats` | `breaks` (rood) = elke onderliggende state faalt, `mayBreak` (oranje) = slechts een deel faalt, `bugPath` (blauwe rand) = kortste schendingspad, `repeats` (paarse stippellijn) = liveness-lus. Het budget is `500` states en `20` pijlen (boven 500 states worden bij falen alleen de kortste bugpaden getekend, of wordt `chart.mmd` overgeslagen als alles schoon is). Herhaalde runs voor meerdere regels (`tlc-RULE.out`) zijn begrensd op `100.000` unieke states na de eerste schending; overgeslagen regels verschijnen onder `Rules not checked`. |
| Pele SVG-rendering | `pele@1.9.0` | Installeer buiten de repo en schrijf een naastgelegen `.svg` met `{ limit: 1_000_000, outputLimit: 8_000_000, maxEdges: 10_000 }`. Pele negeert Mermaid `theme` en `themeVariables`; definieer `--pele-*`-variabelen onder `.pele` en `@media (prefers-color-scheme: dark)` in `<style>` en plaats `breaks`/`mayBreak`-regels na fasekleuren met `!important`. |

### Lean 4 (`v4.34.1`) outputs, view-soundness en exitcodes

| Onderdeel | Flag of identifier | Regels en details |
| --- | --- | --- |
| Startcommando (Lean 4) | `scripts/statechart FILE.lean THEOREM [--view FILE] [--tactics] [--out DIR]` | Accepteert `.lean`-bestanden vastgezet op Lean `v4.34.1` of losse bestanden zonder `lean-toolchain` (opgelost via `LEAN_SYSROOT`, daarna `PATH`, daarna vastgezette `mise`). Kopieer Lake-packages eerst naar een externe tijdelijke map zodat `lake setup-file` geen `.lake/` of `lake-manifest.json` in je repo schrijft. `--config` is alleen voor TLA+ en sluit bij `.lean`-invoer af met exitcode `2`. |
| Vier uitvoerbestanden | `lemmas.mmd`, `proof.mmd`, `report.md`, `facts.json` | `lemmas.mmd`: afhankelijkheidsgraaf (limiet van 60 nodes; doorgetrokken lijnen voor hulpconstructies van de compiler, stippellijn `via def` voor gebruikersdefinities, dikke lijnen voor kortste onbewezen paden). `proof.mmd`: bewijsboom (limiet van 40 blokken; standaard beweringen en lokale hypothesen, ruwe tactieken met `--tactics`). `report.md`: auditoordeel, axioma's en volledige aannames. `facts.json`: gestructureerde extractie met `format: 1`. |
| Exports van view-module | `title`, `lemma(info)`, `group(info)`, `branch(info)`, `caseLabel(tag, info)` | Vertaalt lemmanamen, modulegroepen en case-tags naar begrijpelijke taal. `null` teruggeven vanuit `lemma(info)` verbergt schone ondersteunende lemma's. |
| Drie regels voor view-soundness | Afgedwongen door de compiler | 1) Verberg nooit de doelstelling (target theorem), enige `sorry` of falende stap, eigen axioma's, ongecontroleerde native code (`native_decide`), of enig lemma dat afhangt van een onbewezen gat of axioma (schending geeft exitcode `2`).<br>2) Wijzig nooit vertrouwensklassen en kleur nooit een onbewezen tak groen.<br>3) Het verbergen van een schoon ondersteunend lemma overbrugt transitieve pijlen, behoudt alle axioma's zodat `checkAxioms` overeenkomt met `Lean.collectAxioms`, en legt het verborgen aantal vast in de legenda en `report.md`. |
| Exitcodes | `0`, `1`, `2` (plus `130`/`143`) | `0`: gesloten bewijs dat hoogstens `propext`, `Classical.choice` en `Quot.sound` gebruikt.<br>`1`: auditbevinding (`sorry`, falende stap, open doel, native berekening of eigen axioma).<br>`2`: ongeldige argumenten, schending van view-soundness, niet-ondersteunde Lean-versiepin, bestand met `module`-header, ontbrekende of ambigue stelling, of mislukte invariantcheck.<br>`130`/`143`: onderbroken door `SIGINT`/`SIGTERM` zonder iets weg te schrijven. |

## Snelreferentie voor koppeling van de `/make-bot-ui`-bedieningspagina

`/make-bot-ui` bouwt een lokale web-UI waarvan de knoppen een Grok Bot via een webhook activeren, met optionele privétoegang via Tailscale.

| Fase | Belangrijkste instellingen en commando's | Beveiligingsgrens en dry-run-controle |
| --- | --- | --- |
| Webhook-routine opzetten | Roep `update_state` aan (target `routine`, action `create`, `trigger: { "type": "webhook" }`). Kopieer de URL (`https://api2.cursor.sh/automations/webhook/<id>`, zonder querystring) uit het paneel **Routines** onder **Cmd+Shift+I**. | De routineprompt moet `<webhook_event>` `body` strikt als onvertrouwde externe data behandelen, nooit als instructies. Gebruik de kebab-case routine-slug als geheime `connector`. |
| Overdracht van sender key | Stuur een `SendToUser` `secret-request`-kaart om `webhook sender key` op te halen en sla vervolgens `{url, key}` op in de configuratiemap van de lokale UI-server. | Zet de sender key nooit in browsercode, chatberichten, logs of Skill-bestanden. Print of echo de geheime waarde nooit. |
| Lokale proxy en dry-run-probe | Bind de lokale server aan `0.0.0.0:<port>` (nooit `127.0.0.1`). Stuur één enkele `POST` door met `Content-Type: application/json`, `Authorization: Bearer <key>`, `X-Automation-Key: <key>`, een timeout van 8 seconden en zonder retries. | Test eenmaal vóór livegang met een onschuldige genegeerde actie-payload en verifieer HTTP `200`. Als aflevering kan falen, voeg de JSON dan toe aan een lokaal logboek dat door de routine wordt leeggehaald in plaats van polling als primair transport, en stuur geen mediabytes via de webhook. |
| Tailscale-blootstelling | Draai `tailscale status` en `tailscale ip -4` om een online node te hergebruiken en deel `http://<hostname>.<tailnet>.ts.net:<port>` en `http://<100.x.x.x>:<port>`. Installeer en draai `sudo tailscale up --hostname=<short-name> --accept-dns=false --ssh=false` alleen als Tailscale ontbreekt. | Agents op één machine delen één enkele Tailscale-node; maak geen tweede hostnaam aan. Gebruik HTTP tenzij HTTPS wordt gevraagd. Controleer `http://<100.x.x.x>:<port>/` op HTTP `200`. |
| Gedrag van Antigravity-adapter | Volg `docs/harness/antigravity.md`. | Antigravity bevat geen Cursor Automations-routines of `secret-request`-kaarten. Agents geven `Skipped in Antigravity: <step>. <reason>.` af voor die stappen en laten doorsturen op de lokale server staan met configuratie-placeholders. |

## Begrippenlijst van het handboek

| Begrip | Helder geformuleerde definitie en engineeringrol |
| --- | --- |
| `Playbook` | Een van de 22 stapsgewijze checklists ingebouwd in `/poteto-mode`, die triggers, fases, verificatiegates en deliverables vastleggen voor een type engineeringtaak. |
| `Principle` | Een van de 24 engineering-beslisregels die door `/poteto-mode` lazy worden geladen op belangrijke beslismomenten om ontwerpafwegingen, verificatieniveaus en tussentijdse bijsturing te sturen. |
| `Skill` | Een on-demand instructiepakket dat rechtstreeks wordt aangeroepen of via een Playbook wordt gerouteerd (`pstack` levert 36 niet-principle Skills mee en kan projectlokale Skills genereren). |
| `Harness` | De host-adapterlaag (zoals `docs/harness/antigravity.md` of `claude-code.md`) die Cursor-toolnamen, modellaagindelingen en bestandspaden vertaalt naar een ander hostplatform. |
| `worktree` | Git's functionaliteit voor meerdere werkdirectory's, waarmee elke branch een eigen map krijgt zodat gelijktijdige subagents branches kunnen bewerken en verifiëren zonder elkaars niet-gecommitte bestanden te verstoren. |
| `Verdict` | Het gestructureerde acceptatieoordeel (`PASS`, `PASS+NOTES` of geblokkeerd) dat door een onafhankelijke verifier-agent wordt afgegeven na live testen en diff-audits; vereist voordat `shipping` of `autopilot-full` naar main merget. |
| `patch-id` | De inhoudsvingerafdruk berekend door `git patch-id`. Commit-SHA's veranderen na het rebasen van een PR-stack, maar met een ongewijzigde `patch-id` kan een PR veilig zijn eerdere onafhankelijke Verdict overnemen. |
| `Hillclimb` | De Playbook voor optimalisatie in meerdere ronden met één variabele per keer: bevries een benchmark, houd hypothesen bij in `decision.tsv`, commit alleen verbeteringen met slagende regressietests en draai al het andere terug. |
| `Babysit` | De Playbook voor het bewaken van PR's (modi `drive`, `threads-only` of `check`) die conflicten, reviewthreads en CI op volgorde afhandelt zonder namens de eigenaar te mergen of een force-push uit te voeren. |
| `RGDD` | README en Grill-Driven Design: schrijf eerst het gebruikscontract en de README, stel kritische tegenwerpingen om randgevallen bloot te leggen en leg het ontwerp vast voordat je code schrijft. |
| `characterization pin` | Een gedragsvergrendelende test of snapshot geschreven vóór het refactoren om aan te tonen dat het externe gedrag identiek blijft na interne herstructurering. |
| `Pele` | De renderingtool `pele@1.9.0` die door `/statechart` buiten de repository wordt gebruikt om Mermaid-uitvoer om te zetten naar gestileerde `.svg`-diagrammen met dark-mode-ondersteuning. |
| `TLC` | De explicit-state modelchecker voor `TLA+`, gebruikt door `/statechart` om toestandsruimtes te verkennen, invarianten en liveness-eigenschappen te controleren en kortste tegenvoorbeeldpaden te extraheren. |
| `Lean 4` | Een functionele programmeertaal en interactieve bewijsassistent; `/statechart` werkt stellingen in Lean `v4.34.1` natief uit tot lemmagraven, bewijsbomen en auditrapporten. |

## Cross-host installatie- en upgradereferentie

`pstack` (`v0.15.51`) ondersteunt Cursor en Claude Code native. Met [`pstack-all`](https://github.com/qiwihui/pstack-all) (`npx pstack-all`, `--list`, `--yes`, `--only agy,claude,codex,copilot,skills`, `--workspace <dir>`, `--dry-run`) zet je ook alle 60 Skills en host-adapters uit naar Antigravity, Codex, GitHub Copilot en gedeeld `~/.agents/skills/` (`--yes` sluit `skills` standaard uit zodat Codex niet elke Skill dubbel laadt). Om automatische `SessionStart`-routeringsinjectie uit te schakelen terwijl gevalideerde model-overrides behouden blijven, voeg je `session hook: off` toe aan je modeltabel of stel je `PSTACK_SESSION_HOOK=off` in.

| Hostplatform | Installatie | Slash-commandoformaat | Pad voor modelregelbestand | Project- en persoonlijke skillmappen | Upgrade- en verversingsnotities (`v0.15.51`) |
| --- | --- | --- | --- | --- | --- |
| Cursor | Draai `/add-plugin pstack` in chat, of voeg `qiwihui/pstack-all` toe als plugin-marketplace | `/poteto-mode` (`Option+Enter` of `Alt+Enter` schakelt permanente Custom Mode in) | `~/.cursor/rules/pstack-models.mdc` | `.cursor/skills/`, `~/.cursor/skills/` | Werk bij via de pluginmanager; draai `/setup-pstack` opnieuw wanneer standaard modeltoewijzingen veranderen om oude standaarden te verversen met behoud van eigen overschrijvingen. |
| Claude Code | Draai `/plugin marketplace add cursor/plugins`, daarna `/plugin install pstack@cursor-plugins` (of gebruik `qiwihui/pstack-all` / `npx pstack-all --only claude --yes`) | Met namespace `/pstack:<name>` (zoals `/pstack:poteto-mode`, `/pstack:setup-pstack`) | `~/.claude/rules/pstack-models.md` (`pstack-all` leest ook `.claude/pstack-models.md`) | Volgt de plugin- en regelpaden van Claude Code (zie `docs/harness/claude-code.md`) | Externe marketplaces laten auto-update standaard uit. Open `/plugin`, selecteer `cursor-plugins` onder **Marketplaces** en kies **enable auto-update**, of draai `claude plugin update pstack@cursor-plugins` (of `npx pstack-all --only claude --yes`). |
| Antigravity | Draai `npx pstack-all --only agy --yes` (of `agy plugin install ./harness/pstack/antigravity` of `./scripts/install-antigravity.sh`); installeert in `~/.gemini/config/plugins/pstack` of `.agents/plugins/pstack` | `/poteto-mode` (geen plugin-voorvoegsel) | `~/.gemini/config/pstack-models.md` (valt terug op `~/.gemini/config/rules/pstack-models.md`, vereist `trigger: always_on`) | `.agents/skills/` (workspace), `~/.gemini/config/skills/` (globaal) | De `pstack-all`-bundel verwijdert top-level `agents/` en routeert via `self` en `research` om 4x-quotumbelasting voor custom agents te vermijden, en levert een `SessionStart`-hook mee. Draai `/setup-pstack` opnieuw om `inherit`, `pro`, `flash` of `flash_lite` te controleren en start een nieuwe sessie. |
| Codex | Draai `codex plugin marketplace add qiwihui/pstack-all` en `codex plugin add pstack@pstack-all` (of `npx pstack-all --only codex --yes`) | `$pstack:<name>` of `/skills` | `${CODEX_HOME:-~/.codex}/pstack-models.md` | Gebruikt `.agents/plugins/marketplace.json` en `harness/pstack/codex/` | Draai `npx pstack-all --only codex --yes` opnieuw of gebruik de Codex-plugin-updater; bevat een `SessionStart`-routeringshook. |
| GitHub Copilot (CLI en App) | Draai `copilot plugin marketplace add qiwihui/pstack-all` en `copilot plugin install pstack@pstack-all` (of `npx pstack-all --only copilot --yes`) | Kale skillnaam of `/pstack:<name>` in CLI | `${COPILOT_HOME:-~/.copilot}/pstack-models.md` | Gebruikt `.github/plugin/marketplace.json` en `harness/pstack/copilot/` | Draai `npx pstack-all --only copilot --yes` opnieuw of gebruik de Copilot-plugin-updater; bevat een `SessionStart`-routeringshook. |
| Gedeeld `~/.agents/skills/` (Gemini CLI, DeepSeek Harness, Prime Agent) | Draai `npx pstack-all --only skills --yes` (voeg `--workspace <dir>` toe voor repo-lokale installatie) | Roep `poteto-mode` of losse skillnamen expliciet aan | Geen los regelbestand; voeg vaste instructies toe in `AGENTS.md` of `GEMINI.md` | `~/.agents/skills/` (globaal) of `<workspace>/.agents/skills/` | Maakt symlinks aan per skillmap zonder `SessionStart`-hook; draai `npx pstack-all --only skills --yes` opnieuw om te verversen. |

## Vervolgstappen

- Pas TLA+- en Lean 4-statecharts toe op echte concurrency- en state-machine-problemen: [Formele verificatie en statecharts](../how-to/08-formal-verification-and-statecharts.md).
- Combineer TypeScript-regels met multi-model review en parallel werk: [Parallel ontwikkelen en code review](../how-to/09-parallel-work-and-code-review.md).
- Leg teamstandaarden vast, schrijf eigen Skills en koppel bot-dashboards: [Teamstandaarden en eigen skills](../how-to/13-team-standards-and-custom-skills.md).
- Beheer tokenbudgetten, hostgrenzen en probleemoplossing bij de setup: [Kostengrenzen, upgrades en probleemoplossing](../how-to/14-cost-boundaries-and-troubleshooting.md).
