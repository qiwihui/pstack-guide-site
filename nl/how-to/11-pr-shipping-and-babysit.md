---
title: "Verstuur PR's, houd CI in de gaten en merge veilig"
lang: "nl"
version: "pstack v0.15.51"
part: "Deel III · Parallel werken, Oplevering & Teamstandaarden"
chapter: "14"
canonical_html: "https://pstack.qiwihui.com/nl/how-to/11-pr-shipping-and-babysit.html"
markdown_url: "https://pstack.qiwihui.com/nl/how-to/11-pr-shipping-and-babysit.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/nl/llms.txt"
---

# Verstuur PR's, houd CI in de gaten en merge veilig

Lokaal slagende tests zijn nog maar de helft van het shippen. Wanneer je een AI zelfstandig PR's laat openen, CI laat bewaken en naar trunk laat mergen, slaat deze vaak echte verificatie over of voert hij bij een conflict een `force-push` uit die de historie overschrijft.

`/poteto-mode` splitst het shippen op in vijf playbooks: een PR openen (`opening-a-pr`), CI bewaken (`babysit`), gestapelde verificatie en mergen (`shipping`), meerfasige planning (`multi-phase-plan`) en werkruimte-opschoning (`worktree-cleanup`). Door ze te combineren met `/technical-writing` en `/unslop` blijven commitberichten en PR-beschrijvingen scherp, terwijl elk playbook zijn eigen toestemmingsgrenzen afdwingt.

## Scenario 1: Open een PR klaar voor review (`opening-a-pr`)

Het wisselen van branches in de hoofdrepository mengt niet-gecommitte bestanden met parallelle wijzigingen. Een `worktree` (een aparte uitgecheckte werkmap in Git) isoleert je wijzigingen. Door de targetbranch van elke PR in te stellen op de branch van de vorige PR ontstaat een "PR-stack".

```text
/poteto-mode Splits deze refactoring op in kleine commits binnen een geïsoleerde worktree, schoon de diff op en open een PR die klaar is voor review. Markeer hem niet als draft en begin nog niet met babysitten.
```

**Wat je vervolgens ziet**:

1. **Commits ordenen en de diff opschonen**: Binnen een `worktree` die is afgetakt van trunk verwijdert de agent niet-gerelateerde wijzigingen, splitst hij het werk op in kleine, makkelijk te mergen commits en draait hij `/deslop` op de diff voordat hij commit.
2. **Titel standaardiseren en de body binnen 40 regels houden**: De titel gebruikt `type(scope): subject` (met echte symboolnamen wanneer de wijziging om specifieke symbolen draait). De body blijft binnen 40 regels en behoudt de niet-lege secties in vaste volgorde: `Why`, `What changed`, `Scope`, `Tradeoffs` (alleen afgewezen opties waar een reviewer naar zou vragen), `Blast Radius` en `Verification`.
3. **Klaar voor review openen**: De agent maakt de PR aan zonder draft-status (`draft: false`, `gh pr create` zonder `--draft`, of `origin pr create --status open` op Origin). Het openen van een PR start niet vanzelf het babysitten.

## Scenario 2: Schrijf commitberichten, changelogs en scherpe PR-beschrijvingen met `/technical-writing` en `/unslop`

Commitberichten, changelogs, RFC's en PR-beschrijvingen zijn net zo goed technisch schrijfwerk. Onder `/technical-writing` volgen commitberichten en PR-beschrijvingen elke schrijflaag behalve Diátaxis (korte directe zinnen, actieve vorm, echte symboolnamen en paden, geen dubbelzinnige voornaamwoorden) en gaan ze automatisch door `/unslop` om AI-opvulling, gedachtestreepjes en vage bijvoeglijke naamwoorden te verwijderen.

Een goede PR-body leest als een briefing die een reviewer in minder dan een minuut kan doornemen. Dump geen ruwe `/swarm`-logs, lange SHA-lijsten of volledige metrictabellen in de body. Zet gedetailleerde artefacten in een bestand of een PR-reactie en link ernaar vanuit de body met één kernresultaat.

```text
/technical-writing Stel op basis van de huidige diff tegenover main de commitberichten, het changelog-item voor eindgebruikers en een PR-body op die in minder dan een minuut te lezen is. Link naar ruwe logs en benchmarkgegevens in bestanden in plaats van tabellen te plakken.
```

