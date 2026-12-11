---
title: "Warum Verifikation vor Skalierung kommt"
lang: "de"
version: "pstack v0.15.51"
part: "Teil I · Einstieg & Grundprinzipien"
chapter: "04"
canonical_html: "https://pstack.qiwihui.com/de/explanation/01-why-verification-precedes-scale.html"
markdown_url: "https://pstack.qiwihui.com/de/explanation/01-why-verification-precedes-scale.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Warum Verifikation vor Skalierung kommt

Beim ersten Einsatz von KI-Programmierwerkzeugen teilen viele eine naheliegende Intuition: Wenn ein Agent schnell Code schreibt, müssten fünf oder zehn parallel laufende Agenten die Liefergeschwindigkeit vervielfachen. Ohne Verifikations-Gate bewirkt mehr Parallelität jedoch das Gegenteil. Du erhältst mehr geänderte Zeilen, was den manuellen Aufwand vervielfacht, jede Zeile zu prüfen, versteckte Bugs aufzuspüren und fehlgeschlagene Umschreibungen aufzuräumen.

Dieser Rückstau an manueller Nacharbeit sind **Review-Schulden**. `pstack` verfolgt einen zurückhaltenden Ansatz: Durchsatz ohne Qualitätssicherung ist Verschwendung. Um schnell voranzukommen, musst du zuerst die Verifikationsschleife eines einzelnen Agenten verlässlich machen. Sobald ein Agent eigenständig nachprüfbare Ergebnisse liefern kann, vervielfacht paralleles Skalieren tatsächlich die Auslieferungsgeschwindigkeit.

## Skaliert Parallelität die Liefergeschwindigkeit oder die Review-Schulden?

Angenommen, dein Team muss 30 Backend-Endpunkte so umstellen, dass alle Auth-Header mit einer neuen Parser-Funktion validieren. Startest du fünf gewöhnliche Agenten parallel, überfliegt jeder nur wenige Zeilen Kontext, beginnt eigenmächtig zu editieren und meldet schließlich: „Fertig, Build bestanden.“ Oberflächlich betrachtet hast du 30 Dateien in fünf Minuten geändert. In der Praxis hast du nun fünf widersprüchliche Annahmen im Code: Einige überspringen den Zweig für abgelaufene Tokens, einige fügen redundante Null-Prüfungen hinzu, die Fehler verdecken, und einige haben keine einzige echte Anfrage gesendet.

Eine Aufgabe, die 30 Minuten dauern sollte, wird schnell zu zwei Stunden Code-Review und Fehlersuche in der Produktion. `pstack` unterbindet dieses Fehlermuster mit zwei Regeln. Erstens startet jede nicht-triviale Aufgabe im `/poteto-mode`, der ein Playbook zuordnet, um Reproduktion, Verifikation und Bereinigung festzuzurren. Zweitens nutzt du beim Aufteilen von Arbeit auf parallele Subagenten den integrierten `poteto-agent` statt eines generischen Subagenten. Vor jeder Änderung liest `poteto-agent` `/poteto-mode` sowie den Index der 24 Engineering-Prinzipien vollständig, sodass während `/swarm` (Aufteilen von Massenarbeit in parallele Slices über Dateien oder Module) oder `/arena` (Ausführen mehrerer Versuche zu einem Brief und Zusammenführen der besten Teile; siehe [Parallele Entwicklung und Code-Review aus mehreren Perspektiven](../how-to/09-parallel-work-and-code-review.md)) jeder Subagent denselben Abnahmemaßstab anlegt.

## Vertrauen in das Modell durch reproduzierbare Nachweise ersetzen

Die erste Schutzlinie gegen abkürzende Agenten ist `prove-it-works` (die Funktionstüchtigkeit von Code mit echter Ausführungsausgabe belegen). Eine häufige Falle in der Softwareentwicklung ist das Vertrauen auf **Proxy-Signale** (indirekte Hinweise, die nahelegen, dass sich etwas geändert hat, statt die Funktion zu beweisen), etwa:

- Der Zeitstempel einer Datei hat sich aktualisiert, sie wirkt also bearbeitet
- Das Terminal gibt „compile succeeded“ oder „build passed“ aus
- Nur alte Unit-Tests auf Basis von Mocks (synthetischen Testdaten) haben bestanden
- Der Agent behauptet in seiner Zusammenfassung „behoben und verifiziert“

Nichts davon zählt als Beweis. `prove-it-works` verlangt, das reale Artefakt direkt zu prüfen. Änderst du einen API-Endpunkt, starte den Server, sende eine echte Anfrage und prüfe den Antwort-Body. Änderst du eine Seite, öffne die UI und kontrolliere die gerenderte Ansicht. Um Änderungen zu begutachten, prüfe `git diff`. Schlägt eine Prüfung fehl, kontrolliere zuerst, ob Testmethode oder Umgebung der Realität entsprechen, bevor du dem System selbst die Schuld gibst.

Automatisiere jede Prüfung per Skript, die du sonst manuell per Augenschein erledigen würdest. Nutze `/create-verification-skill` (generiert einen wiederholbaren End-to-End-Verifikations-Skill für dein Projekt; siehe [Wiederholbare Laufzeit-Verifikations-Skills für dein Projekt erstellen](../how-to/07-build-runtime-verification.md)), um echte Endpunkt- oder UI-Checks in wiederholbare Skripte zu gießen. Egal ob ein Agent läuft oder mehrere parallel: Prüfer können diese Skripte erneut ausführen und Vorher mit Nachher vergleichen.

## Manuelle Wiederholung in einen wiederverwendbaren Hebel verwandeln

Sobald klare Verifikationskriterien stehen, greift die zweite Schutzlinie `build-the-lever` (erst das Werkzeug bauen, dann die Arbeit erledigen). Ein „Hebel“ ist hier das kleinste Skript, der kleinste Generator oder das kleinste **Codemod** (ein Skript zur Codetransformation, das Syntaxbäume präzise im großen Stil umschreibt), das die Aufgabe automatisch ausführen oder prüfen kann.

Ob du einen Hebel baust, hängt nicht davon ab, wie oft du eine Änderung wiederholst. Es hängt davon ab, ob die Aufgabe trivial genug ist, um sie auf einen Blick zu lösen. Sobald eine Änderung über ein bis zwei offensichtliche Zeilen hinausgeht, schreibe ein kleines Werkzeug, statt von Hand zu editieren oder ein Dutzend Agenten raten zu lassen. Folge drei Schritten:

1. **Zuerst ein Beispiel von Hand lösen**: Greife eine typische Datei oder einen Endpunkt heraus, aktualisiere sie entlang des echten Pfads, teste sie und lerne die Grenzfälle kennen.
2. **Das kleinste idempotente Werkzeug schreiben und erneut testen**: Gieße diese Schritte in ein minimales Skript (ohne ein schweres Framework aufzubauen), stelle sicher, dass es **idempotent** ist (mehrfaches Ausführen liefert exakt dasselbe Ergebnis), und lass es erneut über dein erstes Beispiel laufen, um die Funktion zu belegen.
3. **Nur das parallelisieren, was das Werkzeug nicht abdeckt**: Wenn du weiterhin mehrere Subagenten für einzelne Shards brauchst, schreibe die exakten Schritte, den Abnahmevertrag und Tabubereiche in einen rein lesenden Skill für diese Subagenten, bevor du sie parallel startest.

Dieses Prinzip hinterlässt eine klare Spur in deinem Diff: ein wiederholbares Skript, ein Codemod oder eine Verifikationsdatei. Deterministische Werkzeuge sind immer zuverlässiger, als mehr parallele Agenten auf ein Problem zu werfen.

## Wiederkehrende Lehren in strukturellen Leitplanken verankern

