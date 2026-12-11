---
title: "Wiederholbare Laufzeit-Verifikations-Skills für Ihr Projekt erstellen"
lang: "de"
version: "pstack v0.15.51"
part: "Teil II · Entwicklungsalltag & Verifikation"
chapter: "10"
canonical_html: "https://pstack.qiwihui.com/de/how-to/07-build-runtime-verification.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/07-build-runtime-verification.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Wiederholbare Laufzeit-Verifikations-Skills für Ihr Projekt erstellen

Bei jeder neuen KI-Konversation verhält sich der Agent so, als sähe er Ihr Repository zum ersten Mal. Er weiß nicht, wie lokale Dienste gestartet werden, woher Testkonten stammen oder wie sich echte Benutzerklicks und Befehle simulieren lassen. Häufig bricht er deshalb nach den Unit-Tests ab oder hinterlässt verwaiste Prozesse, die lokale Ports blockieren.

`pstack` stellt dafür zwei aufeinander abgestimmte Skills bereit. `/create-verification-skill` erstellt direkt in Ihrem Repository ein projektspezifisches Handbuch für Steuerung und Nachweisführung als lokalen Skill namens `/verify-*`. `/maintain-verification-skill` prüft Ihren Quellcode und führt Checks auf einer laufenden Instanz nach Änderungen an der Geschäftslogik erneut aus, sodass Ihre Verifikationsdokumentation zum tatsächlichen Verhalten synchron bleibt.

## Projekt-Verifikationshandbuch mit `/create-verification-skill` generieren

Führen Sie `/create-verification-skill` in jedem Repository aus, in dem Agenten wiederholt Webseiten, HTTP-APIs oder CLI-Tools verifizieren. Ein „Harness“ bezeichnet hier ein skriptfähiges Werkzeug wie Playwright, `curl` oder ein Pseudo-Terminal (PTY), das Ihre Anwendung stellvertretend für einen Benutzer steuert.

```text
/create-verification-skill Erstelle einen lokalen Verifikations-Skill für das Ticket-Verwaltungsportal in diesem Repository. Die Hauptschnittstelle ist das Web-Admin-Portal (plus eine Reihe von CLI-Importbefehlen). Der Skill muss lokale Dienste aus einem leeren Datenverzeichnis starten, die Ticketerstellung und Statusübergänge verifizieren sowie Screenshots und Terminal-Logs als Nachweis speichern.
```

**Was Sie als Nächstes sehen**:

1. **Repository lesen, bevor Fragen gestellt werden.** Der Agent prüft Startskripte, Testkonfigurationen und Dokumentation, um fünf Fragen zu beantworten: Welche Oberfläche berühren Benutzer tatsächlich (`Surface`), wie startet man lokal (`Run`), welches Tool steuert die App (`Drive`), welche Nachweise sind zu erfassen (`Observe`) und ob mehrere Instanzen parallel laufen können (`Isolate`). Er fragt Sie nur nach Informationen, die der Code nicht hergibt, etwa fehlende lokale Zugangsdaten oder externe Schlüssel. Schlägt der Start des aktuellen Codes fehl, behebt er das Startproblem oder meldet den Blocker, statt Schritte für defekten Code zu dokumentieren.
2. **Einen Skill für den nächsten uneingeweihten Agenten erzeugen.** Die erzeugte Datei liegt unter `.cursor/skills/verify-<app>/SKILL.md` (oder `.agents/skills/verify-<app>/SKILL.md` in Antigravity) und enthält sechs feste Abschnitte:
   - **Launch**: Startbefehle von einem leeren Datenverzeichnis bis zum vollständig bereiten Zustand, einschließlich Migrationen, Seed-Daten und echter Bereitschaftssignale; kurzlebige CLIs bauen einmalig und öffnen pro Durchlauf eine frische Terminal-Sitzung.
   - **Doctor**: Ein einzelner schreibgeschützter Health-Check-Befehl zur Prüfung der laufenden Instanz, Build-Version, Port-Zugehörigkeit und des Anmeldestatus.
   - **Drive**: Aktionsschritte auf Basis echter Schaltflächenbeschriftungen, ARIA-Rollen, Routenpfade oder Eingabeaufforderungen statt fragiler Bildschirmkoordinaten.
   - **Evidence**: Regeln, die echte Benutzerpfade vorschreiben, sowohl Aktionen als auch den resultierenden Zustand (einschließlich geschriebener Dateien oder Datenbankzeilen) erfassen und den Speicherort der Nachweise festlegen.
   - **Cleanup**: Beendet ausschließlich vom jeweiligen Lauf gestartete Prozesse und bereinigt temporäre Daten, beendet niemals Prozesse pauschal nach Namen und belässt Nachweisdateien nach dem Aufräumen stets intakt.
   - **Helpers**: Ausführungsrechte auf Hilfsskripten sowie Nutzungshinweise im Hauptdokument.
