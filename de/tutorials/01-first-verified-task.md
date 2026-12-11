---
title: "Schnellstart: Installieren, konfigurieren und die erste verifizierte Aufgabe ausführen"
lang: "de"
version: "pstack v0.15.51"
part: "Teil I · Einstieg & Grundprinzipien"
chapter: "01"
canonical_html: "https://pstack.qiwihui.com/de/tutorials/01-first-verified-task.html"
markdown_url: "https://pstack.qiwihui.com/de/tutorials/01-first-verified-task.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Schnellstart: Installieren, konfigurieren und die erste verifizierte Aufgabe ausführen

Wer KI zum ersten Mal Code schreiben lässt, erlebt oft dasselbe Muster: Das Modell ändert eine Datei und erklärt die Aufgabe für erledigt. Manchmal prüft es lediglich, ob der Code kompiliert, während der Endpunkt bei echten Anfragen weiterhin fehlschlägt. `pstack` erzwingt einen Standard-Workflow, der zuerst Datenstrukturen festlegt, Änderungen minimal hält und den Code in einer laufenden Umgebung verifiziert. Dieses Tutorial führt dich durch drei Schritte: das Plugin installieren, mit `/setup-pstack` Modellbudgets konfigurieren und deine erste verifizierte API-Aufgabe mit `/poteto-mode` ausführen.

## Schritt 1: Das `pstack`-Plugin installieren

