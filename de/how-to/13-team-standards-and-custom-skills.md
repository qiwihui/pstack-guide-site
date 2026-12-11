---
title: "Teamstandards und eigene Skills"
lang: "de"
version: "pstack v0.15.51"
part: "Teil III · Parallele Arbeit, Auslieferung & Team-Betrieb"
chapter: "16"
canonical_html: "https://pstack.qiwihui.com/de/how-to/13-team-standards-and-custom-skills.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/13-team-standards-and-custom-skills.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Teamstandards und eigene Skills

Eine KI im Chat zu korrigieren schützt nur die aktuelle Unterhaltung; eine frische Sitzung macht denselben Fehler erneut. Ein neuer Agent betrachtet die geöffneten Dateien und kopiert nahegelegene Muster, sodass lange Prompt-Regeln schnell verblassen.

Diese Anleitung zeigt, wie du wiederkehrende Fehler mit `/correct` dauerhaft aus dem Repository aussperrst, mit `/no-prose` agentenorientierten Dokumentationsballast von oben nach unten auditierst und kürzt, Sitzungserkenntnisse mit `/reflect` in Skill-Aktualisierungen umwandelst, eigene Skills mit `/automate-me`, `authoring-a-skill` und `eval` baust und blind testest sowie Dokumentation mit `/technical-writing`, `/unslop` und `/bro` präzise hältst. Zum Einrichten einer Webhook-Button-Seite über Tailscale mit `/make-bot-ui` siehe [Spezialreferenz und Glossar](../reference/04-specialized-reference-and-glossary.md).

## Wiederkehrende Fehler mit `/correct` aus dem Repo verbannen

Sobald derselbe Fehler zweimal in einem Repository auftritt, führe `/correct` aus, um das Repository selbst zu härten. Es durchsucht aktuelle Commits, Reverts, PR-Review-Kommentare und Workaround-Kommentare, gruppiert Fehlschläge und wendet dann die stärkste passende Schutzschicht an:

1. **Architektur-Isolation**: Halte pro Zustand genau eine zuständige Stelle und pro Aufgabe genau einen Einstiegspfad, verberge interne Module, sodass falsche Imports fehlschlagen, führe manuelle Synchronisationslisten zusammen und lösche Legacy-Muster sowie toten Code.
2. **Typen und statische Prüfungen**: Sorge dafür, dass ungültige Zustände gar nicht erst kompilieren. Kompiliert fehlerhafter Code dennoch, ergänze eine Lint-Regel oder CI-Prüfung, deren Fehlermeldung genau die Datei oder Funktion nennt, die stattdessen zu verwenden ist. In Bestands-Repos erzwinge dies zunächst für neue Änderungen.
3. **Verhaltenstests**: Korrigiere oder entferne Tests, die weiterhin bestehen, obwohl das reale Verhalten bricht.
4. **Doku und Regeltabelle**: Halte nur Konventionen schriftlich fest, die menschliches Urteilsvermögen erfordern, führe eine Tabelle von Regeln zu Durchsetzungsmechanismen und lösche eine Regel, sobald die Codestruktur den Fehler unmöglich macht.

```text
/correct Aktuelle PRs umgehen immer wieder die Bestell-Zustandsmaschine und aktualisieren Datenbankfelder direkt, wodurch Callbacks übersprungen werden. Auditiere die Commit-Historie und Review-Kommentare auf wiederkehrende Fehler, blockiere sie zuerst über Modulgrenzen und Linting und weise nach, dass die neue Prüfung historische Fehler abfängt.
```

**Was du als Nächstes siehst**:

1. Der Agent legt pro Fehlerkategorie Nachweise vor, erläutert die gewählte Schicht und warum höhere Schichten übersprungen wurden, committet Korrekturen je Kategorie und weist nach, dass derselbe lokale und CI-Befehl historische Fehlschläge abfängt.
2. Jede notwendige Ausnahme wird direkt im Code mit Begründung, Ablaufdatum und genehmigender Person annotiert.

