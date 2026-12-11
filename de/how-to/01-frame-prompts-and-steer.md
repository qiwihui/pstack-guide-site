---
title: "/poteto-mode starten, Prompts schärfen und im laufenden Betrieb steuern"
lang: "de"
version: "pstack v0.15.51"
part: "Teil I · Einstieg & Grundprinzipien"
chapter: "03"
canonical_html: "https://pstack.qiwihui.com/de/how-to/01-frame-prompts-and-steer.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/01-frame-prompts-and-steer.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# `/poteto-mode` starten, Prompts schärfen und im laufenden Betrieb steuern

Beim Prompten einer KI treten vor allem zwei Fehler auf: zu vage zu bleiben oder jeden Einzelschritt kleinteilig vorzuschreiben. Wer nur „optimiere das“ sagt, zwingt den Agenten zum Raten bei den Akzeptanzkriterien; wer hingegen Schritte und Skill-Reihenfolge hart vorgibt, umgeht die eingebauten Playbook-Gates. Diese Anleitung zeigt, wann du `/poteto-mode` einschaltest, wie du `/poteto-help` befragst, ohne Ausführungs-Tokens zu verbrauchen, wie du Prompts vor dem Programmieren schärfst und wie du mit einem einzigen Satz gegensteuerst.

## `/poteto-mode` starten, Aufgaben wechseln und triviale Änderungen auslassen

Du kannst `/poteto-mode` auf zwei Arten aktivieren:

- **Auslöser für einen Zug (Enter drücken)**: Wähle `/poteto-mode` und drücke `Enter`. Die Regeln greifen nur für diesen einen Durchgang und verblassen mit wachsendem Chatverlauf, was sich für kleine, abgeschlossene Aufgaben eignet.
- **Custom Mode (`Option+Enter` oder `Alt+Enter` drücken)**: Markiere `/poteto-mode` im Skills-Menü und drücke `Option+Enter` unter macOS oder `Alt+Enter` unter Windows (oder klicke auf „Use as Mode“). Der Modus bleibt bis zum Beenden in jedem Zug aktiv (unterstützt im Cursor-Agents-Fenster und in der CLI; füge in Clients wie Antigravity `/poteto-mode` einfach beim Start jeder neuen Aufgabe hinzu).

**`/poteto-mode` bei kleinen, offensichtlichen Änderungen weglassen**: Das Korrigieren eines Tippfehlers, das Anpassen einer Textzeile oder eine eindeutige lokale Kleinigkeit gehören in einen regulären Chat. `/poteto-mode` startet Subagenten und durchläuft Verifikations-Gates; hebe ihn daher für Aufgaben auf, die Gründlichkeit erfordern (siehe [Kostengrenzen, Upgrades und Troubleshooting-FAQ](14-cost-boundaries-and-troubleshooting.md)).

Wenn du innerhalb derselben Konversation zu einem unabhängigen Thema wechselst, beginne mit `new task`:

```text
/poteto-mode new task. Finde heraus, warum Benutzereinstellungen nach dem Logout im lokalen Cache verbleiben. Führe ausschließlich eine lesende Untersuchung durch und ändere keinen Code.
```

**Was als Nächstes passiert**: `new task` verwirft die vorherige Checkliste und ordnet ein frisches Playbook für rein lesende Untersuchungen zu. Solange das Thema gleich bleibt, halten kurze Folgeanweisungen wie `continue` oder `work until done` die aktive Checkliste am Laufen.

## Zuerst `/poteto-help` fragen, ohne Ausführungs-Tokens zu verbrauchen

Wenn du unsicher bist, welcher Skill, welches Playbook oder welche Setup-Option zu einer Aufgabe passt, frage `/poteto-help`, statt auf Verdacht `/poteto-mode` zu starten. `/poteto-help` bleibt rein lesend: Es bearbeitet keinen Code, startet keinen Ausführungsdurchlauf und verbraucht keine Subagenten-Tokens. Es wählt den passenden Skill aus und gibt dir einen fertigen Prompt zum Kopieren und Absenden.

```text
/poteto-help Ich muss unserem Payment-Webhook-Endpunkt eine Prüfung auf nebenläufige Deduplizierung hinzufügen und weiß nicht, mit welchem Skill oder Playbook ich starten soll. Empfiehl mir einen Ansatz und gib mir einen Prompt zum Kopieren.
```

**Was als Nächstes passiert**: Der Agent erklärt lediglich, was du wählen und wie du fragen solltest, ohne mit der Umsetzung zu beginnen. Falls `/setup-pstack` oder ein Projekt-Verifikations-Skill fehlt und relevant ist, weist er ebenfalls darauf hin und liefert dann genau einen kopierbaren Prompt für `/poteto-mode`.

