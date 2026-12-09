---
title: "Nebenläufigkeits- und Zustandsautomaten-Bugs mit formaler Verifikation und Statecharts abfangen"
lang: "de"
version: "pstack v0.15.51"
part: "Teil II · Entwicklungsalltag & Verifikation"
chapter: "11"
canonical_html: "https://pstack.qiwihui.com/de/how-to/08-formal-verification-and-statecharts.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/08-formal-verification-and-statecharts.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Nebenläufigkeits- und Zustandsautomaten-Bugs mit formaler Verifikation und Statecharts abfangen

Unit-Tests und Live-Verifikation decken die Pfade ab, die Sie aktiv ansteuern. Nebenläufigkeitsfehler, etwa zwei Anfragen, die denselben Lagerbestand in den negativen Bereich buchen, oder ein Job-Lease, das mitten im Schreibvorgang abläuft, lassen sich in Routinetests nur selten zuverlässig reproduzieren.

Bevor Sie Locks hinzufügen oder ein Lock-Protokoll modellieren, wenden Sie `separate-before-serializing-shared-state` an: Fragen Sie, ob nebenläufige Akteure wirklich dieselbe Datei, denselben Schlüssel oder dasselbe Zustandsobjekt mutieren müssen. Wenn Akteure unabhängige Fakten veröffentlichen, geben Sie jedem seine eigene Datei, seinen eigenen Schlüssel oder sein eigenes Verzeichnis und führen Sie beim Lesen zusammen, um geteilte Mutation zuerst zu eliminieren. Nur wenn ein einzelnes gemeinsames Schreibziel eine echte Invariante ist (etwa nicht-negativer Bestand oder die Garantie, einen Job niemals doppelt gleichzeitig auszuführen), sollten Sie strukturell mit einem Lock, einem Single-Writer oder Compare-and-Swap serialisieren und dies anschließend mit formaler Verifikation über jede Verzahnung innerhalb definierter Grenzen absichern.

In `pstack` bilden drei Befehle einen geschlossenen Kreislauf: `/create-formal-verification-skill` erstellt das Verifikations-Asset, `/maintain-formal-verification-skill` hält Modelle bei Codeänderungen synchron, und `/statechart` wandelt TLA+-Modelle in fachlich lesbare Zustandsdiagramme um und visualisiert Lean-4-Beweise nativ.

## Szenario 1: Formale Verifikation für kritische Invarianten erstellen (`/create-formal-verification-skill`)

Für geschäftskritische Logik, die Unit-Tests kaum erreichen, etwa Locks, Lease-Verlängerungen, Retry-Idempotenz oder zustandsbehaftete Workflows, übergeben Sie den Bereich an `/create-formal-verification-skill`, um einen wiederholbaren Verifikations-Skill auf Projektebene zu erzeugen.

```text
/create-formal-verification-skill Die Bestandsreservierung und Timeout-Freigabelogik in diesem Repository kann überverkaufen, wenn gleichzeitige Bestellungen und Stornierungen zeitgleich eintreffen. Erstelle eine formale Verifikation für diesen Code und prüfe, ob die Invariante "reservierter Bestand plus verbleibender Bestand ergibt immer Gesamtbestand" gilt.
```

**Was Sie als Nächstes sehen**:

1. **Das passende Werkzeug für die Eigenschaft wählen.** Der Agent zielt auf die stärkste fachliche Garantie im Code statt auf eine einfache Randfunktion. Für nebenläufige Ereignisreihenfolgen verwendet er standardmäßig **TLA+**-Model-Checking. Für Eigenschaften über Eingaben oder Datenstrukturen im Code selbst bevorzugt er einen sprachspezifischen Code-Verifier oder weicht auf generatives Input-Testing gegen echten Code aus und begründet die Wahl.
2. **Einen an den Quellcode gebundenen Repo-Skill erzeugen.** Er generiert einen dedizierten Skill (zum Beispiel `/verify-stock`), in dem jeder atomare Modellschritt echten Funktionen und Dateipfaden zugeordnet ist, und hält Verifikationsgrenzen, Annahmen sowie den `sync commit` fest, an dem das Modell zuletzt dem Code entsprach.
3. **Code absichtlich brechen, um die Wirksamkeit des Checks zu beweisen.** Vor der Übergabe führt der Agent den neuen Skill einmal aus, beschädigt lokal vorübergehend eine Codezeile (etwa durch Entfernen eines Locks oder Vertauschen der Abzugsreihenfolge), bestätigt, dass der Check dies abfängt, und macht die Teständerung rückgängig. Verletzt der aktuelle Code die Invariante bereits, gibt er das Gegenbeispiel Schritt für Schritt in Code-Begriffen aus, ohne Regeln abzuschwächen oder Produktcode zu bearbeiten.

