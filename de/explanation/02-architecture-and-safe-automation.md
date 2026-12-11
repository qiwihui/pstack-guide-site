---
title: "Architektur, Adapter und sichere Automatisierung"
lang: "de"
version: "pstack v0.15.51"
part: "Teil III · Parallele Arbeit, Auslieferung & Team-Betrieb"
chapter: "17"
canonical_html: "https://pstack.qiwihui.com/de/explanation/02-architecture-and-safe-automation.html"
markdown_url: "https://pstack.qiwihui.com/de/explanation/02-architecture-and-safe-automation.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Architektur, Adapter und sichere Automatisierung

Zu verstehen, wie `pstack` unter der Haube arbeitet, läuft auf drei Grundgedanken hinaus: wie der Router ein begrenztes Kontextfenster schützt, wie Modell-Routing und Host-Adapter Workflows werkzeugübergreifend portabel halten und warum technisches Wissen zuerst in der Codebasis verankert sein muss, bevor unbeaufsichtigte Automatisierung sicher wird.

## Der Lazy-Loading-Router `/poteto-mode` und Subagenten-Isolation

Das lokale `pstack` v0.15.51 liefert 60 Skill-Verzeichnisse (36 Aufgaben-Skills und 24 `principle-*`-Regeln), 22 Playbooks und 2 eingebaute Agenten aus. Alle davon vorab in jeden Chat zu laden verschlechtert das Schlussfolgern auf zwei Arten: Unbeteiligte Regeln konkurrieren um Aufmerksamkeit, und echte Quelldateien sowie Fehlerprotokolle werden zu früh komprimiert. Genau diesen Fehler verhindert `guard-the-context-window`.

Um diese Aufblähung zu vermeiden, arbeitet `/poteto-mode` als schlanker Router mit rund hundert Zeilen:

- **Standardmäßig still**: Abgesehen von `/setup-pstack` deklarieren Skills `disable-model-invocation: true`, sodass das Installieren des Plugins in normalen Gesprächsrunden nichts injiziert. Regeln laden erst, wenn du einen Skill explizit aufrufst oder ein passendes Playbook den entsprechenden Schritt erreicht.
- **Einzelrunde versus dauerhafter Modus**: Drückst du bei `/poteto-mode` Enter, gilt er für eine Nachricht und verblasst über spätere Züge. Startest du ihn als Custom Mode (Option+Enter auf dem Mac, Alt+Enter unter Windows oder Use as Mode), bleibt der Router über Züge hinweg aktiv, bis du ihn verlässt; die Eingabe `new task` ordnet mitten im Chat ein neues Playbook zu.
- **Klare Vierschicht-Grenzen**: Der Router führt für die 24 Prinzipien lediglich einen einzeiligen Trigger-Index mit. Er liest eine vollständige Prinzip-Datei erst, wenn ihre Bedingung greift (etwa das Lesen von `attack-the-premise` nach zwei gescheiterten Versuchen mit derselben Hypothese), und zitiert nur Prinzipien, die in diesem Lauf tatsächlich gelesen wurden.

| Komponente | Anzahl und Pfad | Kernverantwortung | Wann sie in den Kontext gelangt |
| --- | --- | --- | --- |
| Playbook | 22 Dateien in `poteto-mode/playbooks/` | Legt Schrittfolge und Verifikations-Gates fest | Nur 1 passende Datei lädt in die Checkliste |
| Prinzip | 24 Verzeichnisse unter `principle-*` | Begrenzt technische Abwägungen und Nachweise | Einzeiliger Index im Router; Volltext bei Auslösung |
| Skill | 36 eigenständige Skill-Verzeichnisse | Kapselt spezialisierte Aktionen wie Review oder Entwurf | Geladen bei explizitem Aufruf oder Playbook-Schritt |
| `poteto-agent` | Eingebauter Subagent in `agents/` | Übernimmt schwere Arbeit in einem isolierten Thread | Gestartet beim Delegieren von Recherche, Änderungen oder Review |

