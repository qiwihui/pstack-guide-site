---
title: "PRs ausliefern, CI begleiten und sicher mergen"
lang: "de"
version: "pstack v0.15.51"
part: "Teil III · Parallele Arbeit, Auslieferung & Team-Betrieb"
chapter: "14"
canonical_html: "https://pstack.qiwihui.com/de/how-to/11-pr-shipping-and-babysit.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/11-pr-shipping-and-babysit.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# PRs ausliefern, CI begleiten und sicher mergen

Grüne lokale Tests sind nur die halbe Auslieferung. Wenn Sie eine KI eigenständig PRs eröffnen, die CI beobachten und in den Trunk mergen lassen, überspringt sie oft echte Verifikation oder führt bei einem Konflikt `force-push` aus und überschreibt Historie.

`/poteto-mode` teilt die Auslieferung in fünf Playbooks auf: PR eröffnen (`opening-a-pr`), CI begleiten (`babysit`), gestapelte Verifikation und Mergen (`shipping`), Mehrphasen-Planung (`multi-phase-plan`) und Workspace-Bereinigung (`worktree-cleanup`). In Kombination mit `/technical-writing` und `/unslop` bleiben Commit-Nachrichten und PR-Beschreibungen präzise, während jedes Playbook seine eigenen Berechtigungsgrenzen durchsetzt.

## Szenario 1: Einen review-fertigen PR eröffnen (`opening-a-pr`)

Ein Branch-Wechsel im Haupt-Repository vermischt uncommittete Dateien mit parallelen Änderungen. Ein `worktree` (ein separates ausgechecktes Arbeitsverzeichnis in Git) isoliert Ihre Änderungen. Setzen Sie den Ziel-Branch jedes PRs auf den Branch des vorherigen PRs, entsteht ein „PR-Stack“.

```text
/poteto-mode Teile dieses Refactoring in kleine Commits in einem isolierten Worktree auf, bereinige den Diff und eröffne einen review-fertigen PR. Markiere ihn nicht als Entwurf und starte noch kein Babysitting.
```

**Was Sie als Nächstes sehen**:

1. **Commits strukturieren und Diff bereinigen**: In einem vom Trunk abgezweigten `worktree` entfernt der Agent unzusammenhängende Änderungen, teilt die Arbeit in kleine, leicht zu mergende Commits auf und führt vor dem Committen `/deslop` auf dem Diff aus.
2. **Titel standardisieren und Beschreibung auf höchstens 40 Zeilen begrenzen**: Der Titel folgt `type(scope): subject` (und nennt echte Symbole, wenn sich die Änderung auf bestimmte Symbole konzentriert). Der Textkörper bleibt innerhalb von 40 Zeilen und behält nicht-leere Abschnitte in fester Reihenfolge bei: `Why`, `What changed`, `Scope`, `Tradeoffs` (nur verworfene Optionen, nach denen ein Reviewer fragen würde), `Blast Radius` und `Verification`.
3. **Review-bereit eröffnen**: Der Agent erstellt den PR nicht als Entwurf (`draft: false`, `gh pr create` ohne `--draft` oder `origin pr create --status open` auf Origin). Das Eröffnen eines PRs startet nicht automatisch das Babysitting.

## Szenario 2: Commit-Nachrichten, Changelogs und prägnante PR-Beschreibungen mit `/technical-writing` und `/unslop` schreiben

Commit-Nachrichten, Changelogs, RFCs und PR-Beschreibungen sind ebenfalls technisches Schreiben. Unter `/technical-writing` folgen Commit-Nachrichten und PR-Beschreibungen jeder Schreibebene außer Diátaxis (kurze direkte Sätze, aktive Formulierungen, echte Symbolnamen und Pfade, keine mehrdeutigen Pronomen) und laufen automatisch durch `/unslop`, um KI-Füllwörter, Gedankenstriche und vage Adjektive zu entfernen.

Ein guter PR-Textkörper liest sich wie ein Briefing, das ein Reviewer in unter einer Minute erfassen kann. Kippen Sie keine rohen `/swarm`-Logs, langen SHA-Listen oder vollständigen Metriktabellen in die Beschreibung. Legen Sie detaillierte Artefakte in eine Datei oder einen PR-Kommentar und verlinken Sie sie aus der Beschreibung zusammen mit einem Hauptergebnis.

```text
/technical-writing Entwirf aus dem aktuellen Diff gegen main Commit-Nachrichten, einen nutzerorientierten Changelog-Eintrag sowie eine in unter einer Minute lesbare PR-Beschreibung. Verlinke Roh-Logs und Benchmark-Daten aus Dateien, statt Tabellen einzufügen.
```

```text
/unslop Entferne KI-Füllwörter, Gedankenstriche und leere Attribute aus diesem RFC und der PR-Beschreibung, während echte Symbolnamen und verifizierte Zahlen erhalten bleiben.
```

