---
title: "Unbekannte Codebasis, Zuständigkeiten und Designhistorie verstehen"
lang: "de"
version: "pstack v0.15.51"
part: "Teil II · Entwicklungsalltag & Verifikation"
chapter: "05"
canonical_html: "https://pstack.qiwihui.com/de/how-to/02-understand-unfamiliar-code.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/02-understand-unfamiliar-code.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Unbekannte Codebasis, Zuständigkeiten und Designhistorie verstehen

Code zu bearbeiten, den man nicht versteht, ist der schnellste Weg, subtile Regressionen auszuliefern. Das gilt für Menschen wie für Agenten. KI-Änderungen scheitern meistens aus einem von zwei Gründen: Der Agent hat dein Ziel falsch verstanden, oder er hat ohne ausreichenden Kontext gehandelt. [Prompts formulieren und Arbeit steuern](01-frame-prompts-and-steer.md) löst das erste Problem. Dieser Leitfaden löst das zweite mit fünf schreibgeschützten Verständnis-Skills in `pstack`.

## Den passenden Skill für deine Frage wählen

Wähle vor dem Bearbeiten unbekannten Codes den schreibgeschützten Einstiegspunkt, der zu deiner Frage passt:

| Befehl | Wann einsetzen | Gelesene Belege | Ergebnis |
| --- | --- | --- | --- |
| `/how` | Wie ein Subsystem läuft, welche Schicht oder welches Paket neue Logik besitzt | Aktiver Quellcode und Aufrufketten | Architektur auf Senior-Niveau, Laufzeitfluss und Empfehlung zur Platzierung |
| `/why` | Designbegründung, Incident-Postmortems, historisch gewachsene Schwellenwerte | Git-Commits, PR-Diskussionen und Änderungshistorie | Belegte Entscheidungsspur, die Fakten, Schlussfolgerungen und Lücken trennt |
| `/teach` | Ein Subsystem, einen PR oder die Entscheidung eines Agenten wirklich verstehen | Führt `/how` und `/why` parallel aus und verbindet beide | Verständliche Schritt-für-Schritt-Erklärung mit schrittweisen Diagrammen |
| `/recall` | Aktuelle Arbeit, frühere Entscheidungen und offene Bugs wieder aufnehmen | Letzte lokale Chats, gemeinsame Tickets und aktueller Repo-Zustand | Kompakte Statusübersicht, markierte Threads und ein konkreter nächster Schritt |
| `/reframe` | Seltsame Legacy-Muster entschlüsseln, bevor die KI Code ändert | Deine Beschreibung und zugehörige Repository-Dateien | 8 bis 12 Fachbegriffe, Muster aus Nachbardisziplinen und eine Neuformulierung |

## Laufzeitverhalten und Zuständigkeit nachverfolgen (`/how`)

Wenn du ein unbekanntes Modul übernimmst oder neue Logik zu einem bestehenden Repository hinzufügst, passieren die häufigsten Fehler dadurch, dass Code in der falschen Schicht landet, ein vorhandener Helfer dupliziert wird oder eine versteckte Invariante in der Aufrufkette übersehen wird. Stelle `/how` genau die Frage, die dich beschäftigt, ob zum Laufzeitfluss oder zu Platzierung und Zuständigkeit.

```text
/how Wie deduplizieren wir ausgehende Benachrichtigungen? Gibt es beim Laden von Abonnenten eine N+1-Abfrage? Wenn ich benutzerbezogene Ruhezeiten filtere, welches Paket und welche Schicht sollten dafür zuständig sein?
```

**Was als Nächstes passiert**:

1. Der Agent startet einen einzelnen schreibgeschützten Subagenten, um die Codebasis zu untersuchen, ohne Dateien zu verändern.
2. Die Antwort erklärt den Aufruffluss zur Laufzeit, zentrale Datenstrukturen und nicht offensichtliches Verhalten auf dem Niveau einer Einarbeitung durch eine erfahrene Entwicklerin oder einen erfahrenen Entwickler und benennt klar, welches Paket und welche Schicht für die neue Logik zuständig sind und warum.

