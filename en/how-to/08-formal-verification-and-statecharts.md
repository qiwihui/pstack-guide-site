---
title: "Catch concurrency and state machine bugs with formal verification and statecharts"
lang: "en"
version: "pstack v0.15.51"
part: "Part II · Daily Engineering & Verification Workflows"
chapter: "11"
canonical_html: "https://pstack.qiwihui.com/en/how-to/08-formal-verification-and-statecharts.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/08-formal-verification-and-statecharts.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Catch concurrency and state machine bugs with formal verification and statecharts

Unit tests and live verification cover the paths you actively drive. Concurrency bugs such as two requests deducting the same item's inventory into negative stock, or a job lease expiring mid-write, rarely reproduce reliably in routine tests.

Before adding locks or modeling a lock protocol, apply `separate-before-serializing-shared-state`: ask whether concurrent actors truly need to mutate the same file, key, or state object. When actors are publishing independent facts, give each one its own file, key, or directory and merge on read to eliminate shared mutation first. Only when one shared write target is a true invariant (such as non-negative stock or never running one job twice concurrently) should you serialize structurally with a lock, single writer, or compare-and-swap, then back it with formal verification over every interleaving within bounds.

In `pstack`, three commands form one loop: `/create-formal-verification-skill` creates the verification asset, `/maintain-formal-verification-skill` keeps models synced as code evolves, and `/statechart` turns TLA+ models into business-readable statecharts and visualizes Lean 4 proofs natively.

## Scenario 1: Create formal verification for critical invariants (`/create-formal-verification-skill`)

For high-stakes logic that unit tests rarely reach, such as locks, lease renewals, retry idempotency, or stateful workflows, pass the area to `/create-formal-verification-skill` to generate a repeatable project-level verification skill.

```text
/create-formal-verification-skill The repository's stock reservation and timeout release logic can oversell when concurrent orders and cancellations fire at the same time. Build formal verification for this code and verify whether the invariant "reserved stock plus remaining stock always equals total stock" holds.
```

**What you will see next**:

1. **Pick the right tool for the property.** The agent targets the strongest business guarantee in the code rather than an easy edge function. For concurrent event ordering, it defaults to **TLA+** model checking. For properties over inputs or data structures in code itself, it prefers a code-level verifier for that language, or falls back to generative input testing against real code and explains why.
2. **Produce a repo-local skill tied to source.** It generates a dedicated skill (for example `/verify-stock`) where every atomic model step maps to real functions and file paths, recording verification bounds, assumptions, and the `sync commit` where the model last matched code.
3. **Break the code on purpose to prove the check catches bugs.** Before handing off, the agent runs the new skill once, temporarily breaks a line of local code (such as removing a lock or swapping deduction order), confirms the check catches it, and reverts the scratch edit. If current code already violates the invariant, it outputs the counterexample step by step in code terms without weakening rules or editing product code.

## Scenario 2: Keep models synced after refactors (`/maintain-formal-verification-skill`)

The biggest risk in formal verification is not a red run, but a stale model passing silently after business code moved on. After major merges or refactors in core stateful code, run `/maintain-formal-verification-skill` to realign verification with current code.

```text
/maintain-formal-verification-skill We just merged the refactor PR for order timeout closure. Check whether the stock and order formal verification still matches the current code, and tell apart a stale model from a new bug.
```

**What you will see next**:

1. **Respect boundaries, run first, then diff.** The agent edits only models, helper scripts, and the verification skill itself, never product code. It runs existing checks as-is, then inspects every source change from `sync commit` forward, including renamed or split functions and new write paths to the same state.
2. **Update models and re-verify with fault injection.** After syncing the model to match new code and getting a pass, the agent injects a temporary fault again to confirm the updated check still catches regressions.
3. **Deliver one of four explicit verdicts.** Each check returns `in sync` (still matches), `updated` (synced to new code and verified), `bug` (model matches current code, but code breaks the invariant, with counterexample steps and introducing commit), or `blocked` (exact blocker). Verification updates land in their own separate change.

## Scenario 3: Turn TLA+ models into business-readable statecharts (`/statechart`)

