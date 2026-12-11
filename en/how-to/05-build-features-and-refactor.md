---
title: "Build features and refactor safely with /poteto-mode"
lang: "en"
version: "pstack v0.15.51"
part: "Part II · Daily Engineering & Verification Workflows"
chapter: "08"
canonical_html: "https://pstack.qiwihui.com/en/how-to/05-build-features-and-refactor.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/05-build-features-and-refactor.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Build features and refactor safely with `/poteto-mode`

When you ask an AI directly to add a feature or clean up old code, it often writes logic before settling data structures and module boundaries. New features end up held together by boolean flags, and refactors quietly alter existing behavior or leave compatibility shims behind.

If requirements are still fuzzy or you need a caller README, upfront `/architect` boundaries, or a throwaway prototype, finish [Lock down contracts, architecture, and prototypes before coding](03-design-contracts-and-prototypes.md) first. Once the design has settled, this guide covers the three core implementation playbooks in `/poteto-mode`: `feature`, `refactoring`, and `visual-parity`.

## Scenario 1: Build a new feature (`feature`)

When building a feature, the lead agent handles design and verification while subagents write code. The key concept is **data shape**: encoding business state in clear structures rather than ad hoc conditionals. Use explicit state machines instead of scattered booleans, config tables or registries instead of long `if/else` chains, and typed models instead of guessing field formats at every call site. When touching `.ts` or `.tsx` files, name `/typescript-best-practices` in your prompt to load the TypeScript rules explicitly.

```text
/poteto-mode Add coupon stacking rules to the e-commerce checkout endpoint: allow one platform coupon and one store coupon, exclude marked promotional items, and keep non-coupon responses byte-identical. Confirm the data shape and module boundaries first, then implement and verify against the local endpoint.
```

**What you will see next**:

1. **Confirm boundaries and throughput checkpoints first.** The agent traces affected subsystems (invoking `/architect` automatically for boundary-crossing work to lock the data shape) and lists four parallelization checkpoints: blocking prerequisites, non-conflicting files or layers, how shared mutable state is split, and the smallest safe slice.
2. **Delegate isolated implementation to subagents.** The lead hands subagents exact file paths, the chosen data shape, and acceptance checks. When multiple solid implementations compete, it compares them through `/arena` and merges the strongest parts.
3. **Verify live and clean before committing.** After implementation, it verifies behavior against the real endpoint or UI, strips dead code and narrating comments before committing (you can also run `/no-comments` to hand comments to an independent reviewer), and organizes the diff into small commits that each build and verify cleanly.

## Scenario 2: Structural refactoring without changing behavior (`refactoring`)

Refactoring changes code structure only, never external behavior. If cleanup uncovers a missing feature or a real bug, split that out into a separate task and land the structural cleanup first. Use `/figure-it-out` for repo-wide restructuring, and the `refactoring` playbook for focused daily refactoring.

Two yardsticks govern this workflow. A **characterization pin** locks current real behavior with characterization tests, output snapshots, or equivalence scripts before touching structure; compilation and static lint alone do not count. **Reader load** measures how many branches, jumps, and hidden conditions someone must hold in mind while reading the code. Lowering reader load is the only measure of a successful refactor.

```text
/poteto-mode The notification sender mixes email, SMS, and in-app message logic in one 400-line function and is hard to maintain. Split it into separate channels without changing any sending behavior: add characterization tests first, remove unused code before rearranging structure, migrate all callers and delete the old interface in one wave, and prove outputs match before and after.
```

**What you will see next**:

1. **Pin the baseline, then apply `subtract-before-you-add`.** The agent traces all callers and locks a characterization baseline. Before introducing new structure, it deletes dead code, inlines single-use thin wrappers, and removes speculative guards so the new shape builds on a simpler base.
2. **Cut over cleanly with `migrate-callers-then-delete-legacy-apis`.** When reshaping an internal interface, it migrates every caller to the new API in the same wave, updates tests to assert the new contract, deletes the old interface and obsolete internal-detail tests instead of keeping compatibility shims, and sweeps strings and comments for stale names.
3. **Converge with `outcome-oriented-execution` and prove equivalence.** During planned rewrites with clear phase boundaries, the agent optimizes for a clean, verifiable end state rather than writing throwaway compatibility glue for intermediate steps (allowing scoped, reversible temporary breakage inside declared boundaries while keeping high-signal checks on touched areas and running full static and runtime verification at completion). Its final reply documents what changed structurally, what guards the baseline, and how reader load dropped, reverting any change that fails to reduce reader load.

## Scenario 3: Pixel-accurate UI migration (`visual-parity`)

When migrating an old component library to a new styling system or rebuilding frontend pages, eye checks easily miss a 1-pixel margin or state mismatch. `visual-parity` uses image diff as its sole acceptance bar and forbids altering reference screenshots or test harnesses just to make checks pass.

```text
/poteto-mode Migrate the legacy modal and pagination components to the new design token system. Capture and lock visual baseline screenshots for every interactive state first, migrate shared primitives before clearing one component at a time, and iterate with image diff until pixel difference reaches zero.
```

**What you will see next**:

1. **Lock baselines first.** The agent captures baseline screenshots across every interactive state of the old components as a blocking prerequisite and never alters baselines or test scripts during migration. If a baseline itself looks wrong, it stops and asks you to confirm.
2. **Migrate shared primitives first, then clear one component at a time.** Shared primitives migrate first, followed by single components (using parallel worktrees when independent) iterated with `/loop` until image diff hits zero.

## Common drift and quick corrections

| What you see | What went wrong | Reply with this message |
| --- | --- | --- |
| The agent starts broad cross-file feature edits without defining interfaces | It skipped boundary design and jumped into coding | `Stop writing implementation code. Run /architect first to settle the data shape and module boundaries.` |
| The agent starts splitting code before adding behavior tests | It lacks a characterization pin and relied only on build or lint | `Restore the structure first. Follow the refactoring playbook to add characterization tests before splitting.` |
| Refactored code keeps forwarding wrappers and compatibility flags | It violated `migrate-callers-then-delete-legacy-apis` | `Delete the compatibility shims and old paths. Migrate every caller to the new interface in one wave and remove obsolete tests.` |
| The agent edits reference screenshots or loosens diff thresholds to pass | It compromised the sole acceptance bar in `visual-parity` | `Restore the original baseline screenshots and test harness, then fix the real styling mismatch until image diff reaches zero.` |

## Where to go next

- If the change spans modules or open design questions remain, return to [Lock down contracts, architecture, and prototypes before coding](03-design-contracts-and-prototypes.md).
- To verify new features and refactors against your live app automatically, continue to [Build repeatable runtime verification skills for your project](07-build-runtime-verification.md).
- To split independent modules across parallel workers and run adversarial reviews before shipping, read [Parallel work, solution races, and adversarial review](09-parallel-work-and-code-review.md).
