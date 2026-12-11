---
title: "Parallele Entwicklung und mehrperspektivisches Code-Review"
lang: "de"
version: "pstack v0.15.51"
part: "Teil III · Parallele Arbeit, Auslieferung & Team-Betrieb"
chapter: "12"
canonical_html: "https://pstack.qiwihui.com/de/how-to/09-parallel-work-and-code-review.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/09-parallel-work-and-code-review.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Parallele Entwicklung und mehrperspektivisches Code-Review

Wenn eine einzelne KI Code entlang eines einzigen Gedankengangs schreibt, wählt sie oft schon im ersten Schritt die falsche Struktur oder behebt einen unmittelbaren Fehler, während sie nachgelagerte Nebenwirkungen übersieht. Das Aufteilen der Arbeit auf unabhängige, parallel laufende Agenten legt Design-Blindstellen früher offen.

Dieser Leitfaden konzentriert sich auf paralleles Design und Vorab-Reviews vor dem Release auf Ihrem eigenen Branch und deckt sechs `pstack`-Werkzeuge ab. Nutzen Sie `/arena`, um konkurrierende Implementierungen gegeneinander antreten zu lassen und die besten Teile zusammenzuführen, `/swarm`, um Batch-Prüfungen parallel auszuführen, und `/interrogate` für ein rein evidenzbasiertes gegnerisches Review. Nutzen Sie `/blast-radius` zur Prüfung verborgener Auswirkungsgrenzen, `/no-comments` mit `comment-sicko` zum Entfernen von Kommentaren, die schlechten Code kaschieren, sowie `/typescript-best-practices` zur Verschärfung von Typbeschränkungen. Zum Reviewen des PRs einer Kollegin oder eines Kollegen und zum Bearbeiten externer Review-Threads siehe [PRs von Teammitgliedern reviewen und menschliche Review-Threads bearbeiten](./10-review-others-prs-and-threads.md).

## Szenario 1: Konkurrierende Implementierungen gegeneinander antreten lassen und das Beste zusammenführen (`/arena`)

Wenn ein Modul keine eindeutige Standardlösung hat, etwa beim Refactoring einer Authentifizierungs-Middleware oder beim Entwurf einer Job-Retry-Warteschlange, bietet `/arena` einen sichereren Weg als ein einzelner Generierungsdurchlauf. Zunächst wird eine **Rubrik** definiert, also ein kleines Set objektiv bewertbarer Akzeptanzkriterien. Mehrere Modelle setzen die Änderung dann unabhängig in isolierten Workspaces um, und ein modellübergreifender Judge bewertet jeden Kandidaten anhand dieser Rubrik. Schließlich wählt der leitende Agent den klarsten Basis-Branch und überträgt starke Ideen der anderen Kandidaten von Hand.

```text
/arena Entwirf eine Idempotenz-Validierungsschicht für den Bestellerstattungs-Ablauf. Sie muss nebenläufige Deduplizierung sowie verspätete Zahlungs-Callbacks in falscher Reihenfolge unterstützen und eigenständige Unit-Tests enthalten. Jeder Kandidat soll zuerst seine Design-Abwägungen darlegen und anschließend nach Erweiterbarkeit sowie Grenzschärfe bewerten und zusammenführen.
```

**Was Sie als Nächstes sehen**:

1. **Rubrik festlegen und Workspaces isolieren**: Der Agent listet 3 bis 6 bewertbare Kriterien auf und befolgt `separate-before-serializing-shared-state`, indem er jedem Kandidaten ein eigenes Git-Worktree oder Ausgabeverzeichnis zuweist, sodass Änderungen keinen gemeinsamen Zustand überschreiben.
2. **Parallel umsetzen und gegenseitig bewerten**: Kandidaten-Agenten starten gleichzeitig und protokollieren die verworfenen Alternativansätze. Sobald sie fertig sind, bewerten schreibgeschützte Judge-Agenten jeden Punkt der Rubrik und empfehlen einen Basis-Branch.
3. **Die besten Teile übernehmen und verifizieren**: Der leitende Agent liest jeden Branch, wählt den wartungsfreundlichsten Branch aus und übernimmt ein bis zwei starke Ideen der anderen Kandidaten von Hand. Stimmen die Kandidaten weitgehend überein, übernimmt er den Konsens direkt. Weichen sie zu stark voneinander ab, schärft er die Anforderungen nach und startet einen erneuten Lauf. Abschließend führt er Tests gegen den finalen Code aus.

## Szenario 2: Abdeckung aufteilen und Batch-Aufgaben parallel ausführen (`/swarm`)

`/arena` beantwortet, wer eine einzelne Aufgabe am besten umsetzt. `/swarm` löst Fälle, in denen viele gleichartige Prüfungen oder unabhängige Teilaufgaben in einem einzelnen Thread zu lange dauern. Sie können die Arbeit in überlappungsfreie Shards aufteilen, etwa gruppiert nach Verzeichnis oder Endpunkt, oder mehrere Agenten unter einer vorab festgelegten Auswahlregel wie `first pass`, `rank all` oder `best-of` gegeneinander laufen lassen.