## Ziel und Akzeptanzkriterien nennen, statt Skills aufzuzählen

Klare Sätze darüber, was gelöst werden muss und wie es zu verifizieren ist, schlagen eine lange Spezifikation. Nimm bis zu fünf Elemente auf:

1. **Ziel**: Was aktuell fehlerhaft ist oder welche Fähigkeit hinzugefügt werden soll.
2. **Akzeptanzkriterien**: Eine eindeutige Bestanden/Nicht-bestanden-Prüfung („mach es besser“ oder „lass es zwei Stunden laufen“ zählt nicht).
3. **Verifikationsnachweise**: Unveränderte Befehlsausgaben, eine Bildschirmaufnahme von UI-Schritten, gespeicherte Datenbankzeilen oder Vorher-Nachher-Messwerte.
4. **Bekannte Hinweise**: Beobachtete Symptome, Reproduktionsschritte, Log-Ausschnitte oder Ticket-IDs, um blindes Suchen abzukürzen.
5. **Echte Rahmenbedingungen**: Vorgaben wie „zuerst reproduzieren“, „nur lesend, keinen Code bearbeiten“, „keine Änderung am externen Verhalten“ oder „vor Änderungen bestätigen“.

```text
/poteto-mode Der Job zum Schließen abgelaufener Bestellungen verschickt bei paralleler Auslösung doppelte Benachrichtigungen; Job 3042 in der Testumgebung hat dieses Problem reproduziert. Reproduziere es zuerst lokal, finde die Grundursache und behebe es, ohne auf Verdacht einen Lock einzubauen. Akzeptanzkriterium: Bei 20 gleichzeitigen Auslösungen wird nur genau eine Benachrichtigung versendet. Füge die Ausgabe des Lasttest-Skripts vor und nach dem Fix ein.
```

Lass zwei Dinge weg: **Schreibe nicht vor, wie gearbeitet werden soll, und zähle keine Skills in fester Reihenfolge auf** (Playbooks legen die Abfolge der Gates bereits fest, und manuelle Reihenfolgen überspringen oft Prüfungen; nenne einen Skill nur, um eine Standardstufe gezielt zu überschreiben), und **halte deine Vermutung zur Ursache zurück**, bis der Agent das Problem neu formuliert hat, damit er seine Suche nicht auf deine Annahme verengt.

## Vier Wege, deinen Prompt vor der Code-Bearbeitung zu schärfen

Wenn eine Anforderung noch roh oder der Kontext unklar ist, nutze diese vier rein lesenden Skills, um das Problem vor dem Programmieren einzugrenzen. Keiner davon verändert Dateien; wähle je nachdem, wo du feststeckst:

| Wo du stehst | Verwende | Was du bekommst |
| --- | --- | --- |
| Die Eingabe ist unübersichtlich (ein langes Ticket, ein Chat-Verlauf) und du befürchtest Missverständnisse | `/in-your-own-words` | Eine Neuformulierung von Ziel und Grenzen, die du korrigieren kannst |
| Du weißt, was gebaut werden soll, vermutest aber, dass die Anfrage noch zu oberflächlich ist | `/sharpen` | Worauf ein Senior-Ingenieur zusätzlich achten würde, plus einen überarbeiteten Prompt |
| Du kannst das Symptom beschreiben, kennst aber den Fachbegriff nicht und weißt nicht, wonach du suchen sollst | `/reframe` | Fachbegriffe, Lösungsansätze aus Nachbardisziplinen und deine Beschreibung mit diesen Begriffen neu formuliert |
| Du verstehst den Code nicht, den du gleich ändern musst | `/teach` | Wie der aktuelle Code läuft und warum er so entworfen wurde |

Du kannst sie kombinieren: Bei unübersichtlichem Input zuerst neu formulieren lassen, mit `/reframe` arbeiten, falls dir der Name für das Problem fehlt, und dann mit `/sharpen` vertiefen, bevor du das Ergebnis an `/poteto-mode` schickst. Überspringe das Verfeinern, wenn die Anforderung bereits klar ist.

### 1. Verständnis prüfen mit `/in-your-own-words`

Bei einem unruhigen Fehlerbericht oder einem langen Diskussionsverlauf lässt du den Agenten Ziel und Grenzen zunächst in einfacher Sprache wiedergeben:

```text
/in-your-own-words Lies den Ticket-Verlauf oben und formuliere in klaren Worten das eigentliche Ziel sowie das zu lösende Problem. Bearbeite noch keinen Code.
```