Plain-text counterexamples convince engineers, but product managers and designers need to see behavior in their own terms. `/statechart` runs `TLC` in a temporary folder outside the repo (auto-installing `TLC` and Java via `mise` on first run), translates internal fields via a `--view` module into plain business language, and outputs a color-coded Mermaid statechart.

```text
/statechart Generate a statechart for the refund approval and payout TLA+ model. Replace variable names with plain business terms, show review and payout as two parallel regions, highlight the shortest path that breaks "a refunded order cannot be paid out again", and replay it against the real code.
```

**What you will see next**:

1. **Choose the right chart shape and keep it readable.** The view module selects a flat chart, nested parent-child chart, or parallel-region chart automatically from `state()`, merging equivalent intermediate states and outcomes to stay near 20 arrows or fewer. Above 500 states, when a rule breaks, it plots only the shortest violation path so the chart stays legible.
2. **Highlight failing nodes clearly.** Nodes marked `breaks` violate a rule in every underlying model state, `mayBreak` means only some underlying states fail, and `bugPath` traces the shortest path to failure. Avoid merging healthy and failing states under one label so `breaks` does not degrade into `mayBreak`.
3. **Replay counterexamples against real code.** For every flagged bug path, the agent replays each step in tests or a local environment. If real code cannot reach that path, it treats the model as wrong first and notes every external detail the model omitted.

## Scenario 4: Visualize Lean 4 proofs natively (`v0.15.50`)

Starting in `v0.15.50`, `/statechart` includes native Lean 4 proof compilation for `.lean` files pinned to Lean `v4.34.1` or standalone `.lean` files, so you never have to rewrite proofs into TLA+ by hand.

```text
/statechart Analyze theorem refund_preserves_balance in refund_proof.lean. Turn its lemma dependency graph and proof tree into plain-English charts, and check for any sorry, unchecked native code, or custom axioms.
```

**What you will see next**:

1. **Isolated build and plain-English lemma graph first.** For Lake packages, the agent copies the package to a temporary folder outside your checkout before running so `.lake/` never pollutes the repo. One run generates `lemmas.mmd` (the lemma dependency graph shown first, with thick edges tracing unproven paths), an optional drill-down proof tree `proof.mmd` (hiding raw tactics unless `--tactics` is passed), and a full audit report in `report.md`.
2. **Compiler-enforced soundness rules.** A `--view` module can translate names or hide clean supporting lemmas, but the compiler forbids hiding the target theorem, any node with `sorry` or a failing step, unchecked native code (such as `native_decide`), or any custom axiom, and never lets a view turn an unproven branch green.

For full `--view` export signatures, arrow-hiding rules past 20 transitions, Pele SVG render limits and dark-mode styling, and the complete Lean 4 exit-code reference, see [Specialized reference and glossary](../reference/04-specialized-reference-and-glossary.md).

## Common mistakes and quick corrections

| What you see | What went wrong | Reply with this message |
| --- | --- | --- |
| The agent declares the code concurrency-bug-free after the model passes | Formal verification holds only within stated bounds and assumptions, not across the entire system | `List the bounds, assumptions, and uncovered code paths for this verification.` |
| After a counterexample appears, the agent proposes loosening the invariant or filtering cases | Weakening the rule hides a real defect instead of exposing it | `Do not weaken invariants or edit business code. List the full counterexample steps in code terms.` |
| After stateful logic is refactored, the old verification still passes instantly | The model drifted from current code and misses new write paths | `Run /maintain-formal-verification-skill to audit every change since the last sync commit and re-run fault injection.` |
| Multiple actors write one state file and the agent jumps straight into a complex lock | Skipped `separate-before-serializing-shared-state` before checking if sharing can be eliminated | `First check whether each actor can write its own file or key and merge on read; design and verify a lock only if one shared writer is a real invariant.` |

## Where to go next

- To establish live-app driving and evidence checks for everyday changes first, return to [Build repeatable runtime verification skills for your project](07-build-runtime-verification.md).
- To parallelize complex implementation work and run adversarial multi-model reviews, continue to [Parallel work, solution races, and adversarial review](09-parallel-work-and-code-review.md).
- For exact `/statechart` view signatures, Pele rendering parameters, and Lean 4 exit codes, consult [Specialized reference and glossary](../reference/04-specialized-reference-and-glossary.md).
