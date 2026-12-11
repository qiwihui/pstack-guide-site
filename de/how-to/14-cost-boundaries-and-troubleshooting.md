---
title: "Kostengrenzen, Upgrades und FAQ zur Fehlerbehebung"
lang: "de"
version: "pstack v0.15.51"
part: "Teil III · Parallele Arbeit, Auslieferung & Team-Betrieb"
chapter: "19"
canonical_html: "https://pstack.qiwihui.com/de/how-to/14-cost-boundaries-and-troubleshooting.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/14-cost-boundaries-and-troubleshooting.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Kostengrenzen, Upgrades und FAQ zur Fehlerbehebung

`pstack` tauscht zusätzliche Tokens und Laufzeit gegen Subagenten, unabhängige Verifikation und Multi-Modell-Review-Panels. Den vollen Workflow auf eine Einzeilen-Korrektur anzuwenden verbrennt Kontingent und bremst dich ohne Gegenwert aus.

Diese Anleitung gibt dir vier operative Leitplanken: wann du `/poteto-mode` überspringst oder verlässt, wie du Token- und Modellkosten im Griff behältst, wie du `/poteto-help` für kostenfreies Routing und FAQ-Fehlerbehebung nutzt und was du beim Upgrade auf `v0.15.51` prüfst.

## Wann du `/poteto-mode` nicht nutzt und wie du aussteigst

Spare dir `/poteto-mode` für Aufgaben, die wirklich strikte Verifikation, mehrstufige Planung oder schwer umkehrbare Änderungen erfordern. Bleibe im normalen Chat bei:

- **Kleinen, offensichtlichen Änderungen**: Tippfehler korrigieren, eine einzelne Konfigurationszeile anpassen, eine eindeutige Umbenennung anwenden oder einfache Formatierung.
- **Reinen Verständnisfragen**: kurze Syntaxchecks, Begriffsklärungen oder das Lesen einiger Zeilen, ohne Code zu ändern oder ein technisches Urteil auszuliefern.

Hast du `/poteto-mode` als dauerhaften Custom Mode gestartet (Option+Enter auf dem Mac, Alt+Enter unter Windows oder Use as Mode), hast du drei Möglichkeiten zum Ausstieg:

1. Beende den Custom Mode in der Oberfläche, um zum normalen Chat zurückzukehren.
2. Bleibe beim Zielwechsel im selben Chat, indem du `new task` sagst, um ein neues Playbook zuzuordnen, oder dem Agenten mitteilst, dass dieser Zug den Modus nicht braucht.
3. Für einmalige Strenge starte `/poteto-mode` stattdessen mit normalem Enter, sodass er nur an einer Nachricht hängt und in späteren Zügen von selbst verblasst.

## Token- und Modellkosten im Griff behalten

Zusätzlicher Token-Verbrauch in `pstack` entsteht durch Subagenten und Review-Panels. Senke Kosten mit vier direkten Hebeln:

1. **Reasoning-Budget senken oder Chat- und Worker-Modelle trennen**: Führe `/setup-pstack` erneut aus und wechsle vom Standardbudget `large` (`xhigh`) auf `medium` (`high`) oder `small` (`medium`). Ein starkes Modell im Haupt-Chat mit günstigeren, schnelleren Modellen in Code- oder Worker-Rollen ist eine praxisnahe Aufteilung.
2. **Review-Panel-Listen kürzen**: Jeder Eintrag in `arena runners` oder `interrogate reviewers` startet einen Subagenten, einschließlich der Aliase `auto` oder `inherit-parent`. Ein Dreier-Panel auf zwei Modelle zu kürzen senkt die Panel-Kosten sofort um ein Drittel.
3. **`auto` oder `inherit-parent` für das Chat-Modell nutzen**: Unkritische Rollen auf `auto` oder `inherit-parent` zu setzen verzichtet auf ein eigenes Modell-Override, sodass Subagenten auf deinem Parent-Chat-Modell laufen statt einen schwereren Slug nachzuladen.
4. **Routineprüfungen und `/swarm` an schnellere Stufen delegieren**: Weise `swarm workers` einer schnelleren Stufe zu (`flash` oder `flash_lite` in Antigravity für mechanische Scans und Batch-Prüfungen) und reserviere tiefes Reasoning für Ursachenanalyse und Architekturentscheidungen.