## Szenario 2: Modelle nach Refactorings synchron halten (`/maintain-formal-verification-skill`)

Das größte Risiko bei formaler Verifikation ist kein roter Testlauf, sondern ein veraltetes Modell, das stillschweigend besteht, nachdem sich der Anwendungscode weiterentwickelt hat. Führen Sie nach größeren Merges oder Refactorings in zentraler zustandsbehafteter Logik `/maintain-formal-verification-skill` aus, um die Verifikation wieder am aktuellen Code auszurichten.

```text
/maintain-formal-verification-skill Wir haben gerade den Refactor-PR für das Timeout-Schließen von Bestellungen gemergt. Prüfe, ob die formale Verifikation für Bestand und Bestellungen noch zum aktuellen Code passt, und unterscheide zwischen einem veralteten Modell und einem neuen Bug.
```

**Was Sie als Nächstes sehen**:

1. **Grenzen wahren, zuerst ausführen, dann diffen.** Der Agent bearbeitet ausschließlich Modelle, Hilfsskripte und den Verifikations-Skill selbst, niemals Produktcode. Er führt bestehende Checks unverändert aus und untersucht dann jede Quellcodeänderung ab dem `sync commit` vorwärts, einschließlich umbenannter oder aufgeteilter Funktionen und neuer Schreibpfade auf denselben Zustand.
2. **Modelle aktualisieren und mit Fehlerinjektion erneut verifizieren.** Nachdem das Modell an den neuen Code angepasst wurde und einen grünen Lauf liefert, injiziert der Agent erneut einen temporären Fehler, um zu bestätigen, dass der aktualisierte Check weiterhin Regressionen erkennt.
3. **Eines von vier expliziten Urteilen liefern.** Jeder Check liefert `in sync` (passt weiterhin), `updated` (an neuen Code angepasst und verifiziert), `bug` (Modell entspricht dem aktuellen Code, aber der Code verletzt die Invariante, samt Gegenbeispiel-Schritten und einführendem Commit) oder `blocked` (exakter Blocker). Verifikations-Updates landen in einer eigenen separaten Änderung.

## Szenario 3: TLA+-Modelle in fachlich lesbare Statecharts umwandeln (`/statechart`)

Reine Text-Gegenbeispiele überzeugen Entwickler, doch Produktmanager und Designer müssen das Verhalten in ihren eigenen Begriffen sehen. `/statechart` führt `TLC` in einem temporären Ordner außerhalb des Repos aus (und installiert beim ersten Lauf automatisch `TLC` und Java über `mise`), übersetzt interne Felder über ein `--view`-Modul in verständliche Fachsprache und gibt ein farbkodiertes Mermaid-Zustandsdiagramm aus.

```text
/statechart Erzeuge ein Zustandsdiagramm für das TLA+-Modell zu Erstattungsfreigabe und Auszahlung. Ersetze Variablennamen durch einfache Fachbegriffe, stelle Prüfung und Auszahlung als zwei parallele Regionen dar, hebe den kürzesten Pfad hervor, der "eine erstattete Bestellung darf nicht erneut ausgezahlt werden" verletzt, und spiele ihn gegen den echten Code nach.
```

**Was Sie als Nächstes sehen**:

1. **Die passende Diagrammform wählen und Lesbarkeit bewahren.** Das View-Modul wählt anhand von `state()` automatisch zwischen flachem Diagramm, verschachteltem Eltern-Kind-Diagramm oder Parallelregionen-Diagramm und führt äquivalente Zwischenzustände sowie Ergebnisse zusammen, um bei höchstens etwa 20 Pfeilen zu bleiben. Oberhalb von 500 Zuständen zeichnet es bei einem Regelverstoß nur den kürzesten Verletzungspfad, damit das Diagramm lesbar bleibt.
2. **Fehlerhafte Knoten klar hervorheben.** Mit `breaks` markierte Knoten verletzen eine Regel in jedem zugrunde liegenden Modellzustand, `mayBreak` bedeutet, dass nur einige zugrunde liegende Zustände fehlschlagen, und `bugPath` zeichnet den kürzesten Pfad zum Fehler nach. Vermeiden Sie es, gesunde und fehlerhafte Zustände unter einem gemeinsamen Label zusammenzuführen, damit `breaks` nicht zu `mayBreak` verwässert.
3. **Gegenbeispiele gegen echten Code nachspielen.** Für jeden markierten Fehlerpfad spielt der Agent jeden Schritt in Tests oder einer lokalen Umgebung nach. Kann der echte Code diesen Pfad nicht erreichen, behandelt er zunächst das Modell als fehlerhaft und notiert jedes externe Detail, das das Modell ausgelassen hat.

## Szenario 4: Lean-4-Beweise nativ visualisieren (`v0.15.50`)

