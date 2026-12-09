---
title: "Ein End-to-End-Feature vom Kontext bis zum gemergten PR durchspielen"
lang: "de"
version: "pstack v0.15.51"
part: "Teil I · Einstieg & Grundprinzipien"
chapter: "02"
canonical_html: "https://pstack.qiwihui.com/de/tutorials/02-end-to-end-feature-walkthrough.html"
markdown_url: "https://pstack.qiwihui.com/de/tutorials/02-end-to-end-feature-walkthrough.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Ein End-to-End-Feature vom Kontext bis zum gemergten PR durchspielen

Nach deiner ersten Aufgabe an einem einzelnen Endpunkt besteht der nächste Schritt darin, `pstack` auf ein reales modulübergreifendes Feature anzuwenden. Der häufigste Fehler bei größeren Vorhaben ist, die KI sofort Code schreiben zu lassen. Ohne abgestimmten Kontext und getestete Schnittstellen landen alle Änderungen in einem einzigen riesigen PR, der schwer zu prüfen und leicht zu beschädigen ist.

Dieses Tutorial begleitet ein konkretes Beispiel vom Start bis zum gemergten PR: das Hinzufügen einer automatischen Eskalations- und Neuzuweisungsregel für überfällige, unbestätigte Support-Tickets. Du durchläufst fünf Schritte, um zu sehen, wie die Phasen von `pstack` nahtlos ineinandergreifen, inklusive Verweisen auf vertiefende Anleitungen bei Bedarf.

## Schritt 1: Kontext, Quellcode und frühere Entscheidungen abgleichen

Bevor du ein modulübergreifendes Feature anfasst, gleiche vier Fakten mit dem Agenten ab: was ihr zuvor besprochen habt, wie der Code heute läuft, warum er so gebaut wurde und ob der Agent dein Ziel wirklich verstanden hat.

Vier rein lesende Befehle übernehmen hier jeweils genau eine Aufgabe: `/recall` durchsucht aktuelle Chats und vorhandenen Kontext; `/how` schickt einen rein lesenden Subagenten los, um den aktuellen Laufzeitfluss und zentrale Typen nachzuverfolgen; `/why` untersucht Commit-Historie sowie PR-Threads und trennt Fakten von Vermutungen; `/in-your-own-words` lässt den Agenten das Ziel in klaren Worten wiedergeben.

```text
/recall unsere Diskussion zur Refaktorierung des Ticket-Routings von letzter Woche und kombiniere sie mit dieser neuen Anforderung: Wir möchten eine automatische Eskalation und Neuzuweisung für überfällige, unbestätigte Tickets einführen. Nutze zuerst /how, um die aktuelle Ticket-Zustandsmaschine und die Dispatch-Pipeline zu erklären. Prüfe anschließend mit /why, warum es heute nur eine manuelle Neuzuweisung gibt und ob automatische Trigger bewusst blockiert wurden. Formuliere zum Schluss mit /in-your-own-words das Ziel so, wie du es verstanden hast. Schreibe noch keinen Code.
```

**Was als Nächstes passiert**:

1. Der Agent fasst aktuelle Diskussionen zusammen und verfolgt dann den Dispatch-Einstiegspunkt, um den gegenwärtigen Laufzeitfluss, Kerntypen und Modulgrenzen offenzulegen.
2. Für historische Design-Entscheidungen zitiert er echte Commits oder PR-Threads. Fehlt ein dokumentierter Grund, gibt er ehrlich an, dass nichts in der Historie festgehalten wurde, statt eine Begründung zu erfinden.
3. Abschließend fasst er Ziel und Umfang in wenigen Sätzen zusammen. Bestätige, dass diese Zusammenfassung deiner Absicht entspricht, bevor du zum Design übergehst.

Einen tiefergehenden Ablauf zum Erkunden unbekannten Codes und zur Eingrenzung des Auswirkungsbereichs findest du unter [Unbekannte Codebasis, Ownership und Design-Historie verstehen](../how-to/02-understand-unfamiliar-code.md).

## Schritt 2: Mit einem Wegwerf-Prototyp experimentieren und Schnittstellen festlegen

Schreibe keinen Produktionscode, solange das Design noch offen ist. Nutze das `prototype`-Playbook, um einen **Wegwerf-Prototyp** in einem temporären Verzeichnis zu bauen (verzichte auf Produktions-Frameworks, Abstraktionen und Unit-Tests; lege konkurrierende Optionen hinter einen Schalter, sammle Screenshots oder Logs zur Entscheidung und verwirf ihn anschließend). Sobald die Richtung steht, hole `/architect` hinzu, um modulübergreifende Datenmodelle und Schnittstellen festzuzurren.