## Designbegründung, Postmortems und Legacy-Schwellenwerte prüfen (`/why`)

Quellcode zeigt nur, was das System heute tut. Er verrät nicht, warum ein Retry-Limit auf 5 gesetzt wurde oder ob ein merkwürdiger Fallback-Zweig aus einem alten Produktionsausfall stammt. Statt den Agenten anhand des aktuellen Codes raten zu lassen, nutzt du `/why` für die Recherche in der Historie.

```text
/why Warum wurde das Retry-Limit für Zahlungs-Webhooks auf 5 gesetzt? Stammt das aus einem Incident-Postmortem oder einer groben Schätzung, und gilt diese Vorgabe heute noch?
```

**Was als Nächstes passiert**:

1. Der Agent liest die Commits, mit denen der Code eingeführt wurde, PR-Diskussionen, spätere Überarbeitungen und verknüpfte Aufzeichnungen, statt allein aus dem Code zu raten.
2. Die Antwort zitiert, was Autorinnen und Autoren tatsächlich geschrieben haben, kennzeichnet eigene Schlussfolgerungen ausdrücklich als Vermutungen und benennt, was die Historie nicht beantwortet. Zu erfahren, dass niemand jemals einen Grund festgehalten hat, ist bereits ein eigenständiges Ergebnis.

`/why` und `/how` lassen sich sauber kombinieren. Wenn du vermutest, dass unübersichtlicher Code historische Randbedingungen verbirgt, lass den Agenten zuerst `/why` und danach `/how` ausführen, damit du sowohl die Entstehungsgeschichte als auch den aktuellen Laufzeitfluss siehst.

## Echtes Verständnis durch verständliche Erklärungen aufbauen (`/teach`)

Manchmal reicht eine kurze Zusammenfassung nicht aus. Du brauchst ein belastbares mentales Modell vor einer riskanten Änderung oder willst prüfen, ob ein PR eine Grundursache behebt statt nur ein Symptom. Starte `/teach` und formuliere eine "Überzeuge mich"-Frage, damit aus der Erklärung eine überprüfbare Argumentation wird.

```text
/teach Erkläre mir Schritt für Schritt, wie dieser PR Job-Retries verändert. Überzeuge mich, dass er die Grundursache behebt und nicht nur ein Symptom überdeckt.
```

**Was als Nächstes passiert**:

1. Der Agent orientiert sich im berührten Code, führt `/how` und `/why` parallel aus (oder bei einer kleinen Änderung nur eines davon) und verbindet die Erkenntnisse in klarer Sprache, während die Sicherheitsvorbehalte aus `/why` erhalten bleiben.
2. Sobald drei oder mehr bewegliche Teile zusammenspielen, baut er eine kurze Reihe schrittweiser Diagramme auf, die jeweils einen Baustein ergänzen, statt am Ende ein einziges riesiges Schaubild abzuladen.

`/teach` funktioniert auch gut bei den eigenen Entscheidungen des Agenten, etwa wenn er erklären soll, warum er eine Struktur einer Queue vorgezogen hat und welche Trade-offs er eingegangen ist. Wenn der Agent seine eigene Wahl erklären muss, zwingt ihn das zurück in den Code, um jede Aussage mit Belegen zu stützen.

## Vorherigen Kontext vor dem Bearbeiten wiederherstellen (`/recall`)

Wenn du oder dein Team letzte Woche an einem Bereich gearbeitet habt und heute ein neuer Bug oder eine Anschlussaufgabe eintrifft, startet ein frischer Chat ohne Wissen über frühere Entscheidungen, fehlgeschlagene Versuche und zurückgerollte Fixes. Führe `/recall` aus, bevor du Code änderst.