```text
/setup-pstack Senke das Standardbudget auf medium und kürze interrogate reviewers auf zwei Modelle, während meine eigenen Überschreibungen für Code-Rollen erhalten bleiben.
```

## Kostenfreies Routing und Fehlerbehebung mit `/poteto-help`

Wenn du unsicher bist, welcher Skill passt oder wie ein Workflow zu konfigurieren ist, frage zuerst `/poteto-help`. Es liefert eine Antwort, einen kopierfertigen Prompt und einen Quelllink, **ohne die Arbeit zu starten**, sodass du keine Workflow-Tokens ausgibst, bevor der Plan bestätigt ist.

```text
/poteto-help Ich möchte den kleinen PR eines Teammitglieds prüfen und die behauptete Geschwindigkeitssteigerung kontrollieren. Welche zwei Befehle sollte ich nutzen? Gib mir nur die Empfehlung und Prompts und starte die Arbeit nicht.
```

Wenn ein Lauf schiefgeht oder ein Host-Setup sich unerwartet verhält, ordne das Symptom in dieser FAQ zu:

| Symptom | Ursache | Lösung |
| --- | --- | --- |
| `/poteto-mode` griff nach einigen Zügen nicht mehr | Mit normalem Enter gestartet, was nur für eine Nachricht gilt | Starte ihn als Custom Mode (Option+Enter auf dem Mac, Alt+Enter unter Windows) oder stelle jeder neuen Aufgabe `/poteto-mode` voran. |
| Eine Nebenfrage wurde als nächster Schritt der letzten Aufgabe behandelt | Noch innerhalb des aktiven Playbook-Kontexts | Sage `new task` oder erkläre, dass dieser Zug den Modus nicht braucht. |
| Neue Modellauswahlen aus `/setup-pstack` zeigten keine Wirkung | Die Modellregel wird nur bei neuen Sitzungen geladen | Öffne einen frischen Chat und starte die Aufgabe erneut. |
| Der Token-Verbrauch ist deutlich höher als erwartet | Hohes Reasoning-Budget oder breite Review-Panels | Führe `/setup-pstack` mit `medium` oder `small` erneut aus, kürze Panel-Listen und verzichte bei trivialen Änderungen auf `/poteto-mode`. |
| Ein Skill wurde nicht automatisch geladen | Jeder Skill außer `/setup-pstack` setzt `disable-model-invocation: true` | Tippe `/<skill>` explizit ein oder lasse `/poteto-mode` ihn über einen Playbook-Schritt aufrufen. |
| `/poteto-mode` wird in Claude Code nicht gefunden | Claude Code versieht Plugin-Befehle mit einem Namensraum-Präfix | Nutze das Präfix `pstack:`, etwa `/pstack:poteto-mode` und `/pstack:setup-pstack`. |
| Modellregeln werden in Antigravity ignoriert | Antigravity liest kein `.mdc` und verwirft Regeln ohne `trigger: always_on` | Prüfe, dass `~/.gemini/config/rules/pstack-models.md` mit `trigger: always_on` im YAML-Frontmatter existiert. |
| Parallele Subagenten haben gegenseitig Dateien überschrieben | Mehrere schreibende Agenten teilten sich ein Arbeitsverzeichnis | Gib jedem schreibenden Agenten einen eigenen Git-Worktree oder führe sie in isolierten Branch- oder Cloud-Workspaces aus. |
| Fehler durch Worktree-Lockdateien oder Verzeichniskonflikte | Veraltete Locks oder zurückgebliebene Worktrees eines abgebrochenen Laufs | Prüfe mit `git worktree list`, dass keine laufende Sitzung ihn besitzt, und bereinige anschließend über `worktree-cleanup` und `git worktree prune`. |
| Ein Nachtlauf blieb beschäftigt, stellte aber nichts fertig | `/loop` erhielt eine Zeitdauer statt einer Pass/Fail-Prüfung | Ersetze das Timer-Ziel durch ein per Befehl prüfbares Abschlussprädikat (etwa grüne Tests und null Legacy-Aufrufer). |
| Die Antwort behauptete Erfolg allein aufgrund eines grünen Builds | Verstoß gegen das Prinzip `prove-it-works` | Antworte: `Wende prove-it-works an und zeige mir die reale Befehlsausgabe, den Live-Ablauf oder den gespeicherten Zustand.` |
| Subagenten-Timeout oder erschöpftes Kontingent | Zu große Shards oder erschöpftes Kontingent eines Top-Tier-Modells | Teile `/swarm` in kleinere Shards auf, führe `/setup-pstack` auf einer niedrigeren Stufe erneut aus oder prüfe das Restkontingent, bevor du den einzelnen Schritt wiederholst. |
| Antigravity verbraucht Kontingent mit Faktor 4 | Top-Level `agents/` im Plugin löst die 4-fache Kontingentabrechnung für eigene Agenten aus | Installiere über [`pstack-all`](https://github.com/qiwihui/pstack-all) (`npx pstack-all --only agy --yes`), das Top-Level `agents/` entfernt und Subagenten über das eingebaute `self` und `research` routet. |
| Automatische Routing-Injektion von `pstack-all` deaktivieren | Bundles mit Hook-Unterstützung injizieren beim Sitzungsstart standardmäßig `SessionStart`-Hinweise | Ergänze `session hook: off` in deiner Modelltabelle oder setze `PSTACK_SESSION_HOOK=off` (validierte Rollen-Overrides bleiben weiterhin aktiv). |

## Hinweise zu Upgrade und Migration

Führe nach dem Aktualisieren des Plugins vier kurze Prüfungen aus, um sicherzustellen, dass deine lokale Konfiguration zum aktuellen Release passt:

1. **Installierte Version prüfen**: Sieh in `plugin.json` (`.antigravity-plugin/plugin.json` in Antigravity) nach, um `v0.15.51` zu bestätigen. In Claude Code deaktivieren Drittanbieter-Marketplaces automatische Updates standardmäßig; aktiviere Auto-Update oder stoße eine Aktualisierung über den Tab `/plugin` im Marketplace an. Bei Multi-Agent-Installationen über [`pstack-all`](https://github.com/qiwihui/pstack-all) führst du einfach `npx pstack-all --yes` (oder `--only <ids>`) erneut aus, um Updates zu synchronisieren.
2. **`/setup-pstack` zur Migration alter Regeln erneut ausführen**: Veraltete `# budget: unlimited`-Zeilen migrieren automatisch auf `large` (keine Rolle läuft oberhalb von `xhigh`). Standardeinträge vor `# defaults: 3` sowie ausgemusterte Rollenzeilen werden bereinigt, während deine bewussten Überschreibungen erhalten bleiben.
3. **Host-Adapter-Regelpfade verifizieren**: Cursor liest `~/.cursor/rules/pstack-models.mdc` (`alwaysApply: true`), Claude Code liest `~/.claude/rules/pstack-models.md` (`pstack-all` prüft auch `.claude/pstack-models.md`), und Antigravity liest `~/.gemini/config/rules/pstack-models.md` (mit `trigger: always_on` und ausschließlich `inherit`, `pro`, `flash`, `flash_lite`, niemals Cursor-Slugs; `pstack-all` prüft zuerst `~/.gemini/config/pstack-models.md`). Codex und GitHub Copilot unter `pstack-all` lesen `${CODEX_HOME:-~/.codex}/pstack-models.md` beziehungsweise `${COPILOT_HOME:-~/.copilot}/pstack-models.md`.
4. **Zur Verifikation eine frische Sitzung öffnen**: Starte nach dem Neuschreiben der Regel einen neuen Chat und sende eine `/poteto-help`-Prüfung, bevor du echte Arbeit anstößt.

## Wie es weitergeht

- Einstiegs-Framing und Einzeilen-Steuerung noch einmal ansehen: [Prompts einrahmen und Läufe steuern](./01-frame-prompts-and-steer.md)
- Lazy Loading, Modell-Routing und hostübergreifende Adapter im Detail verstehen: [Architektur, Adapter und sichere Automatisierung](../explanation/02-architecture-and-safe-automation.md)
- `pstack` mit `/grill-me`, Superpowers, gstack und spezifikationsgetriebenen Workflows vergleichen: [`pstack` im Vergleich zu etablierten KI-Engineering-Workflows](../explanation/03-comparing-ai-engineering-workflows.md)
- Spezialisierte Setups und Begriffe nachschlagen: [Spezialreferenz und Glossar](../reference/04-specialized-reference-and-glossary.md)
