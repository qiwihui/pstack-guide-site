---
title: "pstack im Vergleich zu etablierten KI-Engineering-Workflows"
lang: "de"
version: "pstack v0.15.51"
part: "Teil III · Parallele Arbeit, Auslieferung & Team-Betrieb"
chapter: "18"
canonical_html: "https://pstack.qiwihui.com/de/explanation/03-comparing-ai-engineering-workflows.html"
markdown_url: "https://pstack.qiwihui.com/de/explanation/03-comparing-ai-engineering-workflows.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# `pstack` im Vergleich zu etablierten KI-Engineering-Workflows

Sobald ein Team über spontanes Chat-Prompting hinauswächst, stellt sich als Nächstes die Frage, welcher Engineering-Harness die verlässlichsten Ergebnisse liefert. Neben `pstack` sind mehrere Open-Source-Workflows weit verbreitet: Matt Pococks `mattpocock/skills` (zentriert auf `/grill-me`), `obra/superpowers`, `garrytan/gstack`, `EveryInc/compound-engineering-plugin` sowie spezifikationsgetriebene Werkzeuge wie `github/spec-kit` und `BMAD-METHOD`.

Alle lehnen unkontrolliertes Vibe-Coding ab, doch jeder optimiert einen anderen Engpass und speichert Erkenntnisse anders. Zu verstehen, wo die jeweiligen Stärken liegen, erleichtert die Entscheidung, wann `pstack` allein passt und wann sich Stärken zwischen Werkzeugen kombinieren lassen.

## Überblick über sechs etablierte Workflows

| Framework | Einstiegspunkt und charakteristische Befehle | Stärkste Phase | Wie Erkenntnisse erhalten bleiben | Beste Eignung |
| --- | --- | --- | --- | --- |
| `pstack` (Lauren Tan) | Einzelner `/poteto-mode`-Router, der 22 Playbooks, 36 Skills und 24 Prinzipien lädt | Laufzeitnachweis, Brownfield-Debugging/Profiling, Multi-Modell-Review (`/interrogate`, `/arena`), TLA+/Lean 4 | Vierstufige `/correct`-Leiter: zuerst Codestruktur, Typen und Tests; Prosa-Regeln zuletzt | Komplexe Bestands-Codebasen, Auslieferung mit hoher Zuverlässigkeit, Teams mit Bedarf an Bug-/Perf-/Refactor-/Nachtlauf-Abdeckung in einem System |
| `mattpocock/skills` (Matt Pocock) | `/grill-me` -> `/to-spec` -> `/to-tickets` -> `/tdd` -> `/code-review` | Interview vor dem Code entlang eines Entscheidungsbaums mit empfohlenen Antworten bis zur vollständigen Klarheit | `/grill-with-docs` schreibt ADRs und Glossareinträge ins Repo | Unklare Spezifikationen und offene API-Grenzen, bei denen Abstimmung vor dem Programmieren nötig ist |
| `obra/superpowers` (Jesse Vincent) | `brainstorming` -> `writing-plans` -> `subagent-driven-development` -> TDD | Harte Prozess-Gates: atomare Aufgaben von 2 bis 5 Minuten, frischer Subagent pro Aufgabe, striktes Red-Green-TDD | Modulare Markdown-Skills und zweistufiges Review (Spec-Konformität, dann Codequalität) | Testgestützte Repositories, in denen strikte TDD-Disziplin verhindert, dass Agenten Tests überspringen |
| `garrytan/gstack` (Garry Tan / YC) | `/office-hours`, `/plan-ceo-review` -> `/review` -> `/browse`, `/qa` -> `/ship` | Produkt-/CEO-Einordnung plus ein persistenter Chromium-Daemon (`/browse`) für Live-End-to-End-UI-QA | Rollenbasierte `SKILL.md`-Befehle und nachweisgestützte PR-/CHANGELOG-Auslieferung | Web-/SaaS-Startups mit Fokus auf Verifikation auf Browser-Ebene und schnellen Releases |
| `compound-engineering` (EveryInc) | `/ce-explain` -> `/ce-plan` -> `/ce-work` -> `review` -> `/ce-compound` | Nachgeschaltete Verdichtungsschleife, die Erkenntnisse erfasst, sodass künftige Planungen sie automatisch abrufen | YAML-indizierte Notizen unter `docs/solutions/` plus Repository-Instruktionsdateien | Langlebige Produkt-Repos, die durchsuchbares institutionelles Wissen über die Zeit aufbauen wollen |
| `github/spec-kit` & `BMAD-METHOD` | `/specify` -> Plan -> Tasks (Spec Kit); agiles Multi-Persona-Team (BMAD) | Spec-Driven Development (SDD), das abgenommene formale Baupläne vor der Codegenerierung erzwingt | Versionierte Markdown-Spec-Artefakte oder agile YAML-Baupläne | Greenfield-Module von 0 auf 1, Multi-Tool-Standardisierung über mehr als 40 Assistenten (Spec Kit) oder vollständige agile Rollensimulation (BMAD) |