3. **Feature-Map initialisieren.** Der Agent erstellt `features/README.md` als Index zusammen mit 3 bis 5 zentralen Feature-Dateien, jeweils mit vier festen Abschnitten: `Sub-features`, `How to get to it (user POV)`, `Driving it with <harness>` und `Gotchas`. Blockieren fehlende Seed-Daten einen Ablauf, markiert der Agent ihn als fehlgeschlagen und dokumentiert die Ursache unter `Gotchas`, statt Prüfungen abzuschwächen.
4. **Einen vollständigen End-to-End-Lauf vor der Übergabe ausführen.** Der Agent führt `Launch`, `Doctor`, mindestens einen Feature-Durchlauf, die Nachweiserfassung und `Cleanup` aus und prüft anschließend, ob die Nachweise das Aufräumen überstanden haben. Scheitert dieser Nachweis, verwenden Sie das erzeugte Ergebnis nicht.

## `/verify-*` im Entwicklungsalltag aufrufen

Sobald Ihr Verifikationshandbuch generiert ist und seinen Probelauf bestanden hat, referenzieren Sie es in `/poteto-mode`-Aufgaben beim Entwickeln von Features oder Beheben von Fehlern, oder rufen Sie den generierten Befehl direkt auf (zum Beispiel `/verify-order-portal` für ein Projekt namens `order-portal`):

```text
/verify-order-portal Verifiziere "Ticket-Zuweisung" und "Statusübergänge" anhand der Feature-Map und speichere Vorher-Nachher-Screenshots sowie Datenbank-Änderungsprotokolle.
```

**Was Sie als Nächstes sehen**:

1. Der Agent führt den `Doctor`-Check aus dem Handbuch aus und folgt dann den Benutzereinstiegspunkten und Steuerbefehlen in `features/` für die angeforderten Abläufe.
2. Weicht eine Schaltfläche, ein API-Feld oder ein CLI-Flag von der Feature-Map ab, stoppt er und meldet die genaue Abweichung oder den Fehlernachweis, statt einen Workaround-Pfad zu erraten.

## Interne CLIs und Ops-Skripte für Menschen und Agenten gestalten (`build-the-lever`)

Das Einchecken des Verifikations-Skills ist der erste Schritt; wenden Sie als Nächstes das Prinzip `build-the-lever` an. Immer wenn Agenten sitzungsübergreifend wiederholt Wegwerfskripte schreiben, um sich durch die Oberfläche zu klicken, Testdaten anzulegen oder den Datenbankzustand zu prüfen, beenden Sie diese Token-Verschwendung und checken Sie stattdessen ein kompaktes Steuer-CLI ein, das `/verify-*` aufruft.

Ein internes Steuer-CLI, das sowohl Menschen als auch Agenten zuverlässig nutzen, hat sechs Eigenschaften:

- **Wenige kombinierbare Unterbefehle**: Jeder Befehl erledigt echte Arbeit, statt Dutzende dünner Wrapper anzubieten.
- **`--dry-run` bei destruktiven Aktionen**: Auswirkungen vorab prüfen, bevor Zustände gelöscht, Batches zurückgerollt oder Benachrichtigungen versendet werden.
- **Schrittweise Feature-Erkennung**: Unterbefehle legen spezialisierte Optionen schrittweise offen, statt alle Flags auf einmal auszugeben.
- **Handlungsleitende Fehlermeldungen**: Fehler nennen dem Aufrufer genau, welches Flag korrigiert oder welcher vorausgesetzte Befehl als Nächstes ausgeführt werden muss.
- **Aussagekräftiger `--help`-Text**: Klare Flags, Vorbedingungen und minimale ausführbare Beispiele.
- **Maschinenlesbare JSON-Ausgabe**: Ein `--json`-Flag, damit Agenten strukturierte Felder sauber parsen können, statt auf fragile reguläre Ausdrücke zurückzugreifen.

Machen Sie beim Bau dieses Hebels auch die lokale Entwicklungsumgebung reproduzierbar: mit Seed-Daten, festen Testbenutzern und einem einzelnen Befehl, der die Umgebung jedes Mal identisch hochfährt. Beauftragen Sie den Agenten direkt damit:

```text
/poteto-mode Agenten schreiben ständig Wegwerfskripte, um Ticket-Fixtures anzulegen und Übergangszustände zu prüfen. Wende build-the-lever an, ergänze ein kompaktes Steuer-CLI (mit den Unterbefehlen seed, reset und inspect) inklusive --help, --json und --dry-run bei reset, binde es in /verify-order-portal ein und weise die Funktion live nach.
```

