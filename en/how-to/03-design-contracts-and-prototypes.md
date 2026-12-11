---
title: "Lock down contracts, architecture, and prototypes before coding"
lang: "en"
version: "pstack v0.15.51"
part: "Part II · Daily Engineering & Verification Workflows"
chapter: "06"
canonical_html: "https://pstack.qiwihui.com/en/how-to/03-design-contracts-and-prototypes.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/03-design-contracts-and-prototypes.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Lock down contracts, architecture, and prototypes before coding

When designing a new module or cross-boundary change, teams usually fall into one of two traps: accepting the first structure the agent invents, or polishing a text-only proposal untouched by runnable code.

`pstack` turns design into code-backed decisions in a clear order. Start with a caller-facing README to lock the contract, use `/architect` to settle module boundaries and data shapes, test open questions with throwaway `prototype` variants in a scratch folder, stress-test runnable code with `/interrogate`, and only then break the work into a verifiable rollout plan. If your initial requirements are still fuzzy, use `/in-your-own-words` and `/sharpen` from [Frame prompts and steer work](01-frame-prompts-and-steer.md) before starting the steps below.

This guide walks through the full pre-coding loop using `webhook-guard`, a shared internal package for webhook signature verification and idempotent deduplication.

## Write the caller README first to lock the contract

When building a library for teammates or other services, hold off on creating source directories. Follow the `experience-first` principle (treat the colleague calling your package as the end user, and prefer fewer polished interfaces over many rough options) by writing a caller-focused README or tutorial first. If the package replaces a legacy pattern, pair it with `/teach` to explain why the new API is better. When document structure matters, add `/technical-writing` so the tutorial stays clean and does not drift into sprawling background notes.

```text
/poteto-mode We want to extract a shared package named webhook-guard for internal services to verify request signatures and deduplicate retries. First, write a caller-focused README tutorial following /technical-writing as the target contract, covering installation, setup, verification middleware usage, and error conventions. Then use /teach to explain why this beats hand-rolled verification in each service. Do not write implementation code yet.
```

**What you will see next**:

1. The agent keeps business source directories untouched and produces only the caller-facing README.
2. The doc defines exact imports, config options, error codes, and minimal usage snippets, serving as the single target for every later architecture, prototype, and verification check.

Once the draft contract exists, if edge cases like raw-body mutation, replay windows, or key rotation still feel underspecified, run a quick pass of `/in-your-own-words` and `/sharpen` from [Frame prompts and steer work](01-frame-prompts-and-steer.md) before proceeding.

## Set interface shapes and state ownership with `/architect`

Whenever a change crosses files or modules, run `/architect` before writing production code. It puts two core design principles into practice: `model-the-domain` encodes rules in typed structures, state machines, or registries so invalid states cannot be represented instead of scattering booleans and `if/else` chains; `redesign-from-first-principles` integrates new requirements cleanly instead of bolting extra flags onto an aging interface, asking what you would build from scratch and migrating incrementally.

```text
/architect Based on the webhook-guard README contract above, design the internal module boundaries and data shapes for signature checks and idempotency state. Trace the existing services that will adopt it, propose two competing interface and ownership designs with tradeoffs, and do not write production code yet.
```

**What you will see next**:

1. The agent traces every service, middleware chain, and storage dependency that will integrate the package.
2. It lays out types, function signatures, and module responsibilities for two candidate shapes, picking the one where each piece of state has one owner, each task has one clear path, and callers need to know the least. For large or contested designs, it automatically escalates to `/arena` to compare multiple proposals and synthesize the strongest parts via cross-review.

## Explore options with throwaway prototypes (`prototype`)

When you face a novel UI interaction, framework hook order, or algorithmic choice with no codebase precedent, apply `exhaust-the-design-space`: stop debating in prose and run the `prototype` playbook in a scratch directory to build 2 to 3 switchable lightweight variants side by side. This is the only stage where you skip code cleanliness and test gates. The goal is to settle design questions with observed evidence at minimal cost, discard the prototype, and build the real feature cleanly afterward.

```text
/poteto-mode Build a throwaway prototype for webhook-guard integration in a temporary directory comparing two Express options: a route-level raw-body middleware versus a global custom body parser. Measure signature verification behavior and replay-window edge cases for both, show observed output, and recommend one. Do not touch project source files.
```

**What you will see next**:

1. The agent builds lightweight switchable variants inside a separate temporary folder without production scaffolding or abstraction layers.
2. It exercises each variant live (taking screenshots for UI options, or running real requests and edge cases for backend options), compares tradeoffs from observed data, reports the temporary path, and states explicitly that the prototype is disposable and must not ship.

## Stress-test with `/interrogate` and lock the plan

Never spend `/interrogate` on a text-only design doc. Its rule is that only defects proven by failing output against real code survive. Without runnable code, adversaries cannot verify findings and end up inventing hypothetical risks. Run `/interrogate` once your runnable prototype or branch diff exists:

```text
/interrogate Run a skeptical review of the current webhook-guard prototype and contract. Keep only edge-case defects reproducible with real commands that actually break the README contract, and ignore style or naming nitpicks.
```

Once the contract, architecture, and edge cases have converged, ask `/poteto-mode` to lock the finalized design into an actionable rollout checklist. For work spanning multiple PRs, it automatically routes to the `multi-phase-plan` playbook:

```text
/poteto-mode The design is settled. Split the webhook-guard rollout into small, independently verifiable PRs. Every step must map to concrete README usage and include an executable runtime acceptance command, not just "pass unit tests". Do not start coding yet.
```

**What you will see next**:

1. `/interrogate` puts multiple configured models to work as adversaries trying to break the prototype, splitting its report into `Findings` (only reliable, command-reproduced bugs that violate intent) and `Dropped` (filtered guesses with reasons, which you can inspect and override).
2. The rollout plan lists ordering, dependencies, touched files, and runtime acceptance checks without editing production code early. Execution begins only when you explicitly tell the agent to proceed.

## Common drift and quick corrections

| What you see | What went wrong | Reply with this message |
| --- | --- | --- |
| The agent starts writing production files before the README and boundaries settle | Skipped contract and architecture locking and froze internals too early | `Stop writing production code. Align the caller README contract and compare two /architect shapes first.` |
| The agent runs `/interrogate` on a text-only proposal before prototyping | No runnable code exists for adversarial command verification | `Build a minimal runnable prototype in a temporary directory first, then run /interrogate against real run results.` |
| The agent copies `prototype` temp code directly into production folders | Mixed throwaway decision code with production standards | `That prototype is only for picking a direction. Keep the findings and reimplement cleanly in production folders under the feature playbook.` |
| Split plan tasks say only "implement module and pass unit tests" | Acceptance criteria are vague and detached from the README contract | `Map every task to a real caller scenario in the README and add an executable runtime acceptance command.` |

## Where to go next

- To tighten a vague idea and surface hidden constraints before writing a contract, return to [Frame prompts and steer work](01-frame-prompts-and-steer.md).
- Once the design is settled and you are ready to implement or refactor cleanly, continue to [Build features and refactor safely with `/poteto-mode`](05-build-features-and-refactor.md).
- To fan out competing solutions, parallel slices, or adversarial reviews at larger scale, read [Parallel work, solution races, and adversarial review](09-parallel-work-and-code-review.md).