```text
/poteto-mode Für die Konfiguration der Eskalationsregel bei überfälligen Tickets haben wir uns noch nicht zwischen einer festen Schwellenwerttabelle und einer mehrstufigen Eskalationsleiter entschieden. Baue einen umschaltbaren Wegwerf-Prototyp in einem temporären Verzeichnis, simuliere Trigger-Ergebnisse über verschiedene Ticket-Prioritäten hinweg und teile Screenshots zum Vergleich. Bearbeite keinen Projekt-Quellcode. Sobald wir eine Richtung gewählt haben, nutze /architect, um das formale Datenmodell und die Scheduler-Schnittstelle zu entwerfen.
```

**Was als Nächstes passiert**:

1. Der Agent erstellt zwei umschaltbare Varianten in einem isolierten temporären Verzeichnis, lässt realistische Beispieldaten durchlaufen und teilt Screenshots oder Trigger-Logs, während er den Prototyp ausdrücklich als reine Entscheidungshilfe und nicht für einen Merge bestimmt kennzeichnet.
2. Nachdem du dich für eine Option entschieden hast, analysiert `/architect` betroffene Subsysteme und schlägt saubere Datenmodelle sowie Scheduler-Schnittstellen vor.

Details zu Contract-first-README-Design, Prototyp-Abwägungen und `/architect` bietet [Verträge, Architektur und Prototypen vor dem Programmieren festlegen](../how-to/03-design-contracts-and-prototypes.md).

## Schritt 3: Mit `multi-phase-plan` in verifizierbare PR-Stufen zerlegen

Steht das Design und erstreckt sich die Änderung über mehr als zwei oder drei Dateien, zerlege die Arbeit vor dem Programmieren mit dem `multi-phase-plan`-Playbook. Dieses Playbook verlangt, offene technische Fragen zuerst per Prototyp zu klären, und liefert ausschließlich die Plandatei ab, bevor es auf deine Freigabe wartet.

```text
/poteto-mode Zerlege das bestätigte Design für die Eskalation überfälliger Tickets in einen mehrstufigen PR-Plan. Teile es in kleine, unabhängige, mergebare Einheiten auf, gib Abhängigkeiten sowie die drei Verifikations-Gates für jeden PR an und stoppe nach Übergabe des Planpfads für meine Bestätigung.
```

**Was als Nächstes passiert**:

1. Der Plan beginnt mit einer Änderungsübersicht, PR-Nummern in Merge-Reihenfolge sowie einem Abhängigkeitsgraphen, der zeigt, welche PRs parallel abzweigen können, welche auf früheren PRs aufbauen und welchen Dateiumfang jeder PR berühren darf.
2. Jeder PR erhält einen eigenen Abschnitt mit genau einem Ziel, sichtbaren Ergebnissen und drei Verifikations-Gates: Unit-Tests (`unit`), Live-Verifikation über die echte UI oder CLI (`live`) sowie Performance-Prüfungen mit einer `main`-Baseline und Fehlerschwellen (`perf`). Gib den Plan frei, bevor die Implementierung startet.

## Schritt 4: Phasenweise umsetzen, bereinigen und gegnerisches Review fahren

Setze nach der Freigabe jeden PR einzeln mit dem `feature`-Playbook um. Der leitende Agent überwacht Schnittstellen und Akzeptanzkriterien, delegiert die Implementierung an Subagenten, sammelt echte Laufzeitnachweise und strukturiert kleine Commits. Führe vor dem Committen zwei Durchläufe aus:

- **Rauschen entfernen**: Nutze `/deslop` (aus dem Begleit-Plugin `cursor-team-kit`; falls nicht installiert, fordere direkt auf, unbegründete Guards und fachfremde Änderungen zu entfernen) sowie `/unslop`, um Code und Texte zu straffen, und anschließend `/no-comments`, damit ein unabhängiger Prüfer Füllkommentare streicht und echte Invarianten in Typen oder Tests überführt.
- **Gegnerisches Review**: Starte `/interrogate`, sodass verschiedene Modelle Befehle gegen den echten Code ausführen, um Fehler aufzuspüren, und nur durch Reproduktion belegte Defekte behalten.

```text
/poteto-mode Führe PR-1 aus dem Plan aus (Modell der Eskalationsregel und Kern-Scheduler). Verifiziere nach Abschluss mit echten Scheduler-Befehlen, räume den Diff mit /no-comments auf und starte /interrogate mit Fokus auf doppelte Auslösungen und Nebenläufigkeits-Grenzfälle. Liefere die Änderungen und Verifikationsnachweise zurück.
```

**Was als Nächstes passiert**:

1. Der Agent bleibt innerhalb des Dateiumfangs und der Verifikations-Gates von PR-1, hängt Vorher-Nachher-Ausgaben echter Scheduler-Befehle an und bereitet kleine Commits vor.
2. `/no-comments` entfernt Kommentare, die lediglich den Code nacherzählen, und empfiehlt, Warnungen wie „nicht ändern“ in Tests oder Typen umzuwandeln.
3. `/interrogate` meldet reale Risiken samt Live-Reproduktion (plus verworfene Fehlalarme), bereit für priorisierte Korrekturen.

