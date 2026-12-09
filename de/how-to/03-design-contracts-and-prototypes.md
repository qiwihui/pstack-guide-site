---
title: "Verträge, Architektur und Prototypen vor dem Programmieren festzurren"
lang: "de"
version: "pstack v0.15.51"
part: "Teil II · Entwicklungsalltag & Verifikation"
chapter: "06"
canonical_html: "https://pstack.qiwihui.com/de/how-to/03-design-contracts-and-prototypes.html"
markdown_url: "https://pstack.qiwihui.com/de/how-to/03-design-contracts-and-prototypes.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/de/llms.txt"
---

# Verträge, Architektur und Prototypen vor dem Programmieren festzurren

Beim Entwurf eines neuen Moduls oder einer modulübergreifenden Änderung tappen Teams meist in eine von zwei Fallen: Sie übernehmen die erste Struktur, die der Agent erfindet, oder sie feilen an einem reinen Textvorschlag ohne Berührung zu ausführbarem Code.

`pstack` verwandelt Design in codegestützte Entscheidungen in einer klaren Reihenfolge. Beginne mit einem README aus Aufrufersicht, um den Vertrag festzuzurren, kläre mit `/architect` Modulgrenzen und Datenstrukturen, prüfe offene Fragen mit Wegwerf-`prototype`-Varianten in einem temporären Verzeichnis, teste den lauffähigen Code mit `/interrogate` unter Stress und zerlege die Arbeit erst danach in einen verifizierbaren Rollout-Plan. Wenn deine anfänglichen Anforderungen noch unscharf sind, nutze vor den folgenden Schritten `/in-your-own-words` und `/sharpen` aus [Prompts formulieren und Arbeit steuern](01-frame-prompts-and-steer.md).

Dieser Leitfaden führt durch die gesamte Vorab-Schleife anhand von `webhook-guard`, einem gemeinsamen internen Paket zur Prüfung von Webhook-Signaturen und zur idempotenten Deduplizierung.

## Zuerst das Aufrufer-README schreiben, um den Vertrag festzuzurren

Wenn du eine Bibliothek für Teammitglieder oder andere Services baust, lege noch keine Quellcode-Verzeichnisse an. Folge dem Prinzip `experience-first` (behandele die Kolleginnen und Kollegen, die dein Paket aufrufen, als Endnutzende und bevorzuge wenige ausgereifte Schnittstellen gegenüber vielen rohen Optionen), indem du zuerst ein aufruferzentriertes README oder Tutorial schreibst. Wenn das Paket ein Legacy-Muster ablöst, kombiniere es mit `/teach`, um zu erklären, warum die neue API besser ist. Wenn die Dokumentstruktur wichtig ist, ergänze `/technical-writing`, damit das Tutorial klar bleibt und nicht in ausufernde Hintergrundnotizen abdriftet.

```text
/poteto-mode Wir wollen ein gemeinsames Paket namens webhook-guard für interne Services extrahieren, das Request-Signaturen prüft und Retries dedupliziert. Schreibe zuerst ein aufruferzentriertes README-Tutorial nach /technical-writing als Zielvertrag, inklusive Installation, Setup, Nutzung der Prüf-Middleware und Fehlerkonventionen. Nutze danach /teach, um zu erklären, warum das besser ist als selbst gebaute Prüfungen in jedem Service. Schreibe noch keinen Implementierungscode.
```

**Was als Nächstes passiert**:

1. Der Agent lässt geschäftliche Quellcode-Verzeichnisse unberührt und erstellt ausschließlich das README aus Aufrufersicht.
2. Das Dokument legt exakte Imports, Konfigurationsoptionen, Fehlercodes und minimale Nutzungsbeispiele fest und dient als einheitliche Zielvorgabe für jede spätere Architektur-, Prototyp- und Verifikationsprüfung.

Sobald der Vertragsentwurf steht, kannst du bei noch unscharfen Randfällen wie Raw-Body-Mutationen, Replay-Zeitfenstern oder Key-Rotation vor dem nächsten Schritt kurz `/in-your-own-words` und `/sharpen` aus [Prompts formulieren und Arbeit steuern](01-frame-prompts-and-steer.md) durchlaufen lassen.