Auch die nebenläufige Ausführung folgt `separate-before-serializing-shared-state`. Geben Sie jedem Worker seine eigene Datei, seinen eigenen Branch oder sein eigenes Ergebnisverzeichnis und führen Sie die Ergebnisse erst beim Einlesen zusammen. Serialisieren Sie Zugriffe strukturell über ein Lockfile, einen Single-Writer oder sequenzielle Phasen nur dann, wenn ein einzelnes gemeinsames Schreibziel eine echte Invariante ist, niemals über bloße Prompt-Anweisungen.

```text
/swarm Prüfe, ob alle 12 Admin-Endpunkte unter src/api/ bei Commit 8f3a21c die Admin-Rollenprüfung und Paginierungsgrenzen durchsetzen. Teile die Arbeit in 4 Modul-Shards parallel auf und hänge für jeden gefundenen Defekt einen Reproduktionsbefehl samt Antwort an.
```

**Was Sie als Nächstes sehen**:

1. **Umfang und Commit-Anker festzurren**: Der Agent legt Abschlussbedingungen und Gruppierungsregeln fest. Bei Verifikations- oder Leistungsmessaufgaben hält der Prompt den exakten Git-Commit-SHA sowie die Stichprobenregeln fest.
2. **Unabhängig berichten**: Jeder Subagent liefert nur einen Status `PASS`, `ISSUES` oder `BLOCKED` samt Laufzeitnachweis zurück. Findet er Probleme, listet er jeden nachweisbaren Defekt auf.
3. **Zu einer Übersichtstabelle aggregieren**: Jedes Ergebnis ohne Commit-SHA oder Messumfang wird einmal zur Wiederholung zurückgeschickt. Fehlen diese Angaben weiterhin, verbucht der leitende Agent es als Prüflücke statt als bestanden und gibt anschließend eine Übersichtstabelle sowie eine Einzeilen-Problem-Liste aus.

## Szenario 3: Gegnerische Fehlersuche und Auswirkungsanalyse (`/interrogate` und `/blast-radius`)

Vor dem Merge eines PRs verbirgt Code, der „gut aussieht“, oft subtile Defekte. `pstack` teilt die tiefgehende Selbstprüfung vor dem Release in zwei Schritte:

- **`/interrogate` (gegnerisches Review)**: Der Agent formuliert die Änderungsabsicht zunächst mit `/in-your-own-words` neu und kopiert dann Branch-Diffs sowie uncommittete Änderungen in separate Worktrees. Review-Agenten müssen echte Tests oder Reproduktionsskripte ausführen, um nachzuweisen, dass ein Defekt das beabsichtigte Verhalten bricht. Stil-Kleinigkeiten und unbewiesene Vermutungen werden verworfen.
- **`/blast-radius` (Auswirkungsanalyse)**: Diese Prüfung spürt Brüche auf, die `grep` nicht findet, etwa internes Abhängigkeitsverhalten unter gepinnten Versionen, Timing von Async-Microtasks und Component-Unmounts, Datenbankfelder, JSON-Wire-Formate oder sprachübergreifende Lese- und Schreibzugriffe. Sie benennt den einen kritischen Fakt, der die Änderung sicher hält, und führt ein Skript gegen echten Code aus, um ihn zu beweisen.

```text
/interrogate Prüfe die Änderungen am Zahlungs-Callback auf dem aktuellen Branch gegen main und behalte nur Defekte, die durch einen echten Befehl reproduziert wurden. Führe anschließend /blast-radius aus, um zu verifizieren, ob Serialisierungsformate und asynchrone Retries nachgelagerte Abgleichs-Jobs beeinflussen.
```

**Was Sie als Nächstes sehen**:

1. **Nur reproduzierte Nachweise behalten**: `/interrogate` führt jeden Reproduktionsbefehl erneut aus, behält nur reproduzierbare Befunde, die gegen die Absicht verstoßen, fasst Befunde mit derselben Grundursache zusammen und berichtet, wie viele Vermutungen verworfen wurden. Bricht nichts, meldet er keine verifizierten Befunde und lässt den Code unangetastet.
2. **Verbale Zusicherungen durch Live-Checks ersetzen**: `/blast-radius` gibt an, wie weit der kritische Sicherheitsfakt bewiesen wurde (von der bloßen Behauptung oder Dateizeile bis zum laufenden Skript oder der Reproduktion in der Live-App), trennt bestätigte Risiken von freigegebenen Prüfungen und hängt das günstigste Regressionsskript vor dem Merge an. Bei umfangreichen Änderungen führt es `/arena` über mehrere Modelle hinweg aus.

## Szenario 4: Störende Kommentare entfernen und TypeScript-Typen schärfen