Den vollständigen Ablauf für Multi-Modell-Reviews und parallele Ausführung beschreibt [Parallele Entwicklung und Code-Review aus mehreren Perspektiven](../how-to/09-parallel-work-and-code-review.md).

## Schritt 5: PR öffnen, CI begleiten und vor dem Merge verifizieren

Sobald die lokalen Live-Prüfungen bestehen, geht es an die Auslieferung. `opening-a-pr` ordnet Commits in einem isolierten `worktree` (einem separaten Git-Arbeitsverzeichnis), bereinigt den Diff und öffnet einen zur Prüfung bereiten PR. `babysit` arbeitet Konflikte, Review-Threads und CI der Reihe nach ab, bis der PR mergebereit ist (ohne eigenmächtig zu rebasen, Force-Pushes auszuführen oder auf Merge zu klicken). Bei einem PR-Stack (jeder PR zweigt vom vorherigen ab) schickt `shipping` einen unabhängigen Verifikationsagenten los, um jeden PR an der echten Oberfläche zu testen, und mergt das erfolgreiche untere Segment von unten nach oben.

```text
/poteto-mode Folge opening-a-pr in einem isolierten worktree, um einen prüfbereiten PR für die aktuelle Phase zu öffnen, und nutze anschließend babysit im Drive-Modus, um Review-Threads und CI bis zur Merge-Reife zu klären. Sobald der PR-Stack bereit ist, führe shipping aus, um unabhängig zu verifizieren und von unten nach oben zu mergen.
```

**Was als Nächstes passiert**:

1. Der geöffnete PR ist kein Draft, bleibt unter 40 Zeilen und enthält nur relevanten Kontext, Änderungen, Auswirkungsbereich sowie Verifikationsnachweise.
2. `babysit` filtert irrelevante Fehlalarme heraus, behebt echte Probleme und antwortet mit Commit-Hashes. Bei Konflikten oder veralteter Basis stoppt es und benennt den Branch, der ein Rebase benötigt.
3. `shipping` mergt nicht allein wegen grüner CI; ein unabhängiger Agent durchläuft den echten Nutzerfluss vor dem Bottom-up-Merge und stoppt beim ersten PR, dessen Verifikation fehlschlägt.

Alle Regeln zum Öffnen von PRs, zur Thread-Bearbeitung und zu gestapelten Merges stehen in [PRs ausliefern, CI begleiten und sicher mergen](../how-to/11-pr-shipping-and-babysit.md).

## Kurskorrektur, wenn der Workflow abdriftet

| Was du siehst | Welches Gate übersprungen wurde | Antworte mit diesem Satz |
| --- | --- | --- |
| Der Agent schlägt ein Design vor, bevor er den aktuellen Code oder die Ziele geprüft hat | Kontext- und Zielabgleich | `Stoppe das Design vorerst. Prüfe den aktuellen Stand mit /recall, /how und /why und formuliere das Ziel danach mit /in-your-own-words neu.` |
| Der Agent testet Ideen direkt in Produktionsverzeichnissen samt vollständiger Architektur | Vermischung von Wegwerf-Prototyp und Produktionscode | `Der Ansatz steht noch nicht fest. Verlagere dies als umschaltbaren Prototyp in ein temporäres Verzeichnis und bearbeite keinen Produktionscode.` |
| Der Agent beginnt direkt nach dem Schreiben des Plans mit der Bearbeitung von Geschäftslogik | Pausengate von `multi-phase-plan` umgangen | `multi-phase-plan liefert nur die Plandatei. Mach die Code-Änderungen rückgängig und warte auf meine Bestätigung, bevor du startest.` |
| Vor dem Commit bleiben überflüssige Kommentare stehen oder ein PR wird direkt gemergt | Bereinigung oder unabhängige Verifikation übersprungen | `Führe auf dem Diff zuerst /no-comments und /interrogate aus und starte vor dem Merge eine unabhängige Verifikation über shipping.` |

## Wie es weitergeht

- Lerne, wie du präzisere Prompts schreibst und mit einem Satz gegensteuerst, in [`/poteto-mode` starten, Prompts schärfen und im laufenden Betrieb steuern](../how-to/01-frame-prompts-and-steer.md).
- Verstehe die Engineering-Begründung, warum Verifikation durch einen einzelnen Agenten vor Skalierung kommt, in [Warum Verifikation vor Skalierung kommt](../explanation/01-why-verification-precedes-scale.md).
- Vertiefe tägliche Feature-Arbeit und inkrementelle Refactoring-Muster in [Features entwickeln und sicher refaktorisieren mit `/poteto-mode`](../how-to/05-build-features-and-refactor.md).