## Schnittstellenformen und State-Ownership mit `/architect` festlegen

Immer wenn eine Änderung mehrere Dateien oder Module betrifft, führe `/architect` aus, bevor Produktionscode entsteht. Es setzt zwei zentrale Designprinzipien um: `model-the-domain` kodiert Regeln in typisierten Strukturen, Zustandsautomaten oder Registries, sodass ungültige Zustände gar nicht darstellbar sind, statt Booleans und `if/else`-Ketten zu verstreuen; `redesign-from-first-principles` integriert neue Anforderungen sauber, statt zusätzliche Flags an eine alternde Schnittstelle anzuflanschen, indem gefragt wird, was man von Grund auf neu bauen würde, und schrittweise dorthin migriert wird.

```text
/architect Entwirf auf Basis des obigen webhook-guard-README-Vertrags die internen Modulgrenzen und Datenstrukturen für Signaturprüfungen und Idempotenz-Zustand. Verfolge die bestehenden Services, die das Paket übernehmen werden, schlage zwei konkurrierende Schnittstellen- und Ownership-Entwürfe mit Trade-offs vor und schreibe noch keinen Produktionscode.
```

**Was als Nächstes passiert**:

1. Der Agent verfolgt jeden Service, jede Middleware-Kette und jede Speicherabhängigkeit, die das Paket integrieren wird.
2. Er legt Typen, Funktionssignaturen und Modulverantwortlichkeiten für zwei Kandidatenformen dar und wählt diejenige, bei der jedes Stück Zustand genau einen Eigentümer hat, jede Aufgabe einen klaren Pfad besitzt und Aufrufende möglichst wenig wissen müssen. Bei großen oder umstrittenen Entwürfen eskaliert er automatisch zu `/arena`, um mehrere Vorschläge zu vergleichen und die stärksten Teile per Cross-Review zusammenzuführen.

## Optionen mit Wegwerf-Prototypen ausloten (`prototype`)

Wenn du vor einer neuartigen UI-Interaktion, einer Framework-Hook-Reihenfolge oder einer algorithmischen Wahl ohne Vorbild in der Codebasis stehst, wende `exhaust-the-design-space` an: Beende Debatten in Prosa und starte das Playbook `prototype` in einem temporären Verzeichnis, um 2 bis 3 umschaltbare schlanke Varianten nebeneinander zu bauen. Dies ist die einzige Phase, in der du Code-Sauberkeit und Test-Gates überspringst. Ziel ist es, Designfragen bei minimalen Kosten mit beobachteten Belegen zu entscheiden, den Prototypen wegzuwerfen und das eigentliche Feature danach sauber zu bauen.

```text
/poteto-mode Baue einen Wegwerf-Prototyp für die Integration von webhook-guard in einem temporären Verzeichnis, der zwei Express-Optionen vergleicht: eine routenbezogene Raw-Body-Middleware gegenüber einem globalen eigenen Body-Parser. Miss bei beiden das Verhalten bei der Signaturprüfung und bei Replay-Window-Randfällen, zeige beobachtete Ausgaben und empfiehl eine Variante. Verändere keine Projekt-Quelldateien.
```

**Was als Nächstes passiert**:

1. Der Agent baut schlanke, umschaltbare Varianten in einem separaten temporären Ordner ohne Produktionsgerüst oder Abstraktionsschichten.
2. Er testet jede Variante live (mit Screenshots für UI-Optionen oder echten Requests und Randfällen für Backend-Optionen), vergleicht Trade-offs anhand beobachteter Daten, nennt den temporären Pfad und stellt ausdrücklich klar, dass der Prototyp ein Wegwerfartefakt ist und nicht ausgeliefert werden darf.

## Mit `/interrogate` unter Stress testen und den Plan festzurren

Verschwende `/interrogate` niemals auf ein reines Text-Designdokument. Seine Regel lautet, dass nur Defekte überleben, die durch fehlschlagende Ausgaben gegen echten Code bewiesen sind. Ohne lauffähigen Code können Gegenspieler Befunde nicht verifizieren und erfinden stattdessen hypothetische Risiken. Starte `/interrogate`, sobald dein lauffähiger Prototyp oder Branch-Diff vorliegt:

```text
/interrogate Führe ein skeptisches Review des aktuellen webhook-guard-Prototyps und Vertrags durch. Behalte nur Randfall-Defekte, die mit echten Befehlen reproduzierbar sind und den README-Vertrag tatsächlich brechen, und ignoriere Stil- oder Benennungsdetails.
```

Sobald Vertrag, Architektur und Randfälle konvergiert sind, bitte `/poteto-mode`, das finalisierte Design in eine umsetzbare Rollout-Checkliste zu überführen. Bei Arbeit über mehrere PRs hinweg routet es automatisch auf das Playbook `multi-phase-plan`:

```text
/poteto-mode Das Design steht fest. Teile den webhook-guard-Rollout in kleine, unabhängig verifizierbare PRs auf. Jeder Schritt muss auf eine konkrete README-Nutzung abbilden und einen ausführbaren Laufzeit-Akzeptanzbefehl enthalten, nicht nur "Unit-Tests bestehen". Beginne noch nicht mit der Implementierung.
```

**Was als Nächstes passiert**:

1. `/interrogate` lässt mehrere konfigurierte Modelle als Gegenspieler versuchen, den Prototyp zu brechen, und trennt seinen Bericht in `Findings` (nur verlässliche, per Befehl reproduzierte Bugs, die gegen die Absicht verstoßen) und `Dropped` (herausgefilterte Vermutungen mit Begründung, die du prüfen und überstimmen kannst).
2. Der Rollout-Plan listet Reihenfolge, Abhängigkeiten, berührte Dateien und Laufzeit-Akzeptanzprüfungen auf, ohne vorzeitig Produktionscode zu ändern. Die Umsetzung startet erst, wenn du dem Agenten ausdrücklich die Freigabe gibst.

## Typische Abweichungen und schnelle Korrekturen

| Was du siehst | Was schiefgelaufen ist | Antworte mit dieser Nachricht |
| --- | --- | --- |
| Der Agent beginnt vor dem Klären von README und Grenzen damit, Produktionsdateien zu schreiben | Hat Vertrags- und Architektur-Fixierung übersprungen und Interna zu früh eingefroren | `Stoppe das Schreiben von Produktionscode. Stimme zuerst den Aufrufer-README-Vertrag ab und vergleiche zwei /architect-Formen.` |
| Der Agent startet `/interrogate` auf einem reinen Textvorschlag vor dem Prototyping | Es existiert kein lauffähiger Code für eine kontradiktorische Befehlsverifikation | `Baue zuerst einen minimalen lauffähigen Prototyp in einem temporären Verzeichnis und führe /interrogate dann gegen echte Laufzeitergebnisse aus.` |
| Der Agent kopiert temporären `prototype`-Code direkt in Produktionsordner | Hat Wegwerf-Entscheidungscode mit Produktionsstandards vermischt | `Dieser Prototyp dient nur der Richtungsentscheidung. Behalte die Erkenntnisse und implementiere sauber in Produktionsordnern nach dem feature-Playbook neu.` |
| Aufgeteilte Plan-Aufgaben sagen nur "Modul implementieren und Unit-Tests bestehen" | Akzeptanzkriterien sind vage und vom README-Vertrag losgelöst | `Ordne jede Aufgabe einem echten Aufruferszenario im README zu und ergänze einen ausführbaren Laufzeit-Akzeptanzbefehl.` |

## Wie es weitergeht

- Um eine vage Idee zu schärfen und versteckte Randbedingungen vor dem Schreiben eines Vertrags aufzudecken, kehre zurück zu [Prompts formulieren und Arbeit steuern](01-frame-prompts-and-steer.md).
- Sobald das Design steht und du bereit bist, sauber zu implementieren oder zu refaktorisieren, lies weiter unter [Features bauen und sicher mit `/poteto-mode` refaktorisieren](05-build-features-and-refactor.md).
- Um konkurrierende Lösungen, parallele Arbeitspakete oder kontradiktorische Reviews im größeren Maßstab aufzufächern, lies [Parallele Arbeit, Lösungsrennen und kontradiktorisches Review](09-parallel-work-and-code-review.md).