**Was als Nächstes passiert**: Der Agent erstellt keine Dateien und ändert keinen Code, sondern liefert nur eine verständliche Neuformulierung. Ein Missverständnis mit einem Satz zu korrigieren kostet weit weniger, als falschen Code zu verwerfen.

### 2. Deinen Prompt vertiefen mit `/sharpen`

Wenn sich deine Anfrage noch zu oberflächlich anfühlt, vertiefe sie mit `/sharpen`, ohne den Umfang auszuweiten:

```text
/sharpen Füge unserem Modul zum Laden der Konfiguration einen lokalen Cache-Fallback-Mechanismus hinzu.
```

**Was als Nächstes passiert**: Ohne etwas umzusetzen, liefert der Agent vier Einschätzungen (auf welche zusätzlichen Details ein Top-Ingenieur achtet, welche Primärquellen zuerst gelesen werden sollten, welche Methoden und Werkzeuge passen und welcher externe Nachweis das Ergebnis belegt) und gibt anschließend einen überarbeiteten Prompt aus, der experimentell prüfbare Fragen an Prototypen und Produktentscheidungen an dich delegiert.

Ungefähr so verändert sich der Prompt (illustrative Darstellung; die echte Ausgabe hängt von deinem Code ab):

```text
Vorher: Füge unserem Modul zum Laden der Konfiguration einen lokalen Cache-Fallback-Mechanismus hinzu.

Nachher: Wenn der Konfigurationsdienst nicht erreichbar ist, muss der Config-Loader auf einen lokalen Cache zurückfallen, damit die Anwendung weiter starten kann.
Lies zuerst den aktuellen Code zum Laden der Konfiguration sowie jüngste Störungsberichte des Konfigurationsdienstes, um die Ausfallarten zu bestätigen (Timeout, leere Antwort, veraltete Version).
Erstelle für Speicherort des Caches, Ablaufzeit und Umgang mit beschädigten Daten für jede experimentell entscheidbare Variante einen minimalen Prototyp und gib eine Empfehlung ab.
Akzeptanz: Bei getrenntem Konfigurationsdienst startet die Anwendung aus dem Cache; nach dessen Wiederherstellung übernimmt sie die neue Konfiguration. Füge echte Laufzeit-Logs für beide Schritte ein.
Ob bei Fallback alarmiert wird und wie veraltet eine Konfiguration sein darf, sind Produktentscheidungen. Liste sie mir zur Auswahl auf.
```

**Nachdem du die Überarbeitung erhalten hast**: Streiche Punkte, die du nicht brauchst, beantworte die aufgelisteten Produktfragen und füge den angepassten Prompt in `/poteto-mode` ein. Leitest du ihn unverändert weiter, bleiben diese Produktentscheidungen offen und der Agent pausiert dennoch zur Rückfrage.

### 3. Fachbegriffe ergänzen mit `/reframe`

Wenn du ein Symptom beschreiben kannst, aber den passenden Fachbegriff nicht kennst, gib die Beschreibung samt zugehörigen Dateien an `/reframe`:

```text
/reframe Auf unserer Datensynchronisations-Seite überschreiben sich bei schwachem Netz ungespeicherte lokale Formulareingaben und Server-Pushes gegenseitig.
```

**Was als Nächstes passiert**: Ist das Symptom mehrdeutig, listet der Agent zunächst mögliche Problemkategorien und Unterscheidungsmerkmale auf. Danach nennt er 8 bis 12 gewichtete Fachbegriffe (mit Definitionen, verifizierten Open-Source- oder Paper-Links und Hinweisen zur Verwendung im Prompt), überträgt Lösungen aus 2 bis 3 angrenzenden Gebieten samt Grenzen der Analogie, weist auf fehlende Aspekte hin und formuliert deine Beschreibung mit den neuen Begriffen neu.

Die Beschreibung verändert sich ungefähr so (illustrativ):

```text
Vorher: Auf unserer Datensynchronisations-Seite überschreiben sich bei schwachem Netz ungespeicherte lokale Formulareingaben und Server-Pushes gegenseitig.

Nachher: Die Sync-Seite hat einen nebenläufigen Schreibkonflikt: Der lokale Entwurf des Nutzers (optimistic update) und die vom Server gepushte Version besitzen keine Konflikterkennung, sodass die zuletzt eintreffende Änderung die andere überschreibt (last-write-wins).
Füge jedem Datensatz eine Versionsnummer hinzu und vergleiche sie beim Eintreffen eines Pushs mit dem lokalen Entwurf. Führe nicht kollidierende Felder automatisch zusammen; bei Konflikten auf demselben Feld behalte beide Werte und lass den Nutzer wählen.
Nicht erwähnt, aber klärungsbedürftig: ob mehrere im Offline-Zustand getätigte Änderungen in fester Reihenfolge nachgespielt werden müssen.
```

