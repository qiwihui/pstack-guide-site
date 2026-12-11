---
title: "Engpässe profilieren und Performance mit /poteto-mode optimieren"
lang: "de"
version: "pstack v0.15.51"
part: "Teil II · Entwicklungsalltag & Verifikation"
chapter: "09"
canonical_html: "https://pstack.qiwihui.com/de/how-to/06-profile-and-optimize-perf.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/06-profile-and-optimize-perf.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Engpässe profilieren und Performance mit `/poteto-mode` optimieren

Wenn du eine KI direkt bittest, langsamen Code zu optimieren, fügt sie oft schnell eine Cache-Schicht hinzu oder schraubt an einer Schleife, und manchmal behauptet sie sogar einen großen Speedup ohne Messung. Optimierung ohne Messung hilft oft nicht und kann subtile Bugs einschleusen.

In `pstack` folgt Performance-Arbeit dem Prinzip `explain-the-number`: Bevor du eine Performance-Zahl glaubst, meldest oder danach handelst, identifiziere den echten begrenzenden Engpass und schließe Messfehler oder stille Fehler aus. Nutze `perf-issue`, um einen einzelnen langsamen Endpunkt oder Job zu beheben, `trace-forensics`, um gespeicherte Profildateien zu untersuchen, `hillclimb`, um mehrstufiges Tuning durchzuführen, und `/benchmark-checklist`, um jeden Zahlensatz zu prüfen.

## Szenario 1: Einen langsamen Endpunkt oder Job beheben (`perf-issue`)

Wenn ein Endpunkt oder Job offensichtlich langsam ist, nenne das Symptom und dein Ziel direkt. Der Agent erfasst zuerst einen Baseline-Trace (eine Aufzeichnung von Latenz und Aufrufverteilung unter realer Last vor der Optimierung, die als Referenz für den Vorher-Nachher-Vergleich dient) und lokalisiert und behebt danach den Engpass.

```text
/poteto-mode Der Order-Summary-Endpunkt GET /api/orders/summary hat eine P95-Latenz von 900 ms, und das Ziel liegt unter 250 ms. Erfasse zuerst einen Baseline-Trace und prüfe ihn mit benchmark-checklist, lokalisiere und behebe dann den Engpass nach dem Performance-Optimierungs-Workflow und vergleiche abschließend die Vorher-Nachher-Trace-Artefakte.
```

**Was als Nächstes passiert**:

1. **Zuerst die Basislinie erfassen und verifizieren.** Der Agent führt den passenden Kontroll-Skill aus, um einen Baseline-Trace aufzuzeichnen, prüft mit `/benchmark-checklist`, ob der Trace vertrauenswürdig ist, und nutzt diese Daten zum Lokalisieren des Engpasses.
2. **Die 7 Optimierungsregeln der Reihe nach abarbeiten.** Der Agent testet Änderungen strikt vom niedrigsten zum höchsten Änderungsaufwand und stoppt, sobald ein leichterer Fix das Ziel erreicht, statt Algorithmen blind neu zu schreiben:
   1. **Nichts tun.** Entferne Arbeit, deren Ergebnis niemand nutzt, statt sie schneller zu machen.
   2. **Einmal tun, nicht wiederholt.** Verwende Ergebnisse wieder oder cache sie, wenn sie bereits berechnet wurden.
   3. **Weniger tun.** Verkleinere Verarbeitungsumfang, Felder oder Batch-Größe.
   4. **Später tun.** Verschiebe Arbeit mit Lazy Loading, bis sie tatsächlich benötigt wird.
   5. **Außer Sichtweite tun.** Verlagere Arbeit in einen asynchronen Hintergrund-Task oder berechne sie vorab.
   6. **Parallel tun.** Führe unabhängige langsame Schritte nebenläufig aus.
   7. **Günstiger tun.** Wechsle Algorithmen oder Datenstrukturen erst dann, wenn die ersten sechs Schritte das Ziel noch verfehlen.
3. **Jede Einheit verifizieren und Artefakte vergleichen.** Bei Änderungen über Funktionsgrenzen hinweg führt der Agent zuerst `/architect` aus, um die Struktur festzuzurren, übergibt die Implementierung an einen Subagenten, verifiziert jede Einheit und erfasst einen Trace nach dem Fix. Er lädt beide Trace-Dateien in SQLite, um sie zu vergleichen. Nicht eindeutige Ergebnisse oder Messungen auf dem falschen Codepfad bestehen die Verifikation nicht. Der Abschlussbericht nennt Basiswert, Wert nach dem Fix, prozentuale Veränderung und die Pfade der Trace-Dateien.

**Wenn du nur weißt, dass es "langsam" ist, aber nicht wo**: Eine Beschreibung wie "die Listenseite ruckelt, sobald viele Daten vorliegen, besonders beim Scrollen" lässt sich schwer in Akzeptanzkriterien übersetzen. Nutze zuerst `/reframe`, um das Symptom in etwas Messbares zu verwandeln:

```text
/reframe Die Listenseite ruckelt, sobald viele Daten vorliegen, besonders beim Scrollen. Bei wenigen Daten ist sie unauffällig.
```

Es trennt die wahrscheinlichen Ursachen (zu viele gerenderte Knoten, Neuberechnung bei jedem Scroll-Ereignis, lange Tasks, die den Main-Thread blockieren), nennt zu jeder die passende Messgröße und liefert die zugehörigen Fachbegriffe wie "virtualisierte Liste" und "Long Task". Sobald du die wahrscheinlichste Ursache auswählst, schreibe einen `/poteto-mode`-Prompt mit Basiswert und Zielwert im obigen Format.

## Szenario 2: Gespeicherte Trace-Dateien analysieren (`trace-forensics`)

Anders als `runtime-forensics`, das sich an einen laufenden Prozess anhängt, untersucht `trace-forensics` **gespeicherte lokale Trace-Artefakte** (wie `.cpuprofile`, `.json.gz`, `.heapsnapshot` oder Hang-Dump-Dateien). Es liest ausschließlich vorhandene Daten und startet das Programm nicht erneut.

```text
/poteto-mode Folge dem Trace-Forensics-Workflow zur Analyse von artifacts/worker.cpuprofile. Finde die langsamsten Aufrufpfade samt ihrer Quelldateien und Zeilennummern. Gib nur Diagnosebefunde zurück und ändere keinen Code.
```

**Was als Nächstes passiert**:

1. **In einem isolierten Subagenten parsen.** Bei großen Trace-Dateien beauftragt der Agent einen Subagenten, Samples, Stack-Frames oder Knoten für Abfragen in SQLite zu laden, und gibt nur eine knappe Zusammenfassung an die Hauptkonversation zurück, damit Rohdaten das Kontextfenster nicht füllen.
2. **Hotspots und Retainer-Ketten lokalisieren.** Bei Latenz baut der Agent den heißen Aufrufbaum auf. Bei Speicherlecks verfolgt er die GC-Retainer-Kette (den Referenzpfad, der die Garbage Collection blockiert) zurück zur Quelle. Bei Hang-Dumps identifiziert er blockierte Threads und worauf sie warten.
3. **Auf Quellcode abbilden und Konfidenz angeben.** Heiße Stack-Frames werden über Symbolinformationen auf Dateien und Zeilennummern abgebildet, und der Agent benennt fehlende Symbole ehrlich. Liegen gepaarte Vorher-Nachher-Dateien vor, vergleicht er beide zur Bestätigung. Bei nur einem einzelnen Trace kennzeichnet er den Befund als die stärkste durch den Trace gestützte Hypothese und liefert eine schreibgeschützte Diagnose ohne Codeänderung.

## Szenario 3: Mehrstufige Metrik-Optimierung durchführen (`hillclimb`)

Wenn das Ziel kein einmaliger Fix ist, sondern eine zentrale Metrik unter einen Zielschwellenwert gedrückt werden soll, nutze die `hillclimb`-Schleife. Sie erzwingt strikte Einzelschritt-Experimentdisziplin: **Pro Runde genau eine Hypothese ändern und einmal messen; die Änderung nur dann behalten und für sich committen, wenn die Metrik den Rauschpegel überwindet und alle Regressionsprüfungen bestehen, andernfalls vollständig zurückrollen**. Sie stapelt niemals unverifizierte Änderungen.

```text
/poteto-mode Der nächtliche Abrechnungs-Job hat aktuell eine Median-Laufzeit von 48 Sekunden. Ziel ist es, ihn iterativ zu optimieren, bis die Laufzeit um über 50 % sinkt, bei mindestens 10 Runden. Folge dem Hillclimb-Workflow: Baue und friere zuerst das Mess-Harness ein und protokolliere jeden Versuch in decision.tsv.
```

**Was als Nächstes passiert**:

1. **Das Mess-Harness kalibrieren und einfrieren.** Der Agent wählt eine realistische Workload, die die Verlangsamung reproduziert, legt eine einzelne Metrik und Optimierungsrichtung fest und definiert eine Stopp-Regel, die Zielverbesserung mit einer Mindestrundenzahl koppelt, um vorzeitiges Abbrechen auf Rauschen zu verhindern. Das Harness muss High/Low-Sensitivitätsprüfungen und `/benchmark-checklist` bestehen sowie Fehlerzahlen und tatsächlich geleistete Arbeit ausgeben, bevor es eingefroren wird. Nachfolgende Runden bilden den Median über mehrere Läufe hinter einem komplett grünen Regressions-Gate.
2. **Ein Entscheidungsprotokoll führen.** Mit `/show-me-your-work` pflegt der Agent eine nicht committete Datei `decision.tsv`, die zu jeder Runde Hypothese, Änderung, Vorher-Nachher-Metriken, Regressionsstatus und Behalten-oder-Zurückrollen-Entscheidung protokolliert.
3. **Iterieren und Plateaus durchbrechen.** Jede Runde schlägt eine konkrete, architektonisch begründete Hypothese vor (in der Reihenfolge der 7 Regeln, ohne vor Erreichen der Stopp-Bedingung abzubrechen). Konfliktfreie Hypothesen gehen für parallele Erkundung an Subagenten in getrennten Worktrees. Auf einem Plateau wechselt der Agent die Regelkategorie, kombiniert Gewinne knapp unter der Schwelle oder vereinfacht Code, wobei Korrektheit und Einfachheit immer Vorrang vor rohen Zahlen behalten.