## Detailvergleich: Worin sich jedes System von `pstack` unterscheidet

### 1. Im Vergleich zu Matt Pococks `/grill-me` (`mattpocock/skills`)

Beide Systeme zielen auf dieselbe Grundursache: einen Agenten Code schreiben zu lassen, bevor Erwartungen geklärt sind.

`/grill-me` arbeitet einen abhängigkeitsgeordneten Entscheidungsbaum ab. Es verfolgt die Entscheidungsfront, stellt nur Fragen, deren Voraussetzungen geklärt sind, und liefert zu jedem Punkt eine empfohlene Antwort, sodass Mensch und Agent versteckte Annahmen ausräumen, bevor `/to-spec` und `/to-tickets` laufen.

Auch `pstack` bietet Einordnung vor dem Code über `/in-your-own-words`, `/sharpen`, `/reframe` und Vertragsdesign, zieht bei technischen Entscheidungen aber eine klare Grenze: Alles, was ein Experiment klären kann, soll über einen minimalen Prototyp geprüft statt im Chat diskutiert werden; dem Menschen bleiben nur echte Produktpräferenzen, und der Großteil der Strenge verlagert sich auf Laufzeitverifikation und adversarielles Review.

Beide lassen sich sauber kombinieren: Führe zuerst `/grill-me` aus, wenn das Produktverhalten noch vage ist, und übergib die geklärte Spezifikation anschließend an `/poteto-mode` für Umsetzung, Verifikation und PR-Auslieferung.

### 2. Im Vergleich zu `obra/superpowers`

Beide Frameworks isolieren Kontext über Subagenten, nutzen `git worktree`-Branches und planen vor Änderungen. Ihr Hauptunterschied liegt in der TDD-Striktheit und Aufgabengranularität.

`superpowers` macht Red-Green-TDD zu einer unumstößlichen Regel (Produktionscode vor einem fehlschlagenden Test zu schreiben erfordert Löschen und Neustart) und schneidet Arbeit in Aufgaben von 2 bis 5 Minuten, die frische Einzelaufgaben-Subagenten unter einem zweistufigen Review aus Spec- und Qualitätsprüfung ausführen.

`/tdd` von `pstack` folgt "lieber kein neuer Test als ein schlechter Test": Schreibe zuerst einen fehlschlagenden Test, wenn eine leichtgewichtige lokale Testsuite existiert, verzichte aber bei schwerem Scaffolding oder UI-Pfaden auf brüchige gemockte Unit-Tests zugunsten echter Laufzeit-Verifikationsskripte (`/create-verification-skill`), ergänzt durch Profiling (`trace-forensics`) und formale Zustandsdiagramme (TLA+ / Lean 4).

### 3. Im Vergleich zu `garrytan/gstack`

Beide lehnen "kompiliert fehlerfrei" als Ziellinie ab und verlangen vor der Auslieferung echte Laufzeitnachweise.

`gstack` bündelt Startup-Engineering-Rollen (`/office-hours`, `/plan-ceo-review`, `/plan-eng-review`, `/review`, `/qa`, `/ship`) zusammen mit einem persistenten lokalen Browser-Daemon (`/browse`) und verschafft Web- und SaaS-Teams damit einen sofort einsatzbereiten Browser-QA-Workflow.

`pstack` bleibt als allgemeiner Engineering-Harness laufzeitagnostisch: Es bindet Browser-Prüfungen ein, wenn ein Projekt sie braucht, deckt zugleich aber auch Latenz-Profiling auf niedriger Ebene, formale Nebenläufigkeitsbeweise und unbeaufsichtigte mehrstündige Läufe ab.

### 4. Im Vergleich zu `EveryInc/compound-engineering-plugin`