**Nachdem du die Begriffe erhalten hast**: Schicke den überarbeiteten Prompt direkt an `/poteto-mode` oder lasse noch einmal `/sharpen` darüberlaufen. Begriffe wie „nebenläufiger Schreibkonflikt“ und „Versionsprüfung“ lenken den Agenten zu bewährten Mustern statt zu einem Ad-hoc-Patch.

### 4. Code und Abwägungen verstehen mit `/teach`

Bevor du ein unbekanntes Modul bearbeitest oder wenn du einen Beleg willst, dass ein vorgeschlagener Fix tatsächlich die Grundursache trifft, führe `/teach` aus. Es startet `/how` (Funktionsweise) und `/why` (Historie) parallel und erklärt beides mit schrittweisen Visualisierungen:

```text
/teach Erkläre, wie die Auth-Middleware heute Sessions validiert und warum die Berechtigungsliste nicht direkt im Token abgelegt wurde.
```

**Was als Nächstes passiert**: Der Agent bleibt rein lesend und erklärt Laufzeitfluss sowie frühere Design-Abwägungen verständlich, sodass du neue Logik in der richtigen Schicht platzierst.

## Mit einem Satz gegensteuern, wenn die Ausführung abdriftet

`/poteto-mode` lädt zu Beginn des Chats den Index der Prinzipien. Wenn die Ausführung unterwegs Abkürzungen nimmt oder abdriftet, sende eine kurze Zeile, die dein Ziel wiederholt oder das Prinzip benennt; der Agent legt daraufhin offen, welche Entscheidung sich geändert hat:

| Beobachtete Abweichung | Antworte mit dieser Nachricht |
| --- | --- |
| Der Agent beginnt Dateien zu bearbeiten, bevor du Code-Änderungen angefordert hast | `Mein Ziel ist im Moment nur, das Problem zu reproduzieren, nicht Code zu ändern. Mach deine Änderungen rückgängig und geh zurück zur Reproduktion.` |
| Der Agent meldet nur, dass der Build bestanden hat, ohne echte Laufzeitausgabe | `Wende das Prinzip prove-it-works an. Füge die echte Befehls- oder Endpunktausgabe ein, nicht nur Build-Logs.` |
| Der Agent ergänzt Null-Prüfungen an Aufrufstellen, ohne die Grundursache zu suchen | `Wende das Prinzip fix-root-causes an. Nutze Laufzeitnachweise, um zu lokalisieren, wo der Fehler zuerst auftritt, und behebe ihn an der Quelle.` |
| Der Agent stoppt bei einer kleinen, umkehrbaren Änderung für eine Rückfrage | `Wende das Prinzip never-block-on-the-human an. Wähle bei umkehrbaren Änderungen eine sinnvolle Option, fahre fort und berichte das Ergebnis.` |
| Der Agent schichtet neuen Code auf toten Code oder spekulative Guards | `Wende das Prinzip subtract-before-you-add an. Lösche zuerst toten Code und redundante Validatoren und baue dann auf der einfacheren Basis auf.` |
| Der Agent ergänzt Wrapper mit nur einem Aufrufer oder schwer verfolgbaren veränderlichen Zustand | `Wende das Prinzip minimize-reader-load an. Löse Durchreich-Wrapper per Inlining auf und verkleinere den Gültigkeitsbereich veränderlicher Zustände.` |
| Der Agent behält einen alten internen API-Shim bei, statt Aufrufer zu migrieren | `Wende das Prinzip migrate-callers-then-delete-legacy-apis an. Migriere alle Aufrufer und lösche die alte API im selben Schritt.` |

## Wie es weitergeht

- Verfolge unbekannte Code-Pfade und prüfe den Auswirkungsbereich vor dem Editieren in [Unbekannte Codebasis, Ownership und Design-Historie verstehen](02-understand-unfamiliar-code.md).
- Lege Schnittstellen und konkurrierende Varianten vor dem Programmieren fest in [Verträge, Architektur und Prototypen vor dem Programmieren festlegen](03-design-contracts-and-prototypes.md).
- Optimiere Modellbudgets, steuere Token-Ausgaben und löse häufige Setup-Probleme in [Kostengrenzen, Upgrades und Troubleshooting-FAQ](14-cost-boundaries-and-troubleshooting.md).
- Stöbere in allen 24 Engineering-Prinzipien und wann welches greift in [Referenz der 24 Engineering-Prinzipien](../reference/03-principles-reference.md).