Ab `v0.15.50` enthält `/statechart` eine native Lean-4-Beweiskompilierung für `.lean`-Dateien, die auf Lean `v4.34.1` gepinnt sind, sowie für eigenständige `.lean`-Dateien, sodass Sie Beweise niemals von Hand nach TLA+ umschreiben müssen.

```text
/statechart Analysiere das Theorem refund_preserves_balance in refund_proof.lean. Wandle seinen Lemma-Abhängigkeitsgraphen und Beweisbaum in allgemeinverständliche Diagramme um und prüfe auf sorry, ungeprüften nativen Code oder benutzerdefinierte Axiome.
```

**Was Sie als Nächstes sehen**:

1. **Isolierter Build und verständlicher Lemma-Graph zuerst.** Bei Lake-Paketen kopiert der Agent das Paket vor der Ausführung in einen temporären Ordner außerhalb Ihres Checkouts, damit `.lake/` niemals das Repo verschmutzt. Ein Durchlauf erzeugt `lemmas.mmd` (den zuerst gezeigten Lemma-Abhängigkeitsgraphen mit dicken Kanten für unbewiesene Pfade), einen optionalen Detail-Beweisbaum `proof.mmd` (der rohe Taktiken verbirgt, sofern nicht `--tactics` übergeben wird) sowie einen vollständigen Prüfbericht in `report.md`.
2. **Vom Compiler erzwungene Korrektheitsregeln.** Ein `--view`-Modul kann Namen übersetzen oder saubere Hilfslemmata ausblenden, aber der Compiler verbietet das Ausblenden des Zieltheorems, jedes Knotens mit `sorry` oder einem fehlschlagenden Schritt, ungeprüften nativen Codes (wie `native_decide`) sowie jedes benutzerdefinierten Axioms und lässt niemals zu, dass ein View einen unbewiesenen Zweig grün einfärbt.

Vollständige `--view`-Exportsignaturen, Regeln zum Ausblenden von Pfeilen jenseits von 20 Übergängen, Pele-SVG-Renderlimits und Dark-Mode-Styling sowie die komplette Lean-4-Exit-Code-Referenz finden Sie in [Spezialisierte Referenz und Glossar](../reference/04-specialized-reference-and-glossary.md).

## Häufige Fehler und schnelle Korrekturen

| Was Sie beobachten | Was schiefgelaufen ist | Antworten Sie mit dieser Nachricht |
| --- | --- | --- |
| Der Agent erklärt den Code für frei von Nebenläufigkeitsfehlern, nachdem das Modell bestanden hat | Formale Verifikation gilt nur innerhalb der genannten Grenzen und Annahmen, nicht für das gesamte System | `Liste die Grenzen, Annahmen und nicht abgedeckten Codepfade für diese Verifikation auf.` |
| Nach einem Gegenbeispiel schlägt der Agent vor, die Invariante zu lockern oder Fälle herauszufiltern | Das Abschwächen der Regel versteckt einen echten Defekt, statt ihn offenzulegen | `Schwäche keine Invarianten ab und bearbeite keinen Geschäftscode. Liste die vollständigen Gegenbeispiel-Schritte in Code-Begriffen auf.` |
| Nach einem Refactoring zustandsbehafteter Logik besteht die alte Verifikation sofort wieder | Das Modell ist vom aktuellen Code abgedriftet und übersieht neue Schreibpfade | `Führe /maintain-formal-verification-skill aus, um jede Änderung seit dem letzten sync commit zu prüfen und die Fehlerinjektion erneut laufen zu lassen.` |
| Mehrere Akteure schreiben eine Zustandsdatei und der Agent springt direkt zu einem komplexen Lock | `separate-before-serializing-shared-state` wurde übersprungen, bevor geprüft wurde, ob sich das Teilen eliminieren lässt | `Prüfe zuerst, ob jeder Akteur seine eigene Datei oder seinen eigenen Schlüssel schreiben und beim Lesen zusammenführen kann; entwirf und verifiziere einen Lock nur, wenn ein einzelner gemeinsamer Schreiber eine echte Invariante ist.` |

## Nächste Schritte

- Um zuerst eine Live-App-Steuerung und Nachweisprüfungen für alltägliche Änderungen einzurichten, kehren Sie zurück zu [Wiederholbare Laufzeit-Verifikations-Skills für Ihr Projekt erstellen](07-build-runtime-verification.md).
- Um komplexe Implementierungsarbeiten zu parallelisieren und gegnerische Multi-Modell-Reviews durchzuführen, lesen Sie weiter in [Parallele Entwicklung, Lösungs-Races und gegnerisches Review](09-parallel-work-and-code-review.md).
- Exakte `/statechart`-View-Signaturen, Pele-Renderparameter und Lean-4-Exit-Codes finden Sie in [Spezialisierte Referenz und Glossar](../reference/04-specialized-reference-and-glossary.md).