Wähle die passenden Installationsschritte für deinen Host-Client. Wenn du Antigravity, Codex, GitHub Copilot oder Gemini CLI verwendest oder das Setup auf mehreren Agenten in einem Schritt verteilen möchtest, kannst du die abhängigkeitsfreie CLI [`pstack-all`](https://github.com/qiwihui/pstack-all) (Node >= 20) nutzen. Wenn du zusätzlich Bereinigungs- sowie Terminal- oder UI-Steuerungstools (`/deslop`, `control-cli`, `control-ui`) nutzen möchtest, kannst du im Anschluss das Begleit-Plugin `cursor-team-kit` installieren.

- **Ein-Schritt-Installation über mehrere Agenten hinweg (empfohlen für Multi-Agent-Setups)**: Verteilt alle 60 Upstream-Skills samt angepasstem `SessionStart`-Routing-Hook über [`pstack-all`](https://github.com/qiwihui/pstack-all) auf npm. Standardmäßig klammert `--yes` das Ziel `skills` (`~/.agents/skills/`) aus, damit Codex keinen Skill doppelt neben seinem nativen Plugin lädt:

```bash
npx pstack-all                  # Interaktive Auswahl für erkannte Hosts
npx pstack-all --list           # Unterstützte Harnesses und erkannte CLIs anzeigen
npx pstack-all --yes            # In alle erkannten Host-CLIs installieren
npx pstack-all --only agy --yes # Nur das Antigravity-Bundle installieren
```

- **Cursor**: Gib `/add-plugin pstack` in das Chat-Eingabefeld ein und bestätige die Installation mit Enter, oder füge `qiwihui/pstack-all` als Plugin-Marketplace hinzu.
- **Claude Code**: Installiere über den offiziellen Marketplace unten oder über [`qiwihui/pstack-all`](https://github.com/qiwihui/pstack-all) (`/plugin marketplace add qiwihui/pstack-all`, dann `/plugin install pstack@pstack-all`), um den automatischen `SessionStart`-Routing-Hook einzubinden:

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

In Claude Code erhalten Plugin-Befehle ein Präfix. Schreibe `/pstack:setup-pstack` statt `/setup-pstack` und `/pstack:poteto-mode` statt `/poteto-mode`. Außerdem deaktiviert Claude Code automatische Updates für Drittanbieter-Marketplaces standardmäßig. Führe `/plugin` aus, öffne den Tab **marketplaces**, wähle `cursor-plugins` und aktiviere **enable auto-update**. Manuell aktualisieren kannst du jederzeit mit `claude plugin update pstack@cursor-plugins`.

- **Antigravity**: Empfohlen wird die Installation über `npx pstack-all --only agy --yes` (alternativ `agy plugin install ./harness/pstack/antigravity` oder `./scripts/install-antigravity.sh`). Dieses Bundle entfernt das Top-Level-Verzeichnis `agents/` und routet Subagenten über das eingebaute `self` und `research`, um Antigravitys 4-fache Kontingentabrechnung für benutzerdefinierte Plugin-Agenten zu vermeiden, und bringt einen `SessionStart`-Routing-Hook mit. Das Plugin liegt global unter `~/.gemini/config/plugins/pstack` oder pro Workspace unter `.agents/plugins/pstack`; nach der Installation gibst du `/setup-pstack` oder `/poteto-mode` direkt ohne Präfix im Chat ein.
- **Codex**: Führe `codex plugin marketplace add qiwihui/pstack-all` und danach `codex plugin add pstack@pstack-all` aus (oder `npx pstack-all --only codex --yes`). Rufe Skills in der Sitzung über `$pstack:<name>` oder `/skills` auf.
- **GitHub Copilot (CLI und App)**: Führe `copilot plugin marketplace add qiwihui/pstack-all` und danach `copilot plugin install pstack@pstack-all` aus (oder `npx pstack-all --only copilot --yes`). Lade Skills über den bloßen Namen oder `/pstack:<name>`.
- **Gemeinsames `~/.agents/skills/` (Gemini CLI, DeepSeek Harness, Prime Agent)**: Führe `npx pstack-all --only skills --yes` aus (ergänze `--workspace <dir>` für `<dir>/.agents/skills/`). Dieses Ziel besitzt keinen `SessionStart`-Hook; rufe `poteto-mode` daher explizit auf oder hinterlege einen festen Hinweis in `AGENTS.md` oder `GEMINI.md`.

## Schritt 2: `/setup-pstack` ausführen, um Modelle und Reasoning-Budgets zu konfigurieren

Gib nach der Installation `/setup-pstack` im Chat ein (oder `/pstack:setup-pstack` in Claude Code). Dieser Befehl erkennt die in deiner Sitzung verfügbaren Modelle und schreibt eine globale Regeldatei, die jeder Engineering-Rolle eine Modellstufe zuordnet.

Die Einrichtung dreht sich um zwei Konzepte, **Reasoning-Budgets** und **Rollenzuweisungen**:

- **Reasoning-Budget**: Legt fest, wie viele Denkschritte ein Modell durchläuft, bevor es Code oder Schlussfolgerungen ausgibt. Höhere Budgets liefern stabilere Entscheidungen, benötigen aber mehr Zeit und Tokens. `/setup-pstack` bietet drei Stufen: `large` (entspricht `xhigh`-Reasoning und damit der integrierten Voreinstellung), `medium` (senkt um eine Stufe auf `high`) und `small` (senkt um zwei Stufen auf `medium`). Beginne für deinen ersten Lauf mit `large` oder `medium`.
- **Rollenzuweisungen**: `pstack` verwendet nicht für jede Aufgabe dieselbe Einstellung. Die Arbeit wird in vier Rollengruppen aufgeteilt: Ausführungsrollen für Code-Änderungen und Fehlerbehebung (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`), `judgment and prose` für Erklärungen und Entscheidungen, `swarm workers` für mechanische Massenänderungen oder Prüfungen sowie Review-Panels, in denen mehrere Modelle Ergebnisse vergleichen oder auditieren (`arena runners`, `arena cross-judge pool`, `interrogate reviewers`).

Konfigurationspfade und Syntax hängen vom Host-Tool ab. Cursor schreibt `~/.cursor/rules/pstack-models.mdc` mit `alwaysApply: true` und nutzt explizite Modellnamen oder `inherit-parent` beziehungsweise `auto`, um dem aktiven Chat-Modell zu folgen. Claude Code schreibt `~/.claude/rules/pstack-models.md` (`pstack-all` liest zudem `.claude/pstack-models.md` sowie `${CLAUDE_CONFIG_DIR:-~/.claude}/pstack-models.md`). Antigravity schreibt `~/.gemini/config/rules/pstack-models.md` mit dem Header `trigger: always_on` (`pstack-all` prüft zuerst `~/.gemini/config/pstack-models.md` und fällt auf diesen Regelpfad zurück) und verwendet ausschließlich vier Stufenwerte: `inherit`, `pro`, `flash` und `flash_lite`. Unter `pstack-all` liest Codex `${CODEX_HOME:-~/.codex}/pstack-models.md` und GitHub Copilot liest `${COPILOT_HOME:-~/.copilot}/pstack-models.md`.

**Was als Nächstes passiert**:

1. Der Agent scannt deine Umgebung nach verfügbaren Modellnamen oder Stufen und weist auf veraltete Felder hin, falls bereits eine ältere Regeldatei existiert.
2. Er fragt per Dialog oder Text nach deinem gewünschten Reasoning-Budget (`large`, `medium` oder `small`) und ob die Standard-Rollenzuordnung erzeugt werden soll.
3. Nach deiner Bestätigung schreibt er die globale Regeldatei, die ab jeder neuen Konversation greift. Du kannst `/setup-pstack` jederzeit erneut ausführen, um sie anzupassen.
4. Zum Schluss fragt er möglicherweise, ob du für das aktuelle Repository über `/create-verification-skill` oder `/create-formal-verification-skill` einen Verifikations-Skill generieren möchtest. Überspringe diesen Schritt beim ersten Durchlauf und ergänze ihn später, sobald deine erste Aufgabe erfolgreich war.

## Schritt 3: Deine erste verifizierte Aufgabe mit `/poteto-mode` ausführen

Sobald deine Modelle konfiguriert sind, kannst du deine erste echte Entwicklungsaufgabe starten. Tippe `/` in das Chat-Eingabefeld, wähle `/poteto-mode` aus und formuliere deine Anforderung direkt dahinter. Drücke in Cursor `Option+Enter` unter macOS oder `Alt+Enter` unter Windows, um `/poteto-mode` für das gesamte Konversationsfenster anzuheften. Mit `Enter` gilt der Modus nur für diese eine Nachricht.

Der folgende Prompt beschreibt eine kleine Backend-API-Aufgabe für deinen ersten Lauf. Er verpflichtet den Agenten, nach der Bearbeitung den lokalen Server zu starten und sowohl gültige als auch ungültige Anfragen mit `curl` zu testen:

```text
/poteto-mode Ergänze den lokalen Task-Service-Endpunkt GET /api/tasks um den Query-Parameter overdue=true. Gib nur unerledigte Aufgaben zurück, deren Fälligkeitszeitpunkt vor der aktuellen Uhrzeit liegt, und gib 400 zurück, falls overdue einen ungültigen Wert erhält. Bestätige zuerst die Datenstrukturen, füge Verhaltenstests hinzu, starte dann den lokalen Server, führe curl sowohl für eine gültige Anfrage als auch für einen 400-Fehlerfall aus und füge die tatsächliche Ausgabe ein.
```

**Was als Nächstes passiert**:

1. **Ziel neu formulieren und Checkliste erstellen.** Der Agent springt nicht sofort in Dateibearbeitungen. Er bestätigt dein Ziel sowie den kleinsten nötigen Umfang in ein bis zwei Sätzen, ordnet das `feature`-Playbook zu und listet die Ausführungsschritte auf.
2. **Strukturen und Grenzprüfungen zuerst festlegen.** Gemäß `foundational-thinking` definiert der Agent die Datenstrukturen für den Query-Parameter und die Task-Filterfelder, bevor er Code schreibt. Gemäß `boundary-discipline` validiert er `overdue` direkt an der Endpunktgrenze und liefert bei ungültigen Werten sofort 400 zurück, statt fehlerhafte Eingaben weiter in die interne Logik zu leiten.
3. **Minimale Änderungen vornehmen und Verhaltenstests schreiben.** Nach `laziness-protocol` hält der Agent seine Änderungen klein und verzichtet auf unnötiges Refactoring. Nach `test-behavior-not-implementation` ergänzt er Endpunkt-Verhaltenstests für drei äußere Ergebnisse: überfällige unerledigte Aufgaben werden zurückgegeben, erledigte oder nicht überfällige Aufgaben werden herausgefiltert, und ungültige Parameter liefern 400.
4. **Den Server für Live-Nachweise starten.** Aufgrund von `prove-it-works` darf der Agent nicht damit abschließen, dass Tests oder Kompilierung durchgelaufen sind. Er startet den lokalen Server, führt `curl` für gültige und ungültige Eingaben aus und fügt dir die tatsächlichen HTTP-Statuscodes samt JSON-Payloads ein.

## Schritt 4: Ausgabe und Nutzungsgrenzen prüfen

Sobald die finale Antwort vorliegt, kontrolliere drei Punkte, um sicherzustellen, dass das Ergebnis dem Anspruch genügt:

- **Echte Ausführungsnachweise sind enthalten.** Die Antwort enthält Testausgaben, die nach der letzten Änderung gelaufen sind, sowie unveränderte `curl`-Antworten sowohl für die gültige Abfrage als auch für den 400-Fehlerfall.
- **Der Diff bleibt im vereinbarten Rahmen.** Führe `git diff` aus und prüfe, dass die Änderungen ausschließlich die Dateien für den `overdue`-Parameter und die zugehörigen Tests betreffen, ohne zusätzliche Kompatibilitäts-Shims oder zusammenhanglose Kommentare.
- **Angewendete Prinzipien werden explizit benannt.** `/poteto-mode` führt die Prinzipien auf, die den Lauf gesteuert haben, und erklärt, welche Entscheidung jedes Prinzip beeinflusst hat, sodass du erkennst, ob ein Verifikationsschritt übersprungen wurde.

Behalte beim Einstieg in `pstack` eine Kostengrenze im Blick: `/poteto-mode` startet Subagenten und erzwingt vollständige Verifikations-Gates, verbraucht also mehr Tokens als ein normaler Chat-Durchgang. Für kleine, offensichtliche Korrekturen wie das Beheben eines Tippfehlers oder das Anpassen einer einzelnen Textzeile solltest du einen regulären Chat verwenden und `/poteto-mode` für Aufgaben aufsparen, die Gründlichkeit verlangen. Informationen zu Budget-Feinabstimmung und Fehlerbehebung findest du unter [Kostengrenzen, Upgrades und Troubleshooting-FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md).

Wenn du bei einer späteren Aufgabe unsicher bist, welcher Befehl passt, gib `/poteto-help` ein und beschreibe dein Vorhaben. Der Befehl wählt den passenden Skill und liefert dir einen Prompt zum Kopieren und Ausführen.

## Wie es weitergeht

- Verfolge ein vollständiges modulübergreifendes Feature vom Kontextabgleich über Wegwerf-Prototypen bis zum gemergten PR in [Ein End-to-End-Feature vom Kontext bis zum gemergten PR durchspielen](02-end-to-end-feature-walkthrough.md).
- Lerne, wie du verifizierbare Prompts formulierst, `/poteto-help` befragst und im laufenden Betrieb steuerst, in [`/poteto-mode` starten, Prompts schärfen und im laufenden Betrieb steuern](../how-to/01-frame-prompts-and-steer.md).
- Lies, warum `pstack` zuerst die Verifikation eines einzelnen Agenten absichert, bevor parallel skaliert wird, in [Warum Verifikation vor Skalierung kommt](../explanation/01-why-verification-precedes-scale.md).
