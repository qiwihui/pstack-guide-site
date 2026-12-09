---
title: "Bugs mit /poteto-mode untersuchen und beheben"
lang: "de"
version: "pstack v0.15.51"
part: "Teil II · Entwicklungsalltag & Verifikation"
chapter: "07"
canonical_html: "https://pstack.qiwihui.com/de/how-to/04-investigate-and-fix-bugs.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/04-investigate-and-fix-bugs.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Bugs mit `/poteto-mode` untersuchen und beheben

Wenn du eine KI direkt bittest, einen Bug zu beheben, liest sie oft nur wenige Zeilen Code, rät eine Ursache und fügt Null-Check-Patches hinzu. Solche Patches stoppen den Fehler an der Oberfläche, verbergen aber das eigentliche Problem.

`/poteto-mode` ist der zentrale Aufgaben-Einstiegspunkt in `pstack`. Er wählt passend zu deinem Prompt ein Playbook und verlangt vom Agenten, den Bug mit echter Laufzeitausgabe nachzuweisen, bevor er die Grundursache bestimmt und den Fix verifiziert. Dieser Leitfaden deckt vier Debugging-Phasen ab: schreibgeschützte Untersuchung, Diagnose laufender Prozesse, Bug-Reproduktion und Behebung sowie den Einsatz von `/tdd` mitsamt Grenzen für instabile Tests.

## Szenario 1: Schreibgeschützte Code-Untersuchung (`investigation`)

Nutze die schreibgeschützte Untersuchung, wenn du vor einer Entscheidung zur Codeänderung sehen willst, warum eine Logik fehlschlägt oder welche Module eine Änderung betrifft. Wenn dein Prompt "nur schreibgeschützte Untersuchung, keinen Code ändern" vorgibt, wählt `/poteto-mode` das Playbook `investigation`. Es liefert ausschließlich Ergebnisse und verändert keine Dateien.

```text
/poteto-mode Untersuche, warum der User-Login-Endpunkt gelegentlich 401 zurückgibt. Führe nur eine schreibgeschützte Untersuchung durch und ändere keinen Code. Liste die beteiligten Dateipfade, den Ablauf der Token-Validierung und die Verzweigungen auf, die 401 auslösen.
```

**Was als Nächstes passiert**:

1. Der Agent verfolgt die Aufrufkette ab der Einstiegsfunktion. Wenn du fragst, warum der Code so geschrieben wurde, führt er `/why` aus, um den historischen Designgrund zu prüfen.
2. Die Abschlussantwort liefert ein klares Fazit mit relevanten Dateipfaden oder eine Tabelle mit Optionen und Trade-offs. Der `git status` des Repositorys bleibt sauber, und der Agent legt weder einen neuen Branch noch einen PR an.

Wenn du nur schnell sehen willst, wie ein Modul funktioniert, ohne eine vollständige Untersuchung zu starten, führe direkt `/how` aus (siehe [Unbekannte Codebasis, Zuständigkeiten und Designhistorie verstehen](02-understand-unfamiliar-code.md)).

**Wenn du das Problem nicht benennen kannst, starte mit `/reframe`**: Manche Bugs lassen sich nur über ihr Symptom beschreiben, etwa "wenn zwei Personen dieselbe Bestellung bearbeiten, überschreibt die zuletzt speichernde Person die Änderungen der anderen", ohne dass man weiß, wie das Problem heißt oder wo man suchen muss. Übergib das Symptom zuerst an `/reframe`:

```text
/reframe Wenn zwei Personen dieselbe Bestellung gleichzeitig bearbeiten, überschreibt die zuletzt speichernde Person ohne Warnung die Felder, die die andere Person geändert hat.
```

Es nennt dir den etablierten Fachbegriff für diese Art von Problem (hier ein "Lost Update", das meist mit Optimistic Locking und einer Versionsprüfung gelöst wird) und formuliert deine Beschreibung mit diesen Begriffen neu. Gib die neu formulierte Beschreibung für die Untersuchung an `/poteto-mode`, und der Agent prüft direkt, ob der Speicher-Endpunkt Versionen kontrolliert, statt eine Frontend-Warnung einzubauen und es dabei zu belassen.

## Szenario 2: Diagnose laufender Prozesse (`runtime-forensics`)