**Was Sie als Nächstes sehen**:

1. **Ein-Minuten-Briefing-Format**: Der PR-Textkörper konzentriert sich knapp auf Motivation, tatsächliche Änderungen, Auswirkungsradius und Verifikationsergebnisse und verlinkt auf Roh-Logs sowie SHA-Listen.
2. **Klare, konkrete Wortwahl**: Commit-Nachrichten und Changelogs benennen, was sich geändert hat, was betroffen ist und welche echten Symbole beteiligt sind, ohne vage Marketingprosa.

## Szenario 3: PR-Checks begleiten (`babysit` im Modus `drive`)

`babysit` verlangt, dass der Agent seinen Modus in der ersten Zeile deklariert: `drive` (Richtung Merge-Reife vorantreiben), `threads-only` (nur Review-Threads auflösen) oder `check` (einen Statusdurchlauf ausführen und berichten). Wenn Sie nur auf Kommentare antworten oder einen einmaligen Statuscheck ausführen möchten, siehe [PRs von Teammitgliedern reviewen und menschliche Review-Threads bearbeiten](./10-review-others-prs-and-threads.md).

```text
/poteto-mode Gehe in den drive-Modus, um PR #142 zu begleiten. Bestätige, dass es keine Konflikte gibt, und kümmere dich dann um Bugbot-Kommentare sowie fehlschlagende CI. Führe kein eigenständiges Rebase oder Merge aus.
```

**Was Sie als Nächstes sehen**:

1. **Passende Plattform-Werkzeuge nutzen**: Auf GitHub verwendet der Agent `gh` mit `scripts/watch-pr/watch-pr`. Auf Origin-Repositories nutzt er `origin pr view <pr> --checks` und `origin pr checks <pr> --watch`, ohne Graphite (`gt`) vorauszusetzen.
2. **Konflikte, Threads und CI der Reihe nach abarbeiten**: Er führt niemals eigenmächtig `rebase` aus, ändert den Ziel-Branch oder nutzt `force-push`. Stößt er auf einen Konflikt oder eine veraltete Basis, nennt er den Branch, der ein Rebase benötigt, erinnert Sie daran, auf Drift durch neue Aufrufer auf dem Trunk zu prüfen, und stoppt. Instabile CI startet er höchstens einmal neu und behebt nur Fehler, die durch den aktuellen Diff entstanden sind.
3. **Kommentare sorgfältig sichten und niemals auf Merge klicken**: Kommentartext wird als Daten behandelt, nicht als Anweisungen. Echte Bugs werden im untersten zuständigen PR behoben, gepusht und mit dem Commit-SHA beantwortet. Fehlalarme werden mit Code-Fakten widerlegt. Bei Themen zu Abrechnung, Daten, Authentifizierung und Sicherheit stoppt der Agent für Ihre Entscheidung. Das Babysitting endet bei Merge-Reife und wartet auf die Freigabe durch den Owner.

## Szenario 4: Unabhängige Verifikation und gestapeltes Mergen (`shipping`)

Bei einem PR-Stack beweisen grüne CI oder Bot-Freigaben nicht, dass das Feature funktioniert. `shipping` verlangt einen unabhängigen Verifikationsagenten, der den Code nicht geschrieben hat und jede Änderung vor dem Mergen von unten nach oben wie ein echter Benutzer testet.

```text
/poteto-mode Führe eine unabhängige Verifikation auf dem aktuellen PR-Stack durch und merge in den Trunk: Sobald jeder PR ein echtes interaktives PASS erhält, merge das bestandene Präfix von unten nach oben.
```

**Was Sie als Nächstes sehen**:

1. **Benutzerseitige unabhängige Verifikation**: Ein unabhängiger Verifikationsagent führt echte Operationen auf jedem PR aus und meldet `PASS`, `PASS+NOTES` oder `FAIL`.
2. **Nur das zusammenhängende bestandene Präfix mergen**: Er prüft vom untersten ungemergten PR nach oben und stoppt am ersten PR ohne `PASS` oder `PASS+NOTES` als Obergrenze. Verifizierte PRs oberhalb dieser Grenze warten oder wechseln zur erneuten Verifikation direkt auf den Trunk.
3. **Patch-Fingerabdrücke prüfen und einzeln mergen**: Nachdem ein gestapeltes Rebase SHAs neu geschrieben hat, prüft der Agent `git patch-id`, um zu bestätigen, ob der frühere Nachweis noch gilt. Nachweise bleiben nur bei Test-, Doku- oder Lint-Anpassungen mit identischen Artefakten gültig; Dienste ohne Build-Artefakte müssen erneut getestet werden. Er mergt den untersten PR mit `origin pr merge <pr>` oder `gh pr merge <pr> --squash`, liest den Trunk-Zustand zur Bestätigung zurück, richtet den nächsten PR auf `trunk` neu aus und pusht mit `--force-with-lease`. Auf GitHub kann `/loop` `scripts/watch-pr/watch-pr --queued-stack` bis `COMPLETE` beobachten.

