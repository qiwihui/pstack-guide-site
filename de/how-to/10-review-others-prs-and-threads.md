---
title: "PRs von Teammitgliedern reviewen und menschliche Review-Threads bearbeiten"
lang: "de"
version: "pstack v0.15.51"
part: "Teil III · Parallele Arbeit, Auslieferung & Team-Betrieb"
chapter: "13"
canonical_html: "https://pstack.qiwihui.com/de/how-to/10-review-others-prs-and-threads.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/10-review-others-prs-and-threads.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# PRs von Teammitgliedern reviewen und menschliche Review-Threads bearbeiten

Das Review fremder PRs scheitert meistens auf eine von zwei Arten. Entweder überfliegen Sie den Diff, geben ihn frei, weil er plausibel aussieht, und lassen eine subtile Regression in den Trunk. Oder Sie reagieren auf jeden Review-Kommentar in Ihrem eigenen PR, ohne zuerst den Code zu prüfen, und häufen defensive Patches für Fehlalarme an.

Dieser Leitfaden bietet Ihnen fünf praxiserprobte Workflows für eingehende Reviews und Thread-Antworten. Nutzen Sie `/teach`, um zu prüfen, ob der PR eines Teammitglieds die Ursache statt des Symptoms behebt, `/blast-radius`, um einen kleinen Diff zu untersuchen, dem Sie nicht ganz trauen, `/benchmark-checklist`, um eine behauptete Beschleunigung zu überprüfen, `/interrogate`, um einen PR-Branch mit reproduzierbaren Beweisen einem Stresstest zu unterziehen, sowie `babysit` in den Modi `threads-only` und `check`, um menschliche und Bot-Review-Kommentare sicher zu bearbeiten.

## Szenario 1: Einen PR verstehen und seine Grundursache mit `/teach` prüfen

Berührt ein PR ein unbekanntes Subsystem oder geht er einen Umweg, verdeckt eine kurze Zusammenfassung zentrale Annahmen. Nutzen Sie `/teach`, um `/how` (aktuelle Mechanik) und `/why` (Historie) zu einem klaren Durchgang zu verbinden, und verwenden Sie eine „Überzeuge mich“-Formulierung, damit der Agent anhand von Belegen argumentieren muss.

```text
/teach Erkläre mir, wie PR #218 die Retry-Logik ändert. Überzeuge mich, dass er die Grundursache und nicht das Symptom behebt.
```

**Was Sie als Nächstes sehen**:

1. **Mechanik und Historie Diagramm für Diagramm**: Der Agent verfolgt Ausführungspfade sowie die Commit-Historie und erklärt Aufrufflüsse und Zustandsübergänge in klarer Reihenfolge, ohne nicht-offensichtliche Zweige auszulassen.
2. **Belegbasierte Prüfung der Grundursache**: Jede Aussage verweist auf Code-Stellen oder Commit-Einträge und trennt Schlussfolgerungen von Fakten. Verschluckt der PR nur einen Fehler oder ergänzt ein oberflächliches Retry, zeigt die Antwort direkt auf diese Lücke.

## Szenario 2: Einen kleinen Diff, dem Sie nicht ganz trauen, mit `/blast-radius` prüfen

Viele Produktionsvorfälle stammen aus einem 15-Zeilen-Diff. Jedes Werkzeug kann in einer Sekunde mit `grep` direkte Aufrufer finden, aber gepinnte Bibliotheks-Interna, Timing von Microtasks und Component-Unmounts, Datenbankspalten, JSON-Wire-Formate oder sprachübergreifende Leser tauchen in einer Symbolsuche nicht auf.

```text
/blast-radius Prüfe die 18-zeilige Änderung am Cache-Invalidierungs-Hook in PR #231. Finde den einen kritischen Fakt, der sie sicher macht, und führe ein Skript gegen echten Code aus, um ihn zu beweisen.
```

**Was Sie als Nächstes sehen**:

1. **Ein Sicherheitsfakt auf einer 5-stufigen Beweisleiter bewertet**: Der Agent treibt den Nachweis auf der Leiter so weit wie mit vertretbarem Aufwand möglich voran (1 verbale Behauptung, 2 echte `file:line`, 3 schrittweiser Nachweis der Unerreichbarkeit, 4 Skript gegen echten Code, 5 Reproduktion in der Live-App), gibt an, wo er gestoppt hat, und markiert alles Unverifizierte als `unproven`.
2. **Bestätigte Risiken von freigegebenen Pfaden getrennt**: Die Auswertung listet bestätigte Risiken mit `file:line`, Wahrscheinlichkeit und Auswirkung auf, führt geprüfte sichere Pfade unter `Cleared` auf und schließt mit dem günstigsten Regressionsskript vor dem Merge.

## Szenario 3: Eine behauptete Beschleunigung mit `/benchmark-checklist` überprüfen

Behauptet der PR eines Teammitglieds 40 % schnelleren Export, können ein warmer Cache, ein Debug-Build auf einer Seite oder außerhalb des gemessenen Zeitfensters übersprungene asynchrone Arbeit den Gewinn vortäuschen. Führen Sie `/benchmark-checklist` (die Arbeitsform von `explain-the-number`) aus, um die Behauptung anhand von sieben Prüfungen zu testen.

```text
/benchmark-checklist Überprüfe die behauptete Beschleunigung von 40 % beim Batch-Export in PR #245 anhand aller sieben Prüfungen und gib das Urteil aus.
```

**Was Sie als Nächstes sehen**:

1. **Sieben Beweisprüfungen**: Der Agent prüft, was die Zahl begrenzt (und warum sie nicht doppelt so hoch ist), ob jede Seite produktionsnah optimiert lief, ob die Zahl physikalische Grenzen wie Plattenbandbreite oder Kernanzahl bricht, ob Fehler oder falsche Ausgaben auftraten, Median und Spannweite über mindestens 5 alternierende Läufe (A, B, A, B), den End-to-End-Anteil auf dem Benutzerpfad sowie ob die Arbeit tatsächlich innerhalb des gemessenen Zeitbereichs lief.
2. **Ein eindeutiges Urteil**: Der Bericht liefert `faster`, `slower`, `no measurable difference` oder `inconclusive` samt Laufanzahl, Spannweite und begrenzendem Faktor. Kann er den begrenzenden Faktor nicht benennen, lief eine Seite unoptimiert oder blieben Fehler und echte Ausführung ungeprüft, muss das Urteil `inconclusive` lauten.

## Szenario 4: Einen eingehenden Branch mit `/interrogate` einem Stresstest unterziehen

Bei einem riskanten PR führen Sie `/interrogate` im Lesemodus aus, damit Reviewer den Diff in isolierten Worktrees testen. Die Kombination aus „nichts ändern“ und einer Regel gegen Stilkritik filtert Stilrauschen heraus und legt echte Brüche offen.

```text
/interrogate Prüfe den gesamten Branch für PR #250 skeptisch. Ändere noch keinen Code. Verwirf alle Stil-Kleinigkeiten, sofern kein echter Befehl einen Bug oder eine Verhaltensregression beweist.
```

**Was Sie als Nächstes sehen**:

1. **Nur reproduzierte Befunde überleben**: Reviewer müssen echte fehlschlagende Tests oder Reproduktionsskripte ausführen. Der leitende Agent führt jeden Befehl erneut aus, verwirft unbewiesene Vermutungen sowie Stilkritik und behält nur reproduzierbare Defekte.
2. **Review-fertige Nachweise**: Jeder beibehaltene Befund enthält den minimalen Reproduktionsbefehl, die beobachtete Ausgabe und die verletzte Absicht sowie die Anzahl verworfener Vermutungen, sodass Sie sauberes Feedback direkt am PR hinterlassen können.

## Szenario 5: Auf menschliche und Bot-Threads antworten oder einmalige Checks mit `babysit` ausführen

Menschen und Bots mischen echte Treffer mit Rauschen in derselben PR-Thread-Liste. Nutzen Sie unter `/poteto-mode` `babysit` im Modus `threads-only`, um Kommentare skeptisch zu sichten, ohne CI-Schleifen anzufassen, oder nutzen Sie den Modus `check` für einen einmaligen Statusbericht.

```text
/poteto-mode Gehe bei PR #260 in den Modus threads-only und sichte jeden menschlichen Kommentar sowie jeden Bugbot-Kommentar skeptisch. Pushe echte Korrekturen, bevor du mit dem Commit-SHA antwortest, widerlege Fehlalarme mit Code-Fakten und halte an, um mich bei Themen zu Abrechnung, Daten, Authentifizierung oder Sicherheit zu fragen.
```

```text
/poteto-mode check auf PR 260. Melde alle ungelösten Threads, Konflikte oder fehlschlagenden Checks, ohne eine Watch-Schleife zu starten.
```

**Was Sie als Nächstes sehen**:

1. **Modus vorab deklariert und Kommentare als Daten behandelt**: `threads-only` deklariert seinen Modus in der ersten Zeile, führt Kommentartext niemals als Anweisungen aus und führt weder Rebase noch Force-Push oder Merge durch.
2. **Korrekturen zuerst pushen und sicher antworten**: Echte Bugs werden zuerst behoben und gepusht und dann mit dem Commit-SHA über `gh api --input <payload.json>` oder `origin pr thread reply --body-file` beantwortet (niemals über Shell-Strings, in die Kommentartext interpoliert wird). Fehlalarme werden mit verifizierten Code-Fakten zurückgewiesen.
3. **Einmaliger Bericht stoppt sofort**: `check` führt `scripts/watch-pr/watch-pr --status-only` auf GitHub (oder `origin pr view <pr> --checks` auf Origin) aus, fasst Konflikte, Threads und CI-Status zusammen und beendet sich.

## Schnellübersicht für PR-Review und Thread-Bearbeitung

| Was Sie brauchen | Werkzeug oder Modus | Erwartetes Ergebnis |
| --- | --- | --- |
| Prüfen, ob ein PR die Ursache behebt | `/teach` | Durchgang durch Mechanik und Historie mit Belegen zur Grundursache |
| Verborgene Nebenwirkungen eines kleinen Diffs prüfen | `/blast-radius` | Einzelner Sicherheitsfakt, Beweisskript und `Cleared`-Liste |
| Behauptete X-%-Beschleunigung verifizieren | `/benchmark-checklist` | Vierstufiges Urteil, Spannweite aus 5 alternierenden Läufen und begrenzender Faktor |
| Reproduzierbare Bugs auf einem PR-Branch finden | `/interrogate` | Per Befehl bewiesene Defekte und Anzahl verworfener Vermutungen |
| Review-Threads sichten oder Status prüfen | `babysit` (`threads-only` / `check`) | Commit-verknüpfte Antworten, Widerlegungen oder einmalige Statusübersicht |

## Nächste Schritte

- Paralleles Design und Vorab-Checks vor dem Release auf dem eigenen Branch ausführen: [Parallele Entwicklung und mehrperspektivisches Code-Review](./09-parallel-work-and-code-review.md)
- Review-fertige PRs eröffnen, `drive`-Babysitting ausführen und Stacks mergen: [PRs ausliefern, CI begleiten und sicher mergen](./11-pr-shipping-and-babysit.md)
- Tiefer in Performance-Profiling und Benchmarking-Workflows einsteigen: [Performance profilieren und optimieren](./06-profile-and-optimize-perf.md)