Beide gehen davon aus, dass Gesprächsgedächtnis über Sitzungsgrenzen hinweg versagt, und bestehen darauf, Erkenntnisse ins Repository zurückzuführen.

`compound-engineering` hebt `/ce-compound` als expliziten Abschlussschritt hervor, schreibt strukturierte Notizen mit YAML-Metadaten nach `docs/solutions/` und aktualisiert Regeldateien, sodass spätere `/ce-plan`-Läufe passende frühere Korrekturen abrufen.

`/correct` von `pstack` folgt einer vierstufigen Hierarchie, die strukturelle Codeänderungen, Typeinschränkungen, Tests und deterministische Skripte an erste Stelle setzt und geschriebene Regeln für die KI als letztes Mittel behandelt. Das eine System fokussiert auf durchsuchbare Teamdokumentation, das andere auf mechanische Prävention im Code.

### 5. Im Vergleich zu `github/spec-kit` und `BMAD-METHOD`

Beide stehen für die spezifikationsgetriebene Schule und ersetzen Ad-hoc-Chats durch explizite Entwurfsphasen. `github/spec-kit` kombiniert ein leichtgewichtiges `specify`-CLI und eine Markdown-Pipeline mit über 40 Coding-Assistenten, während `BMAD-METHOD` die Personas Architect, PM, Dev und QA rund um YAML-Baupläne orchestriert.

Diese Struktur passt zu Greenfield-Modulen von 0 auf 1, bei denen formale Dokumentation ein ausdrückliches Lieferobjekt ist. Für die tägliche Wartung an Bestandssystemen, etwa beim Triagieren einer Regression, beim Profiling eines langsamen Endpunkts, beim Bewahren externen Verhaltens während eines Refactorings oder beim Beantworten von PR-Review-Threads, erzeugt ein voller Spezifikationszyklus pro Aufgabe hohen Overhead. Der Einzeleinstiegs-Router von `pstack` lädt bei Bedarf nur das passende Playbook für schnellere Aufgabenwechsel.

## Wie man auswählt und kombiniert

Wenn du dich für genau einen primären Harness entscheidest:

- **Tägliche Brownfield-Entwicklung, Performance-Tuning und skeptisches Review**: Starte mit `pstack`.
- **Produktiteration von 0 auf 1 im Web-/SaaS-Bereich mit Fokus auf Live-UI-QA**: Ziehe `gstack` in Betracht.
- **Strikte Unit-Test-First-Disziplin in Greenfield- oder testintensiven Repos**: Sieh dir `obra/superpowers` an.
- **Formale Spezifikationshaltung über gemischte IDE-/CLI-Stacks hinweg**: Evaluiere `github/spec-kit` oder `BMAD-METHOD`.
- **Langfristig durchsuchbare technische Wissensbasis**: Übernimm Muster aus `compound-engineering`.

In der Praxis kombinieren Teams oft jeweils die stärkste Phase, ohne zwei vollständige Pipelines zu pflegen:

1. **Klärung vorab**: Führe `/grill-me` (oder `/office-hours` von `gstack`) aus, wenn Anforderungen und Produktgrenzen noch unscharf sind.
2. **Umsetzung und Verifikation**: Übergib die geklärte Vorgabe an `/poteto-mode` für Prototypen, Implementierung, Laufzeitprüfungen und `/interrogate`-Review.
3. **Nachhaltiges Lernen**: Überführe wiederholbare Programmierfehler mit `/correct` von `pstack` in strukturelle Prüfungen und halte breiteren Fach- oder Betriebskontext nach dem Muster von `compound-engineering` in Repo-Dokumentation fest.

## Wie es weitergeht

- Einzeleinstiegs-Routing und die vier Stufen sicherer Automatisierung nachlesen: [Architektur und die vier Stufen sicherer Automatisierung](02-architecture-and-safe-automation.md)
- Verträge und Prototypen vor dem Programmieren festzurren: [Design-Verträge, Annahmen hinterfragen und Prototypen](../how-to/03-design-contracts-and-prototypes.md)
- Wiederkehrende Erkenntnisse in Codebasis-Leitplanken und eigene Skills überführen: [Teamstandards, `/correct` und eigene Skills](../how-to/13-team-standards-and-custom-skills.md)
- Prüfen, wann schwere Workflows nicht nötig sind und wie man Kosten steuert: [Wann man `pstack` nicht nutzt, Kostenkontrolle und FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md)
