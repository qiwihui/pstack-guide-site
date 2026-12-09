---
title: "Autonome Läufe über Nacht, Pausieren und Übergabe"
lang: "de"
version: "pstack v0.15.51"
part: "Teil III · Parallele Arbeit, Auslieferung & Team-Betrieb"
chapter: "15"
canonical_html: "https://pstack.qiwihui.com/de/how-to/12-overnight-and-handover.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/12-overnight-and-handover.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Autonome Läufe über Nacht, Pausieren und Übergabe

Wenn du eine KI stundenlang eigenständig arbeiten lässt, zeigen sich zwei Fehlerbilder schnell. Ohne objektive Abschlussbedingung bricht sie früh mit einem schwachen Ergebnis ab. Oder sie hinterlässt halb fertige, nicht committete Änderungen, sodass die nächste Sitzung von vorn beginnen muss.

`pstack` zerlegt lange Läufe in überprüfbare, unterbrechbare und übergabefähige Schleifen. Diese Anleitung zeigt, wie du Einzelaufgaben und Multi-PR-Warteschlangen sicher über Nacht ausführst, eigene Workflows für komplexe Migrationen entwirfst, sauber pausierst oder den Branch einer anderen Sitzung übernimmst und bei deiner Rückkehr mit vier konkreten Befehlen schnell wieder einsteigst.

## Einzelaufgaben über Nacht: `autonomous-run` und `/loop`

Wenn ein Agent an einem Ziel weiteriterieren soll, bis es besteht, gib unter `/poteto-mode` ein prüfbares Abschlussprädikat an (einen objektiven Test oder ein Skript, das besteht oder fehlschlägt) und weise ihn an, nicht zu stoppen. Das leitet zum Playbook `autonomous-run` weiter.

```text
/poteto-mode Behebe den Out-of-Memory-Absturz bei großen Dateien im Endpunkt für den Bestellimport. Arbeite weiter bis zum Abschluss und stoppe nicht. Abgeschlossen bedeutet, dass das CSV-Stresstest-Skript mit 50k Zeilen 3 Läufe in Folge mit einem maximalen Speicherverbrauch unter 256MB besteht.
```

**Was du als Nächstes siehst**:

1. **Abschlussprädikat zuerst festlegen**: Der Agent hält die überprüfbare Abschlussbedingung vor der ersten Änderung fest. Stößt er an eine Grenze, ändert er den Ansatz, statt die Prüfung aufzuweichen.
2. **Planmäßiges Aufwecken mit `/loop`**: Er nutzt den eingebauten `/loop`-Befehl des Hosts (keinen `pstack`-Skill) als Timer. Während er auf CI oder Merges wartet, kombiniert er einen Watcher-Subagenten mit einem längeren Fallback-Heartbeat; andernfalls richtet er das Intervall nach der Wiederholungsprüfung aus.
3. **Kleine Commits und Nebenkorrekturen**: Jede Runde wendet die kleinste belegbare Änderung an, prüft jeweils eine Einheit gemäß `sequence-verifiable-units`, committet Fortschritte und setzt Sackgassen zurück. Defekte Skills oder angrenzende kleine Bugs erhalten eigene PRs, und jede Runde protokolliert eine Zeile über `/show-me-your-work`. Der Agent stoppt nur bei unumkehrbaren Aktionen, Produktentscheidungen oder echten Sackgassen.

## Parallele Batch-Auslieferung: `autopilot-full` und `autopilot-stack`

Wenn eine Warteschlange aus PRs vorliegt, die mehrere Agenten parallel abarbeiten sollen, wähle je nach Auto-Merge- und Stacking-Rechten zwischen zwei Modi:

- **`autopilot-full` (parallele Auslieferung mit Auto-Merge für freigegebene Warteschlangen-Einträge)**: Ein Koordinator weist pro PR genau einen Owner zu, jeweils direkt vom Trunk abgezweigt (kein Stacking). Nachdem ein Owner `/deslop` und `/no-comments` ausgeführt und auf den neuesten Trunk rebased hat, führt ein unabhängiges `/swarm`-Verifikationsteam, das den Code nicht geschrieben hat, Live-Prüfungen und Audits durch. Der Koordinator fragt stündlich per `/loop 1h` ab, ersetzt blockierte Worker anhand realer Push- oder Log-Seiteneffekte, meldet Änderungen über `/ketchup` (oder bleibt still, wenn sich nichts geändert hat) und friert alles sofort nur lesend ein, sobald du Stopp sagst. Freigegebene PRs der Warteschlange werden automatisch gemergt, sobald die neuesten Trunk-Commits als sicher bestätigt sind.
- **`autopilot-stack` (gestackte PRs erlaubt, alle stoppen vor dem manuellen Merge)**: Verifikation und `/loop`-Polling folgen denselben Regeln mit zwei Unterschieden. Erstens wird niemals automatisch gemergt; jeder verifizierte, grüne PR wartet auf seinem Commit auf deine Entscheidung. Zweitens dürfen abhängige PRs gestackt werden; aktualisiert sich ein unterer PR, werden obere PRs automatisch rebased und nutzen frühere Nachweise weiter, sofern ihre `git patch-id` unverändert bleibt.

## Eigene Workflows ohne passendes Playbook: `/figure-it-out`

Für modulübergreifende Migrationen oder umfangreiche Arbeiten, die du nach deiner Rückkehr auditieren möchtest und für die kein Standard-Playbook passt, starte `/figure-it-out`, damit der Agent den Workflow entwirft, bevor er Code anfasst.

```text
/figure-it-out Migriere die Auth-Middleware von Legacy-Sessions auf zustandslose Tokens, ohne die Anmeldung auf Desktop oder Mobilgeräten zu unterbrechen, und hinterlasse einen auditierbaren Entscheidungsverlauf.
```

**Was du als Nächstes siehst**:

1. **Umfang abstecken und nach Risiko ordnen (Phasen A und B)**: Der Agent schätzt den Aufwand, formuliert ein falsifizierbares Abschlussprädikat, zerlegt unabhängige Einheiten mit dem höchsten unbekannten Risiko zuerst, baut Harness und Ausgangsbasis vor den Änderungen auf und führt `/architect` nur an unumkehrbaren Weggabelungen aus. Mehrstündige Läufe zeigen vor dem Start die Phasenliste.
2. **Nachweisschleife und Audit-Spur (Phasen C bis E)**: Jede Einheit vergleicht reale Artefakte mit der Ausgangsbasis für ein Urteil `VERIFIED`, `NOT VERIFIED` oder `INCONCLUSIVE` (fehlende Nachweise zählen nie als bestanden), protokolliert jeden Schritt über `/show-me-your-work` und gießt wiederkehrende Erkenntnisse am Ende in Skripte oder Prüfungen.

## Sauber pausieren und Branches übernehmen: `pause-safely` und `session-pickup`

### Sauber pausieren mit `pause-safely`

Dieses Playbook läuft nur, wenn du ausdrücklich um eine Pause bittest (es löst niemals von selbst aus, wenn du dem Agenten gesagt hast, er solle weitermachen). Der Agent beendet die Arbeit oder setzt auf eine saubere atomare Grenze zurück, bricht verschachtelte Subagenten ab und öffnet oder pusht niemals ungefragt einen PR. Er sichert Arbeitsbereichs-Änderungen in einem klaren `wip:`-Commit (mit Vermerk eines defekten Baums in Zeile eins, falls nötig) und schreibt Absicht, verifizierten Fortschritt, nächste Schritte sowie zentrale Dateien in eine Wiederaufnahme-Notiz außerhalb des Chats (etwa `/tmp/auth-migration-resume.md`), wobei ein bestehendes `/show-me-your-work`-Protokoll verlinkt statt dupliziert wird.

### Einen früheren Branch wiederaufnehmen mit `session-pickup`

Wenn du eine neue Sitzung startest oder einen unfertigen Branch übernimmst, setze direkt mit `session-pickup` fort:

```text
/poteto-mode Übernimm den Branch feat/token-migration anhand der Wiederaufnahme-Notiz /tmp/auth-migration-resume.md gemäß session-pickup und schließe die verbleibende Migration ab.
```

**Was du als Nächstes siehst**:

1. **Nur arbeitsbereichsbezogene Historie lesen**: Der Agent inspiziert ausschließlich `agent-transcripts/` des aktuellen Arbeitsbereichs, Cloud-Sitzungslinks oder gepushte Branch-Aufzeichnungen und nutzt einen Subagenten, um lange Logs zu komprimieren.
2. **Genau am Wiederaufnahmepunkt anknüpfen**: Er vergleicht `git log` und `git diff`, um abgeschlossene Arbeit von offenen Schritten zu trennen, behandelt den bisherigen Entscheidungsverlauf als maßgeblich, statt fertige Arbeit neu zu machen, und prüft übernommene Aussagen dennoch anhand realer Artefakte, bevor er Abschluss meldet.

## Schnell aufholen und Entscheidungen bei Rückkehr auditieren

Nach einem Nachtlauf oder beim Zurückkehren zu einem älteren Thread kopiere diese vier Befehle und führe sie direkt aus:

```text
/ketchup
```

```text
/ketchup-video
```

```text
/show-me-your-work Prüfe decisions.tsv gegen das Transkript dieser Sitzung, führe anschließend ein modellübergreifendes Subagenten-Review aus und gib den Abschnitt Attention aus.
```

```text
/recall Bring mich auf den Stand der Arbeiten der letzten Woche zu Bestellexport und Retry-Queue, prüfe den aktuellen Git- und PR-Status und gib mir genau einen empfohlenen nächsten Schritt.
```

| Werkzeug | Wann einsetzen | Kernausgabe und Verhalten |
| --- | --- | --- |
| `/ketchup` | Rückkehr nach einer Abwesenheit, um Entscheidungen zu treffen | Nur lesende Zusammenfassung von allem seit deiner letzten Nachricht, visuelle Elemente zuerst, unter 100 Wörtern Fließtext, plus jeder auf dich wartende Punkt mit Nachweis, Risiko und Empfehlung. |
| `/ketchup-video` | Größere Batches, die sich leichter ansehen als lesen lassen | Dasselbe Zeitfenster wie `/ketchup`, gerendert als kurzes, stummes Folienvideo im Querformat mit Untertiteln (etwa `.mp4`) und den offenen Handlungspunkten als Text darunter. |
| `/show-me-your-work` | Protokollieren und Auditieren von Entscheidungen über Nacht | Nur anfügend geführte `decisions.tsv` (Zeitstempel, Phase, Entscheidung, Begründung, Nachweis-Zeiger, Ergebnis), in der Fehler durch neue Zeilen abgelöst werden; auditiert sich selbst gegen das Transkript und führt ein anbieterübergreifendes Modell-Review für den Abschnitt `Attention` aus. |
| `/recall` | Chat-übergreifenden Kontext vor dem Start wiederherstellen | Durchsucht aktuelle Arbeitsbereichs-Chats parallel zu Git, Issues und Fehlerhistorie, prüft den Live-Status und liefert eine Kurzübersicht, getaggte Threads sowie einen nächsten Schritt. |

## Wie es weitergeht

- Zurück zu PR-Erstellung, Babysitting und gestacktem Mergen: [PRs ausliefern, CI betreuen und sicher mergen](./11-pr-shipping-and-babysit.md)
- Erkenntnisse aus Nachtläufen in Repository-Leitplanken und persönliche Skills überführen: [Teamstandards und eigene Skills](./13-team-standards-and-custom-skills.md)
- Verstehen, warum beständiges Wissen in der Codebasis liegt, und die vier Stufen zur sicheren Automatisierung kennenlernen: [Architektur, Adapter und sichere Automatisierung](../explanation/02-architecture-and-safe-automation.md)