KI-generierter Code hinterlässt oft Prozesskommentare, auskommentierten Totcode oder Direktiven wie `eslint-disable` und `@ts-ignore`, die echte Fehler verbergen. Wenn Sie `/no-comments` ausführen, durchsucht der Subagent `comment-sicko` die geänderten Dateien oder den Diff gegen `main` und lässt nur fünf Kommentarkategorien zu: Lizenz-Header, über `/why` oder den umgebenden Kontext bestätigte Eigenheiten externer Abhängigkeiten, `// prettier-ignore` oder reine Formatierungsdirektiven, öffentliche API-Dokukommentare sowie Links auf Issues oder RFCs. Alles andere löscht er und markiert schlechten Workaround-Code als `MUST KILL`.

Der leitende Agent prüft den Bericht und blockiert Änderungen außerhalb des Scopes. Ist ein strukturelles Refactoring nötig, ruft er zuerst `/architect` auf und behebt die Grundursache. Stößt er auf einen „Nicht entfernen“-Einschränkungskommentar, schlägt er vor, die Regel zuerst in Typen, Tests oder der CI abzubilden, und entfernt den Kommentar erst, nachdem Sie bestätigt haben, dass der Code gelandet ist.

Kombinieren Sie dies bei `.ts`- und `.tsx`-Dateien mit `/typescript-best-practices`, um Fehler bereits zur Kompilierzeit abzufangen:

- **Discriminated Unions**: Unterscheiden Sie Zustände über ein `kind`-Tag und fügen Sie `const _exhaustive: never = x;` im `default`-Zweig des `switch` hinzu, damit fehlende Fälle beim Kompilieren fehlschlagen.
- **Grenzvalidierung am Einstiegspunkt**: Behandeln Sie externe Eingaben als `unknown` und parsen Sie sie am Einstiegspunkt mit einer Schema-Bibliothek (etwa `z.infer`) in Domänen- oder Branded-Typen, sodass `any`, `Record<string, unknown>` und `as`-Casts aus inneren Modulen fernbleiben.
- **Gültige Strukturen und echte Tests**: Verwenden Sie `[T, ...T[]]` für nicht-leere Arrays, bevorzugen Sie Objektparameter außerhalb heißer Pfade und ersetzen Sie umfangreiches Mocking sowie `console.log` durch echte Tests und strukturierte Logs. Alle 16 TypeScript-Regeln finden Sie in [Spezialisierte Referenz und Glossar](../reference/04-specialized-reference-and-glossary.md).

```text
/no-comments Prüfe die neu hinzugefügten Kommentare und Lint-Unterdrückungen auf diesem Branch. Auditiere nach der Bereinigung die Typdefinitionen in src/billing/ mit /typescript-best-practices, um any und unnötige as-Casts zu entfernen.
```

**Was Sie als Nächstes sehen**:

1. **Rauschen beseitigen, bevor Grundursachen behoben werden**: `comment-sicko` löscht nur Störkommentare und markiert `MUST KILL`-Workarounds, ohne Geschäftslogik zu verändern. Der leitende Agent prüft den Bericht, wendet minimale Korrekturen an der Grundursache an und fasst gelöschte Zeilen, wiederhergestellte Einträge sowie noch zu kodierende Einschränkungen zusammen.
2. **Strengere Typen ohne Verhaltensdrift**: Einstiegspunkte parsen externe Eingaben sauber, irreführende Type-Guards verschwinden, und echte Tests bestätigen unverändertes Verhalten.

## Häufige Fallstricke und Steuerungsphrasen

| Was Sie beobachten | Was es tatsächlich bedeutet | Antworten Sie damit |
| --- | --- | --- |
| `/interrogate` meldet Benennungskritik und hypothetische Risiken | Das Review ist in Meinungen abgedriftet, ohne Befehle auszuführen | `Halte dich an die interrogate-Regeln und verwirf jeden Punkt ohne echten Befehl und fehlschlagende Ausgabe.` |
| `/blast-radius` listet nur Aufrufer und verbale Zusicherungen auf | Es hat nur grep ausgeführt und den verborgenen Sicherheitsfakt nie getestet | `Benenne den einen Sicherheitsfakt, auf dem diese Änderung beruht, und führe dann ein Skript gegen echten Code aus, um ihn zu beweisen.` |
| `/no-comments` entfernt einen Kommentar und fügt eine zusätzliche `if`-Nullprüfung hinzu | Ein lokaler Patch hat die mit `MUST KILL` markierte Grundursache kaschiert | `Füge keine defensiven Nullprüfungen oder Workarounds hinzu. Behebe oder refaktoriere die von comment-sicko markierte Grundursache.` |

## Nächste Schritte

- Eingehende PRs reviewen, Leistungsbehauptungen prüfen und auf Review-Threads antworten: [PRs von Teammitgliedern reviewen und menschliche Review-Threads bearbeiten](./10-review-others-prs-and-threads.md)
- Nach der Selbstprüfung einen PR eröffnen, Checks begleiten und sicher mergen: [PRs ausliefern, CI begleiten und sicher mergen](./11-pr-shipping-and-babysit.md)
- Alle 16 TypeScript-Regeln vollständig nachschlagen: [Spezialisierte Referenz und Glossar](../reference/04-specialized-reference-and-glossary.md)