```text
/recall Bring mich auf den Stand der Export-Arbeit von letzter Woche, was kaputtging oder zurückgerollt wurde und welche Fehler in der Produktion noch auftreten, und lies dann dieses neue Ticket.
```

**Was als Nächstes passiert**:

1. Der Agent grenzt den Suchbereich ein (standardmäßig die letzten 7 Tage im aktiven Arbeitsbereich), durchsucht parallel deine letzten lokalen Chat-Transkripte sowie gemeinsame Aufzeichnungen (Issues, frühere Fixes, Error-Tracker) und prüft Branches und PRs direkt mit `git` und `gh`.
2. Er liefert eine vierteilige Übersicht: eine Zusammenfassung mit höchstens 5 Punkten, eine Zeile pro Thread mit festem Status-Tag (wie `[merged #N]`, `[open PR #N]`, `[in flight <branch>]` oder `[reverted #N]`), wiederkehrende Probleme und zurückgerollte Versuche sowie einen konkreten nächsten Schritt.

Wenn du einen bestimmten unabgeschlossenen Chat oder Branch fortsetzen willst, statt threadübergreifenden Kontext einzusammeln, nutze in `/poteto-mode` das Playbook `session-pickup` statt `/recall`.

## Unbekannte Legacy-Muster vor dem Ändern benennen (`/reframe`)

Beim Lesen von altem Code stößt man oft auf ein unbekanntes Muster, das man zunächst nur über seinen Ablauf beschreiben kann, etwa das Schreiben einer Zeile in eine Statustabelle innerhalb einer Geschäftstransaktion und das Polling durch einen Background-Worker. Eine KI mit umgangssprachlichen Begriffen um eine Änderung zu bitten, führt schnell zu fragilen Speziallösungen. Führe zuerst `/reframe` aus, um das etablierte Fachvokabular zu erhalten.

```text
/reframe Jedes Mal, wenn der Order-Service eine Bestelltabelle aktualisiert, fügt er in derselben Transaktion eine Zeile in pending_events ein, und ein Cron-Worker fragt diese Tabelle regelmäßig ab, um nachgelagerte Updates zu senden. Wie heißt dieses Muster, und welche Fallstricke sind bei Änderungen wichtig?
```

**Was als Nächstes passiert**:

1. Passt deine Beschreibung zu mehr als einem Problem, nennt es zuerst die Kandidaten und Unterscheidungsmerkmale und vermittelt dann 8 bis 12 wirkungsvolle Fachbegriffe bezogen auf deinen Code (hier etwa das Transactional-Outbox-Pattern, At-least-once-Delivery und idempotente Consumer) mit verifizierten Referenzen.
2. Es überträgt Lösungen aus 2 bis 3 Nachbardisziplinen, weist darauf hin, wo die jeweilige Analogie bricht, benennt blinde Flecken, die du nicht erwähnt hast, und formuliert deine Beschreibung mit den Fachbegriffen neu, damit dein nächster Prompt für `/architect` oder `/poteto-mode` am eigentlichen Mechanismus ansetzt.

## Wie es weitergeht

- Sobald du den Code verstehst und bereit für einen präzisen Aufgaben-Prompt bist, lies weiter unter [Prompts formulieren und Arbeit steuern](01-frame-prompts-and-steer.md).
- Wenn du neue Schnittstellen oder Modulgrenzen auf diesem Modul entwerfen willst, lies [Verträge, Architektur und Prototypen vor dem Programmieren festzurren](03-design-contracts-and-prototypes.md).
- Wenn deine Analyse auf einen aktiven Defekt hinweist, wechsle zu [Bugs mit `/poteto-mode` untersuchen und beheben](04-investigate-and-fix-bugs.md).
- Wenn du den PR einer Kollegin oder eines Kollegen oder einen langen Diskussionsthread prüfst, lies [PRs anderer prüfen, Threads sichten und Speedup-Behauptungen verifizieren](10-review-others-prs-and-threads.md).