Selbst bei strenger Verifikation pro Aufgabe stößt langfristige Zusammenarbeit auf ein wiederkehrendes Problem: Ein Fehler, vor dem du die KI letzte Woche gewarnt hast, taucht in einer neuen Sitzung oder bei parallelen Läufen wieder auf. Viele Teams reagieren darauf mit immer längeren Prompts, bis das Kontextfenster vollläuft und der Agent die Regeln trotzdem übersieht.

`encode-lessons-in-structure` fordert eine andere Reaktion. Wenn du dieselbe Regel zum zweiten Mal in einem Prompt wiederholst oder dieselbe Fehlerklasse zum zweiten Mal korrigierst, höre auf, Prosa hinzuzufügen. Verlagere die Regel in eine **strukturelle Leitplanke**, etwa eine Lint-Prüfung, eine Typbedingung, ein Metadaten-Tag, eine Laufzeit-Assertion oder ein Verifikationsskript. Nachdem sich mehrere Korrekturen angesammelt haben, kannst du auch `/correct` verwenden (wandelt wiederholte Korrekturen in Repo-Regeln oder automatische Prüfungen um; siehe [Team-Standards und eigene Skills](../how-to/13-team-standards-and-custom-skills.md)), um diese Erkenntnisse festzuhalten.

Behalte Textregeln (kombiniert mit Negativbeispielen) nur für Ermessensentscheidungen bei, die Kontext verlangen und sich nicht maschinell entscheiden lassen. Wann immer ein Tool oder Typsystem eine Vorgabe erzwingen kann, ersetze verbale Erinnerungen durch Struktur.

## Wie drei Schutzlinien verlässliche Parallelität tragen

| Prinzip | Häufiger Fehler, den es blockiert | Hinterlassenes Artefakt | Wert für Parallelität |
| --- | --- | --- | --- |
| `prove-it-works` | „Build erfolgreich“ und verbale Zusammenfassungen als funktionierenden Code ausgeben | Echte Ausführungsausgaben oder wiederholbare Verifikationsskripte | Jeder Branch beweist sich eigenständig, ohne Menschen Fehlersuche zu hinterlassen |
| `build-the-lever` | Mehrere Agenten per Brute-Force widersprüchliche Massenänderungen erzeugen lassen | Minimales idempotentes Skript, Codemod oder rein lesender Skill | Verwandelt gleichzeitiges Raten in deterministische Stapelverarbeitung |
| `encode-lessons-in-structure` | Sich auf immer längere Prompts verlassen, die Agenten in vollen Sitzungen vergessen | Lint-Regeln, Typbedingungen und Laufzeitprüfungen | Mit wachsender Parallelität erzwingen Maschinen die Regeln automatisch |

Mit diesen drei im `/poteto-mode` verankerten Schutzlinien hört parallele Ausführung auf, ein Glücksspiel zu sein. Du kannst `/swarm` einsetzen, um große Refactorings über Shards zu verteilen, oder `/interrogate` starten (lässt verschiedene Modelle einen Diff gegnerisch prüfen und meldet nur reproduzierte Bugs; siehe [Parallele Entwicklung und Code-Review aus mehreren Perspektiven](../how-to/09-parallel-work-and-code-review.md)), um die Review-Qualität abzusichern. Festige zuerst die Schleife für einen einzelnen Agenten, dann wird parallele Skalierung zum echten Geschwindigkeitsmultiplikator.

## Wie es weitergeht

- Wende diese Verifikationshaltung direkt im ersten Schritt der täglichen Arbeit an in [Unbekannte Codebasis, Ownership und Design-Historie verstehen](../how-to/02-understand-unfamiliar-code.md).
- Erstelle wiederholbare Laufzeitprüfungen auf Projektebene in [Wiederholbare Laufzeit-Verifikations-Skills für dein Projekt erstellen](../how-to/07-build-runtime-verification.md).
- Erfahre, wie `pstack` Routing, Lazy Loading, Modellzuweisungen und sichere Automatisierung umsetzt, in [Architektur, Adapter und sichere Automatisierung](02-architecture-and-safe-automation.md).
