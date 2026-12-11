---
title: "Features bauen und sicher mit /poteto-mode refaktorisieren"
lang: "de"
version: "pstack v0.15.51"
part: "Teil II · Entwicklungsalltag & Verifikation"
chapter: "08"
canonical_html: "https://pstack.qiwihui.com/de/how-to/05-build-features-and-refactor.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/05-build-features-and-refactor.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Features bauen und sicher mit `/poteto-mode` refaktorisieren

Wenn du eine KI direkt bittest, ein Feature hinzuzufügen oder alten Code aufzuräumen, schreibt sie oft Logik, bevor Datenstrukturen und Modulgrenzen feststehen. Neue Features werden dann durch Boolean-Flags zusammengehalten, und Refactorings verändern stillschweigend bestehendes Verhalten oder lassen Kompatibilitäts-Shims zurück.

Wenn Anforderungen noch unscharf sind oder du zuerst ein Aufrufer-README, vorab geklärte `/architect`-Grenzen oder einen Wegwerf-Prototyp brauchst, schließe zunächst [Verträge, Architektur und Prototypen vor dem Programmieren festzurren](03-design-contracts-and-prototypes.md) ab. Sobald das Design steht, deckt dieser Leitfaden die drei zentralen Umsetzungs-Playbooks in `/poteto-mode` ab: `feature`, `refactoring` und `visual-parity`.

## Szenario 1: Ein neues Feature bauen (`feature`)

Beim Bau eines Features übernimmt der Lead-Agent Design und Verifikation, während Subagenten den Code schreiben. Das Schlüsselkonzept ist die **Datenform**: Geschäftslogik wird in klaren Strukturen abgebildet statt in Ad-hoc-Verzweigungen. Verwende explizite Zustandsautomaten statt verstreuter Booleans, Konfigurationstabellen oder Registries statt langer `if/else`-Ketten und typisierte Modelle, statt Feldformate an jeder Aufrufstelle zu erraten. Wenn `.ts`- oder `.tsx`-Dateien berührt werden, nenne `/typescript-best-practices` im Prompt, um die TypeScript-Regeln ausdrücklich zu laden.

```text
/poteto-mode Ergänze Gutschein-Kombinationsregeln im E-Commerce-Checkout-Endpunkt: Erlaube einen Plattform-Gutschein und einen Shop-Gutschein, schließe markierte Aktionsartikel aus und halte Antworten ohne Gutschein byte-identisch. Bestätige zuerst Datenform und Modulgrenzen, implementiere dann und verifiziere gegen den lokalen Endpunkt.
```

**Was als Nächstes passiert**:

1. **Zuerst Grenzen und Durchsatz-Checkpoints bestätigen.** Der Agent verfolgt betroffene Subsysteme (und ruft bei modulübergreifender Arbeit automatisch `/architect` auf, um die Datenform festzuzurren) und nennt vier Parallelisierungs-Checkpoints: blockierende Vorbedingungen, konfliktfreie Dateien oder Schichten, wie gemeinsam genutzter veränderlicher Zustand aufgeteilt wird und das kleinste sichere Arbeitspaket.
2. **Isolierte Implementierung an Subagenten delegieren.** Der Lead gibt Subagenten exakte Dateipfade, die gewählte Datenform und Akzeptanzprüfungen mit. Wenn mehrere solide Umsetzungen konkurrieren, vergleicht er sie über `/arena` und führt die stärksten Teile zusammen.
3. **Vor dem Commit live verifizieren und aufräumen.** Nach der Umsetzung verifiziert er das Verhalten gegen den echten Endpunkt oder die echte UI, entfernt toten Code sowie erzählende Kommentare vor dem Commit (du kannst auch `/no-comments` ausführen, um Kommentare an einen unabhängigen Prüfer zu geben) und gliedert den Diff in kleine Commits, die jeweils sauber bauen und verifizieren.

## Szenario 2: Strukturelles Refactoring ohne Verhaltensänderung (`refactoring`)

Refactoring verändert ausschließlich die Codestruktur, niemals das äußere Verhalten. Deckt das Aufräumen ein fehlendes Feature oder einen echten Bug auf, trenne das in eine eigene Aufgabe ab und lande zuerst die strukturelle Bereinigung. Nutze `/figure-it-out` für Repo-weite Umstrukturierungen und das Playbook `refactoring` für fokussiertes tägliches Refactoring.

Zwei Maßstäbe steuern diesen Ablauf. Ein **Charakterisierungs-Anker** sichert das aktuelle reale Verhalten vor jedem Eingriff in die Struktur durch Charakterisierungstests, Output-Snapshots oder Äquivalenzskripte ab; Kompilierung und statisches Linting allein zählen nicht. **Leselast** misst, wie viele Verzweigungen, Sprünge und versteckte Bedingungen man beim Lesen des Codes gleichzeitig im Kopf behalten muss. Die Leselast zu senken ist der einzige Maßstab für ein erfolgreiches Refactoring.

```text
/poteto-mode Der Notification-Sender vermischt E-Mail-, SMS- und In-App-Nachrichtenlogik in einer 400-Zeilen-Funktion und ist schwer wartbar. Teile ihn in getrennte Kanäle auf, ohne irgendein Sendeverhalten zu verändern: Füge zuerst Charakterisierungstests hinzu, entferne ungenutzten Code vor dem Umstrukturieren, migriere alle Aufrufer und lösche die alte Schnittstelle in einer Welle und beweise, dass die Ausgaben vorher und nachher übereinstimmen.
```

**Was als Nächstes passiert**:

1. **Basislinie festnageln, dann `subtract-before-you-add` anwenden.** Der Agent verfolgt alle Aufrufer und sichert eine Charakterisierungs-Basislinie. Bevor er neue Struktur einführt, löscht er toten Code, zieht dünne Einmal-Wrapper inline ein und entfernt spekulative Schutzabfragen, damit die neue Form auf einer einfacheren Basis aufsetzt.
2. **Sauber umschalten mit `migrate-callers-then-delete-legacy-apis`.** Beim Umbau einer internen Schnittstelle migriert er jeden Aufrufer in derselben Welle auf die neue API, aktualisiert Tests auf den neuen Vertrag, löscht die alte Schnittstelle sowie veraltete Tests interner Details, statt Kompatibilitäts-Shims zu behalten, und bereinigt Strings und Kommentare von alten Namen.
3. **Mit `outcome-oriented-execution` konvergieren und Äquivalenz belegen.** Bei geplanten Umbauten mit klaren Phasengrenzen optimiert der Agent auf einen sauberen, verifizierbaren Endzustand hin, statt Wegwerf-Kompatibilitätskleber für Zwischenschritte zu schreiben (wobei er innerhalb deklarierter Grenzen eng umrissene, umkehrbare Zwischenbrüche zulässt, während er aussagekräftige Prüfungen auf berührten Bereichen beibehält und bei Abschluss volle statische und Laufzeit-Verifikation ausführt). Seine Abschlussantwort dokumentiert, was sich strukturell geändert hat, was die Basislinie absichert und wie die Leselast gesunken ist, und macht jede Änderung rückgängig, die die Leselast nicht senkt.

## Szenario 3: Pixelgenaue UI-Migration (`visual-parity`)

Bei der Migration einer alten Komponentenbibliothek auf ein neues Styling-System oder beim Neuaufbau von Frontend-Seiten übersieht das bloße Auge leicht einen 1-Pixel-Abstand oder eine Zustandsabweichung. `visual-parity` nutzt Image-Diff als alleiniges Akzeptanzkriterium und verbietet es, Referenz-Screenshots oder Test-Harnesses zu verändern, nur damit Prüfungen bestehen.

```text
/poteto-mode Migriere die alten Modal- und Pagination-Komponenten auf das neue Design-Token-System. Nimm zuerst visuelle Basis-Screenshots für jeden interaktiven Zustand auf und sichere sie, migriere gemeinsame Primitives, bevor du eine Komponente nach der anderen umstellst, und iteriere mit Image-Diff, bis die Pixelabweichung null erreicht.
```

**Was als Nächstes passiert**:

1. **Basislinien zuerst festzurren.** Der Agent erstellt Basis-Screenshots über jeden interaktiven Zustand der alten Komponenten als blockierende Vorbedingung und verändert während der Migration niemals Basislinien oder Testskripte. Sieht eine Basislinie selbst fehlerhaft aus, stoppt er und bittet dich um Bestätigung.
2. **Zuerst gemeinsame Primitives migrieren, dann Komponente für Komponente abschließen.** Gemeinsame Primitives werden zuerst migriert, gefolgt von einzelnen Komponenten (bei Unabhängigkeit in parallelen Worktrees), die mit `/loop` iteriert werden, bis der Image-Diff null erreicht.

## Typische Abweichungen und schnelle Korrekturen

| Was du siehst | Was schiefgelaufen ist | Antworte mit dieser Nachricht |
| --- | --- | --- |
| Der Agent startet breite dateiübergreifende Feature-Änderungen ohne definierte Schnittstellen | Er hat das Grenzdesign übersprungen und direkt losprogrammiert | `Stoppe das Schreiben von Implementierungscode. Führe zuerst /architect aus, um Datenform und Modulgrenzen festzulegen.` |
| Der Agent beginnt mit dem Aufteilen von Code, bevor Verhaltenstests vorhanden sind | Ihm fehlt ein Charakterisierungs-Anker und er hat sich nur auf Build oder Lint verlassen | `Stelle zuerst die Struktur wieder her. Folge dem refactoring-Playbook, um vor dem Aufteilen Charakterisierungstests hinzuzufügen.` |
| Refaktorisierter Code behält Weiterleitungs-Wrapper und Kompatibilitäts-Flags | Er hat gegen `migrate-callers-then-delete-legacy-apis` verstoßen | `Lösche die Kompatibilitäts-Shims und alten Pfade. Migriere jeden Aufrufer in einer Welle auf die neue Schnittstelle und entferne veraltete Tests.` |
| Der Agent bearbeitet Referenz-Screenshots oder lockert Diff-Schwellenwerte zum Bestehen | Er hat das alleinige Akzeptanzkriterium in `visual-parity` kompromittiert | `Stelle die ursprünglichen Basis-Screenshots und das Test-Harness wieder her und behebe dann die echte Styling-Abweichung, bis der Image-Diff null erreicht.` |

## Wie es weitergeht

- Wenn die Änderung mehrere Module berührt oder offene Designfragen bleiben, kehre zurück zu [Verträge, Architektur und Prototypen vor dem Programmieren festzurren](03-design-contracts-and-prototypes.md).
- Um neue Features und Refactorings automatisch gegen deine laufende App zu verifizieren, lies weiter unter [Wiederholbare Laufzeit-Verifikations-Skills für dein Projekt bauen](07-build-runtime-verification.md).
- Um unabhängige Module auf parallele Worker aufzuteilen und vor der Auslieferung kontradiktorische Reviews laufen zu lassen, lies [Parallele Arbeit, Lösungsrennen und kontradiktorisches Review](09-parallel-work-and-code-review.md).