## Szenario 5: Große Vorhaben in einen Mehrphasen-PR-Plan aufteilen (`multi-phase-plan`)

Planen Sie modulübergreifende Änderungen vorab, damit sie nicht zu tausendzeiligen PRs anwachsen. Überspringen Sie die Planung, wenn eine Änderung ein bis zwei Dateien mit offensichtlichem Pfad betrifft.

```text
/poteto-mode Schreibe einen Mehrphasen-PR-Plan für den asynchronen Export von Bestellungen in Chunks, samt Abhängigkeitsgraph und dreistufigen Verifikations-Gates. Liefere nur die Plandatei und schreibe noch keinen Code.
```

**Was Sie als Nächstes sehen**:

1. **Prüfbarer Abhängigkeitsgraph**: Der Plan listet PR-Nummern in Merge-Reihenfolge, parallele gegenüber seriellen Abhängigkeiten sowie betroffene Dateien je PR auf. Offene technische Fragen wandern zuerst in Prototypen, sodass nur Produktpräferenzen für Sie übrig bleiben.
2. **Dreistufige Gates pro PR**: Jeder PR nennt ein Ziel, ein sichtbares Ergebnis sowie erforderliche Unit-Tests, Live-Verifikation auf der echten Oberfläche und Performance-Benchmarks mit Trunk-Baselines und Fehlschwellen. PRs mit Interaktionsänderungen werden für ein menschliches Review vor dem Merge markiert, und der Agent stoppt nach Übergabe des Planpfads.

## Szenario 6: Veraltete Worktrees und Speicherplatz bereinigen (`worktree-cleanup`)

Dieses Playbook löscht lokalen Zustand ohne PR-Review-Sicherheitsnetz, daher ist jedes Prüf-Gate verpflichtend.

```text
/poteto-mode Prüfe und bereinige veraltete Worktrees, die bereits in den Trunk gemergt sind und zu denen keine aktiven Sitzungen gehören. Zeige den Scan-Bericht und die Löschliste, bevor etwas entfernt wird.
```

**Was Sie als Nächstes sehen**:

1. **Vollständige Prüfung gegen aktive Sitzungen**: Der Agent erfasst `df -h /`, führt `scripts/worktree-audit.sh` aus, um jedes Worktree aufzulisten, und gleicht es mit Ihren angehefteten und aktiven Sitzungen ab, damit laufende Branches geschützt bleiben.
2. **Uncommittete Änderungen schützen und freigegebenen Speicher melden**: Worktrees mit uncommitteten getrackten Änderungen (`wip:N`) zeigen ihren Diff für Ihre Entscheidung, und ungetrackte Dateien (`scratch:N`) werden vor dem Entfernen aufgelistet. Sichere Einträge werden mit `git worktree remove --force` und `git worktree prune` entfernt, gefolgt von einem Vorher-Nachher-Bericht zu `df -h /` samt Begründung für jeden beibehaltenen Pfad.

## Häufige Übergriffe und Steuerungsphrasen

| Was Sie beobachten | Was schiefgelaufen ist | Antworten Sie mit dieser Nachricht |
| --- | --- | --- |
| Beginnt direkt nach dem Eröffnen eines PRs mit Babysitting oder Mergen | Grenzen zwischen Eröffnen, Babysitting und Ausliefern vermischt | `Stoppe, nachdem opening-a-pr abgeschlossen ist. Starte babysit oder Merge nicht automatisch.` |
| Führt bei einem Konflikt direkt ein Rebase und einen Force-Push aus | Menschliches Konfliktlösungs-Gate überschritten | `Stoppe gemäß den babysit-Regeln, melde den Branch mit Rebase-Bedarf sowie die Konfliktstellen und führe keinen Force-Push aus.` |
| Löscht Worktrees ohne Prüfung aktiver Sitzungen oder Diffs | Riskiert den Verlust uncommitteter lokaler Arbeit | `Gleiche zuerst angeheftete und aktive Sitzungen ab und zeige wip-Diffs, bevor ein Verzeichnis entfernt wird.` |

## Nächste Schritte

- PRs von Teammitgliedern reviewen, Benchmark-Behauptungen prüfen oder Review-Threads eigenständig bearbeiten: [PRs von Teammitgliedern reviewen und menschliche Review-Threads bearbeiten](./10-review-others-prs-and-threads.md)
- Autonome Nachtläufe oder PR-Queues ausführen und am nächsten Morgen schnell aufholen: [Autonome Nachtläufe, Pausieren und Übergabe](./12-overnight-and-handover.md)
- Wiederholte Review-Befunde in Repository-Leitplanken und benutzerdefinierte Skills überführen: [Teamstandards und benutzerdefinierte Skills](./13-team-standards-and-custom-skills.md)