## Jeden Zahlensatz mit `/benchmark-checklist` prüfen

`/benchmark-checklist` ist die Arbeitsform des Prinzips `explain-the-number`. `perf-issue` und `hillclimb` führen sie automatisch aus; rufe sie direkt auf, sobald du außerhalb davon einen Benchmark ausgeführt hast, eine Speedup-Zahl in einen PR aufnehmen willst oder die zu gut klingende Behauptung einer anderen Person testen möchtest (siehe [PRs anderer prüfen, Threads sichten und Speedup-Behauptungen verifizieren](10-review-others-prs-and-threads.md) beim Review von Zahlen aus dem Team):

```text
/benchmark-checklist Prüfe die Behauptung eines 40-%-Speedups beim Bestellexport, bevor sie in den PR geht: Bestätige den aktiven Begrenzer, Produktionskonfiguration auf beiden Seiten sowie die Mediane und Streuung aus 5 alternierenden Runden.
```

Selbst für einen schnellen Einzellauf-Plausibilitätscheck prüfe die Punkte 4 und 7 und gib an, dass nur ein Lauf stattgefunden hat. Notiere vor dem Lauf deine erwartete Behauptung, lies nach, was der Timer des Skripts tatsächlich misst, und prüfe Systemlast und Kernanzahl mit `uptime` und `nproc`. Beantworte dann diese 7 Fragen anhand echter Laufbelege:

1. **Warum ist es nicht doppelt so schnell?** Identifiziere den Begrenzer, der den Durchsatz deckelt (etwa Single-Core-CPU, I/O, Syscalls oder ein gesättigter Lastgenerator). Läufe mit angehängtem Profiler zählen nicht für Endergebnisse.
2. **Liefen beide Seiten mit Produktionseinstellungen?** Release-Builds, Batch-Transaktionen, Connection-Pools und warmer/kalter Cache-Zustand müssen übereinstimmen, damit sich Standardeinstellungen nicht als Code-Unterschiede tarnen.
3. **Hat das Ergebnis physikalische Grenzen geschlagen?** Prüfe Bandbreite, Rechengrenzen und Amdahls Obergrenze (das Entfernen eines 10-%-Schritts ergibt insgesamt höchstens rund 11 % Speedup). Ein Überschreiten der Grenze bedeutet, dass echte Arbeit übersprungen wurde.
4. **Gab es stille Fehler?** Zähle Fehlerraten und validiere die Korrektheit der Ausgaben. Schnelle Fehlerabbrüche erzeugen oft Scheinspeedups.
5. **Ist das Ergebnis reproduzierbar?** Führe mindestens 5 alternierende A/B-Runden durch und prüfe Median und Streuung. Unterschiede kleiner als das Rauschen bedeuten keinen messbaren Unterschied.
6. **Zählt es Ende-zu-Ende?** Kombiniere Mikrobenchmarks mit Ende-zu-Ende-Latenz unter realistischem Datenvolumen und realistischer Nebenläufigkeit, um zu bestätigen, dass lokale Gewinne die echte Wartezeit senken.
7. **Lief die Arbeit tatsächlich innerhalb des gemessenen Zeitfensters?** Bestätige, dass Requests den Server erreicht haben, der Code die Daten gelesen und geschrieben hat und die Ergebnisse weiterverarbeitet wurden, um nicht iterierte Generatoren, nicht erwartete async-Aufrufe oder Dead-Code-Eliminierung auszuschließen.

Stelle dem Abschlussbericht das Urteil voran (schneller, langsamer, kein messbarer Unterschied oder nicht eindeutig), gefolgt von Zahlen mit Einheiten, Rundenzahl, Streuung und dem aktiven Begrenzer. Kannst du den Begrenzer nicht benennen oder lief eine Seite ungetunt, markiere das Urteil als nicht eindeutig.

## Wie es weitergeht

- Wenn eine Verlangsamung auch sporadische Fehler oder eine Leerlauf-CPU-Last in einem laufenden Prozess umfasst, kehre zurück zu [Bugs mit `/poteto-mode` untersuchen und beheben](04-investigate-and-fix-bugs.md) für `runtime-forensics`.
- Wenn du während des Code-Reviews die Benchmark-Behauptung eines Teammitglieds prüfst, lies [PRs anderer prüfen, Threads sichten und Speedup-Behauptungen verifizieren](10-review-others-prs-and-threads.md).
- Um Kosten und Nutzen mehrstufiger `hillclimb`-Läufe abzuwägen und zu wissen, wann man stoppt, lies [Kostengrenzen und Fehlerbehebung](14-cost-boundaries-and-troubleshooting.md).