Der Haupt-Thread und `poteto-agent` bilden eine zweischichtige Grenze. Generische Subagenten kennen keine Slash-Command-Standards und driften leicht ab. `poteto-agent` beginnt mit der Erstzeilen-Anweisung, `worker.md` zu lesen, lädt die `SKILL.md` von `poteto-mode` sowie Host-Adapter-Regeln und liest Blatt-Prinzipien bei Bedarf nach. Bei großen Logs, Scans über viele Dateien oder parallelen Reviews übergibt der Parent Dateipfade statt roher Dumps, und der Subagent liefert nur kompakte Befunde und Nachweise zurück. Neue Aufgaben starten standardmäßig frische Subagenten; ein bestehender Worker wird nur wiederverwendet, um uncommittete Änderungen, einen isolierten Arbeitsbereich oder einen laufenden Prozess zu erhalten.

## Rollenbasiertes Modell-Routing und Multi-Host-Adapter

Jeden Schritt auf der tiefsten Reasoning-Stufe auszuführen verlangsamt Batch-Prüfungen und bläht den Token-Verbrauch auf, während durchgehend leichte Modelle komplexe Architektur- und Debugging-Aufgaben zerbrechen lassen. `/setup-pstack` ordnet 9 Rollen (markiert mit `# defaults: 3`) drei Gruppen zu: 5 Kernrollen für Entwicklung und Bewertung (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose`), 3 Rollen für Multi-Modell-Reviews und Bewertung (`arena runners`, `interrogate reviewers`, `arena cross-judge pool`) sowie 1 mechanische Ausführungs- und Verifikationsrolle (`swarm workers`).

Drei Budgets (`large` bei `xhigh`, `medium` bei `high`, `small` bei `medium`) deckeln jede Rolle bei `xhigh` und verschieben den Aufwand entlang `xhigh > high > medium > low`. Der Cross-Judge-Pool wählt in Listenreihenfolge einen anderen Anbieter als das Parent-Modell (Modelle desselben Anbieters bewerten sich niemals gegenseitig über Kreuz). Rollen mit `inherit-parent` oder `auto` folgen dem Parent-Chat-Modell und dienen niemals als Bewertungsinstanz.

Da `pstack`-Skills mit Cursor-Werkzeugnamen geschrieben sind, übersetzt ein Host-Adapter (Harness) Werkzeuge, Modellfelder und hostspezifische Fähigkeiten plattformübergreifend:

| Anpassungsbereich | Cursor (native Basis) | Claude Code | Antigravity |
| --- | --- | --- | --- |
| Befehlssyntax | Ohne Präfix, etwa `/poteto-mode` | Mit Präfix `pstack:`, etwa `/pstack:poteto-mode` | Ohne Präfix, etwa `/poteto-mode` |
| Modell-Regeldatei | `~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md` | `~/.gemini/config/rules/pstack-models.md` (erfordert `trigger: always_on`) |
| Modellauswahl | Exakter Slug oder `inherit-parent`/`auto` | Über den Claude-Code-Adapter abgebildet | Vier Stufen-Enums `inherit`, `pro`, `flash`, `flash_lite` (niemals Cursor-Slugs) |
| Subagenten und Isolation | `Task`, `poteto-agent`, `environment: "cloud"` | Über den Claude-Code-Adapter abgebildet | `invoke_subagent`, `self`/`research`/`poteto-agent`, `Workspace: "branch"` oder `"share"` |
| Nur-Host-Funktionen | Natives `/loop`, Bugbot, Automations | Gibt einen einzeiligen Überspring-Hinweis aus und fährt fort | Gibt `Skipped in Antigravity:` für Automations oder fehlende Bugbot-Checks aus; nutzt `gh` für PRs |

Explizite Degradierung hält denselben Entwicklungsprozess über mehrere Hosts hinweg funktionsfähig. Fähigkeiten mit nativen Entsprechungen werden sauber abgebildet (etwa `gh pr create` in Antigravity und unabhängige, rolleninstruierte Review-Agenten), während strikt hostspezifische Schritte transparent übersprungen werden, ohne den Workflow zu blockieren.

Um diesen Workflow ohne Änderungen an den Quelldateien auf weitere Agenten-Laufzeiten zu verteilen, spiegelt das Begleitprojekt [`pstack-all`](https://github.com/qiwihui/pstack-all) `cursor/plugins/pstack` unverändert (60 Skills und 2 Agenten) und erzeugt über eigenständige Adapter fünf Ziel-Bundles: `claude-code`, `antigravity`, `codex`, `copilot` sowie das gemeinsame `~/.agents/skills/` (`skills`). Harnesses mit Hook-Unterstützung bündeln ein `SessionStart`-Skript, das die `poteto-mode`-Routing-Anweisung injiziert und Überschreibungen der Modelltabelle per POSIX `awk` validiert. Da Antigravity benutzerdefinierte Plugin-Agenten unter `agents/` mit dem vierfachen Kontingentsatz abrechnet, lässt das Antigravity-Bundle das Top-Level-Verzeichnis `agents/` weg, verschiebt die Agenten-Prompts nach `references/agents/` und routet Subagenten über das eingebaute `self` und `research`.

## Codebasis als beständiges Gedächtnis und die vier Stufen zur sicheren Automatisierung

Chatfenster sind flüchtig. Sobald du einen neuen Thread öffnest, Kontext komprimierst oder parallele Worker startest, verschwinden mündliche Erinnerungen und frische Agenten kopieren den erstbesten Code, den sie öffnen. Gemäß `encode-lessons-in-structure` ruht beständiges Entwicklungswissen in fünf Repository-Trägern: Architektur- und statischen Prüfungen, projektlokalen Verifikations-Skills, verfeinerten Skills und Regeltabellen, wiederverwendbaren Kontrollskripten unter `build-the-lever` sowie auditierbaren `decisions.tsv`-Protokollen.

Nachtschleifen zu starten, bevor sich ein Repository selbst verifizieren kann, vervielfacht nur Nacharbeit. Sichere unbeaufsichtigte Automatisierung erfordert das Durchlaufen von vier Stufen in fester Reihenfolge:

1. **Direkte Verifikation**: Gehe den realen Pfad selbst ab oder begleite einen Agenten zuerst Ende-zu-Ende, damit du echte Ausgaben und Fehlersignale kennst, ohne jemals einen grünen Build oder reine Mocks als Ersatz zu akzeptieren.
2. **Reproduzierbarer Workflow**: Gib dem Agenten dieselben Verifikationssignale an die Hand, auf die du dich verlässt, indem du Prüfungen in einen lokalen Verifikations-Skill oder ein kleines Steuerungs-CLI (`build-the-lever`) verpackst, sodass sich jeder Schritt selbst beweist.
3. **Codebasis als gemeinsames Gedächtnis**: Verankere wiederkehrende Fehler in Typen, Lints und Modulgrenzen und lösche irreführenden Legacy-Code, damit Übergaben niemals von der Chat-Historie abhängen. Die genauen Schritte findest du unter [Teamstandards und eigene Skills](../how-to/13-team-standards-and-custom-skills.md).
4. **Sichere unbeaufsichtigte Automatisierung**: Erst wenn die ersten drei Stufen tragen, solltest du Nachtschleifen oder Warteschlangen mit prüfbaren Abschlussprädikaten laufen lassen. Kombiniere sie mit `make-operations-idempotent` (aktuellen Zustand vor dem Anwenden von Deltas lesen, Dateien atomar austauschen, veraltete Locks bereinigen), sodass Abstürze und Wiederholungsversuche gegen genau einen gültigen Zustand konvergieren. Konkrete Prompts stehen unter [Autonome Läufe über Nacht, Pausieren und Übergabe](../how-to/12-overnight-and-handover.md).

## Wie es weitergeht

- Noch einmal nachlesen, warum Verifikation vor paralleler Skalierung kommt: [Warum Verifikation vor Skalierung kommt](./01-why-verification-precedes-scale.md)
- Nachtschleifen, Pausieren und Übergaben in der Praxis anwenden: [Autonome Läufe über Nacht, Pausieren und Übergabe](../how-to/12-overnight-and-handover.md)
- Wiederkehrende Fehler in Repo-Struktur und eigene Skills überführen: [Teamstandards und eigene Skills](../how-to/13-team-standards-and-custom-skills.md)
- Kostengrenzen, Ausstiegskriterien und Fehlerbehebungs-FAQ prüfen: [Kostengrenzen, Upgrades und FAQ zur Fehlerbehebung](../how-to/14-cost-boundaries-and-troubleshooting.md)
- `pstack` mit `/grill-me`, Superpowers, gstack und spezifikationsgetriebenen Workflows vergleichen: [`pstack` im Vergleich zu etablierten KI-Engineering-Workflows](./03-comparing-ai-engineering-workflows.md)