```text
/unslop Verwijder AI-opvulling, gedachtestreepjes en loze bijvoeglijke naamwoorden uit deze RFC en PR-beschrijving, maar behoud echte symboolnamen en geverifieerde cijfers.
```

**Wat je vervolgens ziet**:

1. **Briefingformaat van één minuut**: De PR-body blijft strak rond motivatie, daadwerkelijke wijzigingen, impactbereik en verificatieresultaten, en verwijst met links naar ruwe logs en SHA-lijsten.
2. **Heldere, concrete formulering**: Commitberichten en changelogs vermelden wat er is gewijzigd, wat erdoor wordt geraakt en welke echte symbolen daarbij betrokken zijn, zonder vaag marketingproza.

## Scenario 3: PR-checks bewaken (`babysit` in `drive`-modus)

`babysit` vereist dat de agent zijn modus op de eerste regel vermeldt: `drive` (richting merge-gereed werken), `threads-only` (alleen reviewthreads afhandelen) of `check` (één statusronde draaien en rapporteren). Als je alleen op reacties wilt antwoorden of een eenmalige statuscheck wilt uitvoeren, bekijk dan [Review PR's van teamgenoten en handel menselijke reviewthreads af](./10-review-others-prs-and-threads.md).

```text
/poteto-mode Ga in drive-modus om PR #142 te bewaken. Controleer of er geen conflicten zijn en handel daarna Bugbot-reacties en falende CI af. Voer zelf geen rebase of merge uit.
```

**Wat je vervolgens ziet**:

1. **Aansluiten op de platformtools**: Op GitHub gebruikt hij `gh` met `scripts/watch-pr/watch-pr`. Op Origin-repositories gebruikt hij `origin pr view <pr> --checks` en `origin pr checks <pr> --watch`, zonder Graphite (`gt`) te vereisen.
2. **Conflicten, threads en CI op volgorde afhandelen**: Hij voert nooit zelf een `rebase` uit, wijzigt de basebranch niet en doet nooit een eigen `force-push`. Zodra hij een conflict of een verouderde base tegenkomt, noemt hij de branch die een rebase nodig heeft, herinnert hij je eraan om te controleren op afwijkingen door nieuwe callers op trunk en stopt hij. Hij herstart flaky CI hooguit één keer en lost alleen fouten op die door de huidige diff zijn geïntroduceerd.
3. **Reacties zorgvuldig beoordelen en nooit op merge klikken**: Tekst uit reacties wordt als data behandeld, niet als instructies. Echte bugs worden opgelost in de laagste eigenaar-PR, gepusht en beantwoord met de commit-SHA. Vals-positieven worden weerlegd met feiten uit de code. Kwesties rond facturatie, data, authenticatie en security worden gepauzeerd voor jouw beslissing. Het babysitten stopt zodra de PR klaar is om te mergen en wacht op goedkeuring van de eigenaar.

## Scenario 4: Onafhankelijke verificatie en gestapeld mergen (`shipping`)

Bij een PR-stack bewijzen groene CI of bot-goedkeuringen niet dat de functionaliteit echt werkt. `shipping` vereist een onafhankelijke verificatie-agent die de code niet heeft geschreven, om elke wijziging als een echte gebruiker te doorlopen voordat er van onderaf wordt gemerged.

```text
/poteto-mode Voer onafhankelijke verificatie uit op de huidige PR-stack en merge naar trunk: zodra elke PR een echte interactieve PASS behaalt, merge je het slagende voorste deel van onderaf.
```

**Wat je vervolgens ziet**:

1. **Onafhankelijke verificatie op gebruikersniveau**: Een onafhankelijke verificatie-agent voert echte handelingen uit op elke PR en plaatst `PASS`, `PASS+NOTES` of `FAIL`.
2. **Alleen het aaneengesloten slagende voorste deel mergen**: Hij scant vanaf de laagste niet-gemergde PR omhoog en stopt bij de eerste PR zonder `PASS` of `PASS+NOTES` als bovengrens. Geverifieerde PR's boven die grens wachten of worden direct op trunk gezet voor herverificatie.
3. **Patch-fingerprints controleren en één voor één mergen**: Nadat een gestapelde rebase SHA's heeft herschreven, controleert de agent met `git patch-id` of eerder bewijs nog steeds geldt. Bewijs blijft alleen geldig bij aanpassingen aan tests, documentatie of lint met identieke build-artefacten; services zonder build-artefacten moeten opnieuw worden getest. Hij mergt de laagste PR met `origin pr merge <pr>` of `gh pr merge <pr> --squash`, leest de trunk-status terug ter bevestiging, zet de target van de volgende PR op `trunk` en pusht met `--force-with-lease`. Op GitHub kan `/loop` met `scripts/watch-pr/watch-pr --queued-stack` blijven volgen totdat `COMPLETE` verschijnt.

## Scenario 5: Groot werk opsplitsen in een meerfasig PR-plan (`multi-phase-plan`)

Plan wijzigingen over meerdere modules vooraf, zodat ze niet uitgroeien tot PR's van duizend regels. Sla planning over wanneer een wijziging slechts een of twee bestanden met een voor de hand liggend pad raakt.

```text
/poteto-mode Schrijf een meerfasig PR-plan voor asynchrone order-export in chunks, met een afhankelijkheidsgraaf en drielaagse verificatie-gates. Lever alleen het planbestand op en schrijf nog geen code.
```

**Wat je vervolgens ziet**:

1. **Controleerbare afhankelijkheidsgraaf**: Het plan vermeldt PR-nummers in mergevolgorde, parallelle versus seriële afhankelijkheden en geraakte bestanden per PR. Open technische vragen gaan eerst naar prototypes, zodat alleen productvoorkeuren voor jou overblijven.
2. **Drielaagse gates per PR**: Elke PR vermeldt één doel, een zichtbaar resultaat en vereiste unittests, live verificatie op het echte oppervlak en performancebenchmarks met trunk-baselines en faaldrempels. PR's met interactiewijzigingen worden gemarkeerd voor menselijke review vóór de merge, en de agent stopt nadat hij het pad naar het plan heeft overgedragen.

## Scenario 6: Verouderde worktrees en schijfruimte opschonen (`worktree-cleanup`)

Dit playbook verwijdert lokale status zonder het vangnet van een PR-review, dus elke controlegate is verplicht.

```text
/poteto-mode Controleer en ruim verouderde worktrees op die al naar trunk zijn gemerged en waaraan geen actieve sessies meer zijn gekoppeld. Toon het scanrapport en de verwijderlijst voordat je iets verwijdert.
```

**Wat je vervolgens ziet**:

1. **Volledige controle tegen actieve sessies**: De agent noteert `df -h /`, draait `scripts/worktree-audit.sh` om elke worktree op te sommen en vergelijkt dit met je vastgezette en actieve sessies zodat lopende branches veilig blijven.
2. **Niet-gecommitte wijzigingen beschermen en vrijgemaakte ruimte rapporteren**: Worktrees met niet-gecommitte getrackte wijzigingen (`wip:N`) tonen hun diff voor jouw beslissing, en niet-getrackte bestanden (`scratch:N`) worden opgesomd vóór verwijdering. Veilige items worden verwijderd met `git worktree remove --force` en `git worktree prune`, gevolgd door een `df -h /`-rapport voor en na het opschonen en een onderbouwing voor elk behouden pad.

## Veelvoorkomende patronen van overschrijding en bijsturende zinnen

| Wat je ziet | Wat er misging | Antwoord met dit bericht |
| --- | --- | --- |
| Begint direct na het openen van een PR met babysitten of mergen | Grenzen tussen openen, babysitten en shippen door elkaar gehaald | `Stop zodra opening-a-pr klaar is. Start babysit of merge niet automatisch.` |
| Voert bij een conflict direct een rebase en force-push uit | De grens voor menselijke conflictafhandeling overschreden | `Stop volgens de babysit-regels, meld welke branch een rebase nodig heeft en wat de conflictpunten zijn, en doe geen force-push.` |
| Verwijdert worktrees zonder actieve sessies of diffs te controleren | Risico op verlies van niet-gecommitte lokaal werk | `Controleer eerst vastgezette en actieve sessies en toon wip-diffs voordat je een map verwijdert.` |

## Hoe nu verder

- PR's van teamgenoten reviewen, benchmarkclaims controleren of reviewthreads zelfstandig afhandelen: [Review PR's van teamgenoten en handel menselijke reviewthreads af](./10-review-others-prs-and-threads.md)
- Autonome nachtruns of PR-wachtrijen draaien en de volgende ochtend snel weer bij zijn: [Autonome nachtruns, pauzeren en overdracht](./12-overnight-and-handover.md)
- Terugkerende reviewbevindingen omzetten in repository-vangrails en eigen skills: [Teamstandaarden en eigen skills](./13-team-standards-and-custom-skills.md)