## Agentenorientierten Doku-Ballast mit `/no-prose` auditieren und kürzen

`/correct` und `/no-prose` teilen sich die Arbeit von zwei Seiten: `/correct` kodiert Schutzmechanismen im Repo von unten nach oben ausgehend von wiederkehrenden Agenten-Fehlern, während `/no-prose` (standardmäßig `disable-model-invocation: true`) unstrukturiertes agentenorientiertes Markdown im Zielbereich (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/**`, `.cursor/skills/**` und Architekturdoku) von oben nach unten in vier Schritten auditiert und kürzt:

1. **Einzelne Aussagen inventarisieren und klassifizieren**: Erfasse bei Multi-Datei-Audits jede Einzeldatei- und Gesamt-Bytegröße und stufe jede einzelne Aussage als "wiederholt Code oder Typen", "mechanisch prüfbar" oder "nicht reduzierbare Ermessensregel" ein.
2. **Zuerst erzwingen, dann toten Prosa-Text löschen**: Wende `principle-encode-lessons-in-structure` an, lösche Aussagen, die bereits durch Code, Typen oder Linter abgedeckt sind, überführe prüfbare Regeln in Typen, Lints mit Verweis auf den Ersatz oder Tests, weise nach, dass jede neue Prüfung echte Verstöße abfängt, und lösche den ersetzten Text (niemals doppelt neben der Prüfung stehen lassen und niemals Laufzeit- oder Sicherheits-Leitplanken auf Verdacht entfernen); kürze stets geladene Root-Dateien. Bleibt null Text übrig oder nur knappe nicht-kodierbare Betriebs- und Policy-Leitplanken, beende direkt ohne unnötige Ablation.
3. **Drei-Arm-Blindablation auf verbleibender Prosa**: Wenn noch Prosa begründet werden muss, wähle gemäß `eval` 1 bis 2 reale Aufgaben mit objektiver Rubric und Probe-Tests, registriere die Streichschwelle vorab, lasse auf sauberen Commits je 3 isolierte Wiederholungen laufen (A volle Instruktionen und Skills, B nur Domänen-Instruktionen, C nur minimale Root-Instruktionen ohne Skills und Zusatzdoku), prüfe die Roh-Transkripte auf tatsächlich geöffnete Dateien sowie Cross-Condition-Leaks und bewerte ausschließlich bereinigte Diffs und Artefakte per Probe-Test und modellübergreifender Blind-Jury.
4. **Nach Schwelle kürzen und Fehlermuster kodieren**: Fasse Mediane, Streuung, Probe-Bestehensquoten und Byte-Änderungen über A/B/C zusammen, lösche alle Texte unterhalb der Schwelle und gieße wiederkehrende Fehlermuster über Wiederholungen hinweg in Tests, Typen oder Lints statt in neue Prosa.

```text
/no-prose Auditiere AGENTS.md im Repo-Root und .cursor/rules/, überführe prüfbare Konventionen in Lints oder Tests, lösche redundante Doku und starte auf dem Resttext eine Drei-Arm-Blindablation.
```

## Sitzungserkenntnisse mit `/reflect` in Skill-Änderungen überführen

`/correct` aktualisiert dein Produkt-Repo; `/reflect` aktualisiert Skills. Führe `/reflect` vor dem Ende einer Sitzung aus, damit es das Transkript nach Korrekturen durchsucht, die du vorgenommen hast, sowie nach CLI-Eigenheiten, die der Agent entdeckt hat, nach Repo-Kontext, den du explizit erklären musstest, nach übersprungenen Live-Prüfungen und nach Skills, die nicht ausgelöst wurden.

Es behält nur Erkenntnisse, die auch sechs Monate später noch gelten, künftiges Verhalten verändern und zu Skills gehören, die in der Sitzung genutzt wurden; Commit-SHAs, Versionsnummern und Prüfungen, die besser ein Linter übernimmt, werden entfernt. Hätte ein Skill auslösen sollen, tat es aber nicht, verfeinert es dessen `description`.

```text
/reflect Prüfe die von mir korrigierten Testbefehle und die in dieser Sitzung übersprungenen Checks und entwirf dauerhafte Änderungen für die passenden Skills.
```

**Was du als Nächstes siehst**:

1. Der Agent präsentiert drei Listen (**vorgeschlagene Änderungen**, **verworfene Punkte** und **Kandidaten für Automatisierung**) und wartet vor dem Bearbeiten von Dateien auf deine Freigabe.
2. Er ändert niemals schreibgeschützte Plugin-Caches direkt. Stattdessen kopiert er den Skill nach `.cursor/skills/<skill>/` oder `~/.cursor/skills/<skill>/` (`.agents/skills/` oder `~/.gemini/config/skills/` in Antigravity), bearbeitet die Kopie und pusht oder öffnet niemals automatisch einen PR.

## Eigene Workflow-Skills bauen und blind testen (`eval`)

### Persönlichen Mode-Skill generieren und Aufgaben-Skills verfassen

Damit Agenten deinem Antwortstil, deinem Verifikationsmaßstab und deinen PR-Gewohnheiten konsistent folgen, führe `/automate-me` aus. Es prüft auf einen vorhandenen persönlichen `-mode`-Skill (und wertet bei Aktualisierungen nur die Historie seit der letzten Bearbeitung aus), startet parallele Subagenten über Transkript-Abschnitte des Arbeitsbereichs, behält über mehrere Abschnitte bestätigte Muster bei und schließt Lücken mit Multiple-Choice-Fragen. Danach ruft es `/create-skill` auf, um `<handle>-mode` (standardmäßig mit `disable-model-invocation: true`) zu erzeugen, führt `/unslop` aus und öffnet aus einem sauberen Worktree einen PR.

```text
/automate-me Durchsuche meine Chats in diesem Arbeitsbereich aus den letzten drei Wochen und überführe meine wiederkehrenden Gewohnheiten für Verifikation, PR-Größe und knappe Antworten in einen persönlichen Mode-Skill. Zeige mir den Entwurf, bevor ein PR geöffnet wird.
```

Um einen zweckgebundenen Aufgaben-Skill zu verfassen oder zu aktualisieren, leite die Aufgabe über `/poteto-mode`, sodass das Playbook `authoring-a-skill` läuft. Es validiert `name`, `description` und Pfadangaben, streicht Prosa ohne Entscheidungsrelevanz, verweist auf benachbarte Skills per Pfad statt sie zu kopieren, ergänzt Testfälle für strukturelle Skills und liefert über `opening-a-pr` aus.

```text
/poteto-mode Schreibe einen Projekt-Skill zur Prüfung der Rückwärtskompatibilität von Datenbankmigrationen vor dem Release. Folge authoring-a-skill, um Trigger, Pfade und Beispiele zu validieren, und bereite ihn anschließend in einem isolierten Worktree vor.
```

### Skill-Änderungen blind testen mit `eval`

Ein Modell direkt zu fragen, ob ein neuer Skill besser ist, liefert verzerrte Antworten, weil es die Regelnamen spiegelt. Lasse `/poteto-mode` das an die Änderungsgröße angepasste Playbook `eval` ausführen (bei rein mechanischen Fixes entfällt der volle `eval`-Lauf; aktiviere nur Kontrollen, die die Merge-Entscheidung verändern können):

1. **Vorab-Registrierung und Kontrolldesign**: Friere Varianten, Aufgaben, Prüfungen, Ausschlussregeln und Beförderungsschwelle vor dem Start ein; paare auf identischen `(task, model)`-Zellen mit einer unveränderten Kontrollgruppe, ergänze bei Risiko für Über-Auslösung oder Ballast eine Negativ-Kontrollaufgabe und fahre bei mehrteiligen Änderungen eine Minimal-Teilmengen- oder Leave-one-out-Ablation; definiere deterministische Verhaltensprüfungen zuerst und reserviere 3 bis 6 vertrauliche Bewertungskriterien nur für subjektive Dimensionen.
2. **Kennzeichnungen entfernen und Baseline-Pilot**: Richte isolierte Verzeichnisse und realistische Nutzer-Prompts ein (verwende niemals `eval`, `test`, `judge`, `experiment`, `rubric`, `score`, `compare`, `benchmark`, `candidate` oder `arena` und fordere keine Selbstauskunft zu geladenen Skills); fahre vor dem Hochskalieren einen einzelnen Baseline-Pilotlauf, um Decken- oder Bodeneffekte auszuschließen.
3. **Wiederholungen, Parallelisierung und entzerrte Blindbewertung**: Lasse mehrere Modelle parallel über `/arena` laufen und führe bei möglicher Ergebnisumkehr durch Zufallsrauschen `k >= 2` Wiederholungen aus (Streubreite oder `pass^k` berichten, Unterschiede im Rauschen als unentschieden markieren); lasse deterministische Prüfungen zuerst entscheiden (bei eindeutigem Befund Jury überspringen), sonst prüft ein blinder anbieterübergreifender Juror paarweise in zwei Durchgängen mit getauschter A/B-Reihenfolge (Reihenfolge-Kipper zählen als Unentschieden) und prüft auf Verbosity-Bias.
4. **Transkript-Audit und menschlicher Abgleich**: Lies `agent-transcripts/` im aktiven Arbeitsbereich (niemals über `~/.cursor/projects/*/` scannen), um das tatsächliche Öffnen der Variante und null Kontamination der Kontrollgruppe zu belegen; bei Abbrüchen oder Protokollabweichungen zuerst Gesamtzahlen nach Intention-to-treat berichten; füge bei von Menschen gelesenen Texten oder Qualitätsurteilen verblindete Baseline-gegen-Variante-Paare bei und entscheide nach eigener Lektüre über Übernahme, Kürzung oder Verwerfung.

## Dokumentation präzise halten mit `/technical-writing`, `/unslop` und `/bro`

- **`/technical-writing`**: Auditiert Doku und RFCs über vier Schichten. Wähle genau einen Diátaxis-Modus (Tutorial, How-to, Referenz oder Erklärung) ohne Mischung, schreibe Anleitungen mit "du" und Aktiv (niemals "einfach", "leicht" oder "schnell"), stelle Bedingungen vor Aktionen, halte eine Anweisung pro Satz ein und lasse das Ergebnis durch `/unslop` laufen.
- **`/unslop`**: Entfernt KI-Füllwörter, leere Verstärker, Gedankenstriche, dekorative Emojis sowie abstrakten Jargon und ersetzt vage Begriffe durch konkrete Mechanismen oder Zahlen.
- **`/bro`**: Wenn die letzte Antwort eines Agenten im Jargon untergeht, tippe `/bro`, um sofort eine kürzere, klar verständliche Neuformulierung zu erhalten.

```text
/technical-writing Auditiere docs/release.md, entferne gemischten Hintergrundtext, formuliere Schritte als direkte Befehle um und verifiziere jeden Dateipfad.
```

```text
/unslop Entferne KI-Füllwörter, Gedankenstriche und abstrakte Metaphern aus diesem Postmortem-Entwurf und behalte konkrete Fakten und Zahlen bei.
```

```text
/bro
```

## Wie es weitergeht

- Lazy Loading, hostübergreifende Adapter und Codebasis-Gedächtnis verstehen: [Architektur, Adapter und sichere Automatisierung](../explanation/02-architecture-and-safe-automation.md)
- Kostengrenzen, Ausstieg aus `/poteto-mode` und Fehlerbehebungs-FAQ kennenlernen: [Kostengrenzen, Upgrades und FAQ zur Fehlerbehebung](./14-cost-boundaries-and-troubleshooting.md)
- Tailscale-Konfiguration für `/make-bot-ui`, TypeScript-16-Regeln und Glossar nachschlagen: [Spezialreferenz und Glossar](../reference/04-specialized-reference-and-glossary.md)