Manche Probleme zeigen sich nicht im statischen Quellcode, etwa 100 % CPU-Auslastung im Leerlauf, stetiges Speicherwachstum oder ruckelnde Seitenanimationen. Bitte den Agenten in diesen Fällen, den laufenden Prozess zu untersuchen, statt aus Quelldateien zu raten. Das Playbook `runtime-forensics` verlangt, dass der Agent zuerst Live-Laufzeitdaten erfasst und Anomalien auf Quellcode-Zeilennummern zurückführt.

```text
/poteto-mode Der lokale Background-Worker-Prozess bleibt im Leerlauf bei 100 % CPU. Folge dem Runtime-Forensics-Workflow, um ein Live-CPU-Profil aufzuzeichnen. Finde die aktivsten Call-Stacks und ihre Quellcode-Zeilennummern. Zeige zuerst die Diagnosebelege und ändere keinen Code.
```

Dabei zeichnet ein "CPU-Profil" die stichprobenartig erfasste Ausführungszeit von Funktionen auf, und ein "Heap-Snapshot" erfasst die aktuelle Speichernutzung.

**Was als Nächstes passiert**:

1. Der Agent startet den Zielprozess oder hängt sich an ihn an und zeichnet eine echte Profil- oder Snapshot-Datei auf. Er übergibt die Rohdaten einem Subagenten zum Extrahieren der wichtigsten Call-Stacks, damit große Ausgaben dein Konversationsfenster nicht füllen.
2. Die Antwort nennt den Pfad zur Profildatei, Hotspot-Funktionsnamen und passende Quellcode-Zeilennummern. Der Agent bearbeitet keinen Code, bis du es bestätigst.

## Szenario 3: Bugs reproduzieren und beheben (`bug-fix`)

Wenn feststeht, dass ein Bug behoben werden muss, nenne `/poteto-mode` die Symptome, die Schritte zum Auslösen und das erwartete Ergebnis. Er wählt das Playbook `bug-fix` und untersagt dem Agenten, einen Fix zu erraten.

```text
/poteto-mode Beim Sortieren der Produktliste nach Preis aufsteigend mit Paginierung verschwinden auf Seite 2 Artikel, wenn mehrere Produkte denselben Preis haben. Reproduziere das zuerst gegen den lokalen Endpunkt, finde die Grundursache, behebe sie und füge die curl-Ausgabe vor und nach dem Fix ein.
```

**Was als Nächstes passiert**:

1. **Zuerst lokal reproduzieren.** Der Agent löst den Bug selbst in einer echten Umgebung aus, etwa durch Aufruf der lokalen API, Ausführen eines CLI-Befehls oder Öffnen der Seite. Er bittet nicht dich, die Reproduktion auszuführen.
2. **Per binärer Suche eingrenzen.** Der Agent listet mögliche Ursachen auf und schließt sie nacheinander mit Logs oder Breakpoints aus, bis er konkrete Laufzeitbelege hat. Wenn zwei Änderungen unter derselben Hypothese den Bug nicht beheben, stoppt er, verwirft diese Hypothese und startet die Untersuchung neu.
3. **Schnittstellen vor dem Fix festzurren.** Wenn der Fix Funktionsschnittstellen über Dateien hinweg ändert, führt der Agent `/architect` aus, um vor dem Bearbeiten die Struktur zu bestätigen. Existiert ein leichtgewichtiger lokaler Testpfad, schreibt er zuerst einen fehlschlagenden Regressionstest und committet den Fix anschließend darauf aufbauend.
4. **In derselben Umgebung erneut testen.** Nach dem Fix führt der Agent die Prüfung erneut exakt in der Umgebung aus, in der er den Bug reproduziert hat. Er fügt die Rohausgabe ein, die das Fehlschlagen vor dem Fix und den Erfolg nach dem Fix belegt.

## Szenario 4: Fixes mit `/tdd` steuern und mit instabilen Tests umgehen

Wenn ein Bug über ein klares, günstiges lokales Testziel verfügt, rufe `/tdd` auf, um den Fix in einen Red-Green-Refactor-Zyklus zu legen. Sobald der Bug im Kontext klar ist, reicht sogar ein kurzer Prompt wie `/tdd implement`:

```text
/tdd implement Schreibe für die fehlenden Artikel beim Paginieren gleichpreisiger Produkte zuerst den kleinsten fehlschlagenden Regressionstest und bestätige, warum er fehlschlägt, wende den minimalen Fix an, bis er grün wird, räume dann auf und füge die Testausgabe vorher und nachher ein.
```

**Was als Nächstes passiert**:

1. **Red, Green, dann aufräumen.** Der Agent wählt die nächstgelegene bestehende Testdatei, schreibt einen fokussierten Test für das beabsichtigte Verhalten (ohne die aktuelle Implementierung nachzubilden), prüft, dass er aus dem erwarteten Grund fehlschlägt, wendet den kleinsten Produktionsfix an, führt ihn erneut bis grün aus und refaktoriert leicht, ohne bestehende Assertions abzuschwächen.
2. **Klare Grenze: lieber kein neuer Test als ein schlechter Test.** Wenn ein Unit-Test ein schweres Testgerüst, fragile Mocks, langsame End-to-End-Infrastruktur oder breite Änderungen an unbeteiligten Fixtures erfordert, erzwingt `/tdd` keinen Unit-Test, sondern nutzt stattdessen die nächstgelegene echte ausführbare Prüfung (ein gezieltes Skript, einen CLI-Repro-Befehl, Browser-Automatisierung oder eine Log-Assertion).
3. **Umgang mit instabilen Tests.** Bei sporadischen Fehlern macht der Agent den Test zuerst deterministisch (durch Kontrolle von Uhren, Seeds oder Reihenfolge-Triggern) und dokumentiert genau das abgesicherte Signal, bevor der Fix landet. Lässt sich kein deterministischer Vorher-Fehler-Beleg erzeugen, erklärt er warum und benennt die stattdessen genutzte nächstgelegene Regressionsprüfung.

## Wie du die KI korrigierst, wenn sie Schritte überspringt

Selbst bei aktiviertem `/poteto-mode` überspringt ein Agent manchmal Schritte. Wenn du eines dieser Anzeichen bemerkst, kopiere die passende Antwort und sende sie, ohne deinen gesamten Prompt neu zu schreiben:

| Was du siehst | Was schiefgelaufen ist | Antworte mit dieser Nachricht |
| --- | --- | --- |
| Du hast nur um Untersuchung gebeten, aber der Agent beginnt Dateien zu bearbeiten | Er hat die schreibgeschützte Grenze überschritten und vor Freigabe Code geändert | `Ich habe nur um Ursachenforschung gebeten, nicht um Codeänderungen. Mach deine Änderungen rückgängig und kehre zur Eingrenzung der Ursache zurück.` |
| Der Agent meldet "Build bestanden" oder "behoben" ohne Laufzeitausgabe | Er hat echte Funktionsverifikation durch einen Build-Check ersetzt | `Wende das Prinzip prove-it-works an. Füge die Ausgabe vor und nach dem Fix vom echten Endpunkt oder der echten Seite ein, nicht nur Build-Logs.` |
| Der Agent fügt `if`-Null-Checks hinzu, ohne den Bug zu reproduzieren | Er überdeckt Symptome, statt die Grundursache zu beheben | `Wende das Prinzip fix-root-causes an. Zeige Laufzeitbelege, die das Problem auslösen, bevor du die Grundursache bearbeitest.` |
| Der Agent schreibt fragile mock-lastige Tests oder löscht eine instabile Assertion | Er hat gegen "lieber kein neuer Test als ein schlechter Test" und Determinismus-Leitplanken verstoßen | `Verwirf an Interna gekoppelte mock-lastige Tests und nutze die nächstgelegene ausführbare Prüfung. Bei einem sporadischen Fehler mache den Auslöser zuerst deterministisch und dokumentiere das abgesicherte Signal.` |

## Wie es weitergeht

- Um Symptome und Akzeptanzprüfungen schon im ersten Prompt schärfer zu formulieren, kehre zurück zu [Prompts formulieren und Arbeit steuern](01-frame-prompts-and-steer.md).
- Um ein unbekanntes Subsystem oder seine Designhistorie vor dem Debugging zu verstehen, lies [Unbekannte Codebasis, Zuständigkeiten und Designhistorie verstehen](02-understand-unfamiliar-code.md).
- Um wiederkehrende lokale Reproduktionen und Belegprüfungen in einen wiederverwendbaren Repo-Skill zu verwandeln, lies [Wiederholbare Laufzeit-Verifikations-Skills für dein Projekt bauen](07-build-runtime-verification.md).
- Um wiederkehrende Debugging-Prüfungen und Engineering-Regeln für dein Team festzuschreiben, sieh dir [Teamstandards, TypeScript-Regeln und eigene Skills kodifizieren](13-team-standards-and-custom-skills.md) an.