## Feature-Map mit `/maintain-verification-skill` synchron halten

Während sich der Anwendungscode weiterentwickelt, veralten Feature-Maps und Steuerskripte (bekannt als Doku-Drift). Führen Sie `/maintain-verification-skill` mindestens einmal täglich (idealerweise per zeitgesteuerter Automatisierung) oder nach größeren Updates aus, damit der Agent die Dokumentation mit dem Quellcode abgleicht und die vollständige Live-Verifikation erneut ausführt.

```text
/maintain-verification-skill Prüfe den Verifikations-Skill in diesem Repository, kontrolliere den neuen Batch-Export-Endpunkt und die Berechtigungs-Fehlermeldungen, aktualisiere veraltete Einträge in der Feature-Map und führe einen vollständigen Live-Durchlauf aus.
```

**Was Sie als Nächstes sehen**:

1. **Strikte Bearbeitungsgrenze: niemals Anwendungscode anfassen.** Änderungen bleiben streng innerhalb des Verifikations-Skill-Verzeichnisses (`SKILL.md`, `features/` und Hilfsskripte). Falsche Dokumentation oder veraltete Skripte werden korrigiert; echte App-Regressionen werden als Produktfehler protokolliert, ohne App-Code zu ändern oder die Doku zum Verdecken abzuschwächen.
2. **Zuerst Quellcode parallel prüfen, dann jedes Feature live durchlaufen.** Nach der Prüfung von `features/README.md` auditieren schreibgeschützte Subagenten jede Feature-Datei parallel gegen den Quellcode; anschließend steuert der Hauptagent **jedes Feature** live durch und hinterlässt intakte Nachweise sowie null verwaiste Prozesse.
3. **Nur drei klare Ergebnisse:** `clean` (vollständige Abdeckung ohne Änderungen und ohne PR), `changed` (ein einzelner PR, der nur live verifizierte Doku- oder Skriptkorrekturen enthält) oder `blocked` (nennt die fehlende Berechtigung, Umgebungsvariable oder externe Abhängigkeit ohne PR).

## Häufige Fehler und wie Sie sie korrigieren

| Was Sie beobachten | Was schiefgelaufen ist | Antworten Sie mit dieser Nachricht |
| --- | --- | --- |
| Der Agent stoppt nach dem Schreiben der Doku ohne Live-Nachweis | Er hat einen ungetesteten Entwurf geliefert | `Befolge Schritt 4 von create-verification-skill: Führe einen vollständigen Durchlauf aus Launch, Doctor, Drive, Nachweiserfassung und Cleanup aus und bestätige, dass Nachweisdateien nach dem Cleanup erhalten bleiben.` |
| Während der Wartung ändert er Anwendungscode oder entfernt fehlschlagende Schritte | Er hat die Bearbeitungsgrenze des Verifikationsverzeichnisses überschritten | `Die Wartung darf weder Anwendungscode ändern noch Akzeptanzpfade abschwächen. Protokolliere jede Produktregression separat als Produktlücke und korrigiere nur Doku oder Skripte im Verifikationsverzeichnis.` |
| Zwei Instanzen kollidieren und verfälschen den lokalen Zustand | Isolationsprüfungen haben das Ansteuern einer gemeinsam genutzten Instanz nicht blockiert | `Diese App unterstützt keine parallelen Instanzen. Aktualisiere Doctor und die Isolationsregeln in SKILL.md so, dass die Wiederverwendung einer laufenden gemeinsamen Instanz ausdrücklich verweigert wird.` |

## Nächste Schritte

- Binden Sie Ihren neuen `/verify-*`-Befehl direkt in die tägliche Fehleranalyse ein unter [Bugs mit `/poteto-mode` untersuchen und beheben](04-investigate-and-fix-bugs.md).
- Für Nebenläufigkeitsfehler und Zustandsautomaten-Grenzfälle, die Live-Läufe selten treffen, lesen Sie weiter in [Nebenläufigkeits- und Zustandsautomaten-Bugs mit formaler Verifikation und Statecharts abfangen](08-formal-verification-and-statecharts.md).
- Um Teamregeln zu standardisieren und weitere Repository-Skills zu paketieren, lesen Sie [Teamstandards, TypeScript-Regeln und benutzerdefinierte Skills kodifizieren](13-team-standards-and-custom-skills.md).
- Warum zuverlässige Verifikation vor der Skalierung paralleler Agenten stehen muss, erfahren Sie in [Warum Verifikation vor Skalierung kommen muss](../explanation/01-why-verification-precedes-scale.md).
