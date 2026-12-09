---
title: "Walk through an end-to-end feature from context to merged PR"
lang: "en"
version: "pstack v0.15.51"
part: "Part I · Getting Started & Core Mental Model"
chapter: "02"
canonical_html: "https://pstack.qiwihui.com/en/tutorials/02-end-to-end-feature-walkthrough.html"
markdown_url: "https://pstack.qiwihui.com/en/tutorials/02-end-to-end-feature-walkthrough.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Walk through an end-to-end feature from context to merged PR

After completing your first single-endpoint task, the next step is applying `pstack` to a real cross-module feature. The most common mistake on larger work is asking the AI to write code right away. Without aligned context or tested interactions, all edits pile into one huge PR that is hard to review and easy to break.

This tutorial walks through one concrete example from start to merged PR: adding an automatic escalation and reassignment rule for overdue, unacknowledged support tickets. You will run through five steps to see how `pstack`'s phases connect end to end, with links to dedicated how-to guides when you want deeper options.

## Step 1: Align context, source code, and past decisions

Before touching a cross-module feature, align four facts with the agent: what you discussed earlier, how the code runs today, why it was built that way, and whether the agent actually understands your goal.

Four read-only commands handle one job each here: `/recall` searches recent chats and lingering context; `/how` sends a read-only subagent to trace the current runtime flow and key types; `/why` inspects commit history and PR threads, separating facts from guesses; `/in-your-own-words` has the agent restate the goal plainly.

```text
/recall our ticket routing refactor discussion from last week, and combine it with this new requirement: we want to add automatic escalation and reassignment for overdue, unacknowledged tickets. First use /how to explain the current ticket state machine and dispatch pipeline. Then use /why to check why only manual reassignment exists today and whether auto-triggers were intentionally blocked. Finally, use /in-your-own-words to restate the goal as you understand it. Do not write code yet.
```

**What you will see next**:

1. The agent summarizes recent discussions, then traces the dispatch entry point to show the current runtime flow, core types, and module boundaries.
2. For historical design choices, it cites real commits or PR threads. When no reason was recorded, it states "not recorded in history" rather than inventing a backstory.
3. Finally, it restates the goal and scope in a few sentences. Confirm the summary matches your intent before moving to design.

For a deeper workflow on tracing unfamiliar code and blast radius, see [Understand unfamiliar code and trace blast radius](../how-to/02-understand-unfamiliar-code.md).

## Step 2: Explore with a throwaway prototype and settle interfaces

Do not write production code while the design is still open. Use the `prototype` playbook to build a **throwaway prototype** in a temporary directory (skip production frameworks, abstractions, and unit tests; put competing options behind one switch, collect screenshots or logs to decide, then discard it). Once you choose a direction, bring in `/architect` to settle cross-module data shapes and interfaces.

```text
/poteto-mode For the overdue escalation rule config, we have not decided between a fixed threshold table and a multi-tier ladder policy. Build a switchable throwaway prototype in a temporary directory, simulate trigger results across ticket priorities, and share screenshots for comparison. Do not edit project source code. Once we pick a direction, use /architect to design the formal data model and scheduler interface.
```

**What you will see next**:

1. The agent builds two switchable variants in an isolated temporary directory, runs realistic sample data, and shares screenshots or trigger logs while marking the prototype as decision-only and unmergeable.
2. After you pick an option, `/architect` traces affected subsystems and proposes clean data models and scheduler interfaces.

For contract-first README design, prototype tradeoffs, and `/architect` details, see [Design contracts and prototypes first](../how-to/03-design-contracts-and-prototypes.md).

## Step 3: Split into verifiable PR stages with `multi-phase-plan`

When the design is settled and the change spans more than two or three files, use the `multi-phase-plan` playbook to split the work before coding. This playbook requires settling open technical questions with prototypes first, and delivers only the plan file before stopping for your approval.

```text
/poteto-mode Break the confirmed ticket overdue escalation design into a multi-phase PR plan. Split it into small, independent, mergeable units, specify dependencies and the three verification gates for each PR, and stop for my confirmation after delivering the plan path.
```

**What you will see next**:

1. The plan opens with a change overview, merge-ordered PR numbers, and a dependency graph showing which PRs can branch in parallel, which depend on earlier PRs, and each PR's allowed file scope.
2. Each PR gets its own section with a single goal, visible outcomes, and three verification gates: unit tests (`unit`), live verification on the real UI or CLI (`live`), and performance checks with a `main` baseline and failure thresholds (`perf`). Approve the plan before implementation starts.

## Step 4: Implement in phases, clean up, and run adversarial review

After approval, execute each PR one by one with the `feature` playbook. The lead agent guards interfaces and acceptance criteria, delegates coding to subagents, gathers live runtime evidence, and organizes small commits. Run two passes before committing:

- **Strip noise**: Use `/deslop` (from the companion `cursor-team-kit` plugin; if not installed, ask directly to drop unfounded guards and unrelated edits) and `/unslop` to tighten code and prose, then `/no-comments` so an independent reviewer removes filler comments and turns real constraints into types or tests.
- **Adversarial review**: Run `/interrogate` so different models run commands against the real code to find bugs, keeping only defects proven by reproduction.

```text
/poteto-mode Execute PR-1 from the plan (escalation rule model and core scheduler). When done, verify with real scheduler commands, run /no-comments to clean up the diff, and run /interrogate focusing on duplicate triggers and concurrency edge cases. Return the changes and verification evidence.
```

**What you will see next**:

1. The agent stays inside PR-1's file scope and verification gates, attaches before-and-after output from real scheduler commands, and prepares small commits.
2. `/no-comments` removes comments that merely narrate the code and recommends turning "do not change" warnings into tests or types.
3. `/interrogate` reports real risks backed by live reproduction (plus discarded false alarms), ready for prioritized fixes.

For full multi-model review and parallel execution workflows, see [Parallel work and adversarial code review](../how-to/09-parallel-work-and-code-review.md).

## Step 5: Open the PR, babysit CI, and verify before merging

Once local live checks pass, move to delivery. `opening-a-pr` organizes commits in an isolated `worktree` (a separate Git working directory), cleans up the diff, and opens a ready-for-review PR. `babysit` works through conflicts, review threads, and CI in order until merge-ready (without rebasing, force-pushing, or clicking merge on its own). For a PR stack (each PR branching from the previous one), `shipping` dispatches an independent verification agent to test each PR on the real surface and merges the passing bottom segment from the bottom up.

```text
/poteto-mode Follow opening-a-pr in an isolated worktree to open a ready-for-review PR for the current phase, then use babysit in drive mode to resolve review threads and CI until merge-ready. Once the PR stack is ready, run shipping to verify independently and merge from the bottom up.
```

**What you will see next**:

1. The opened PR is not a draft, stays under 40 lines, and keeps only relevant context, changes, blast radius, and verification evidence.
2. `babysit` filters out noisy false positives, fixes real issues, and replies with commit hashes. On conflicts or a stale base, it stops and names the branch that needs a rebase.
3. `shipping` does not merge on green CI alone; an independent agent runs the real user flow before merging bottom-up, stopping at the first PR that fails verification.

For full rules on opening PRs, handling threads, and stacked merges, see [PR shipping, babysitting, and stacked merges](../how-to/11-pr-shipping-and-babysit.md).

## How to recover when the workflow drifts

| What you see | Which gate was skipped | Reply with this |
| --- | --- | --- |
| The agent proposes a design before checking current code or goals | Context and goal alignment | `Stop designing for now. Check the current state with /recall, /how, and /why, then restate the goal with /in-your-own-words.` |
| The agent tests ideas inside production directories with full architecture | Mixing throwaway prototype with production code | `The approach is not decided yet. Move this to a temporary directory as a switchable prototype, and do not edit production code.` |
| The agent starts editing business code right after writing the plan | Bypassed the `multi-phase-plan` pause gate | `multi-phase-plan only delivers the plan file. Revert the code edits and wait for my confirmation before starting.` |
| Noisy comments remain before commit, or a PR is merged directly | Skipped cleanup or independent verification | `Run /no-comments and /interrogate on the diff first, and run independent verification via shipping before merging.` |

## Where to go next

- Learn how to write sharper prompts and course-correct in one sentence in [Start `/poteto-mode`, sharpen prompts, and steer mid-run](../how-to/01-frame-prompts-and-steer.md).
- Understand the engineering rationale behind single-agent verification before scale in [Why Verification Precedes Scale](../explanation/01-why-verification-precedes-scale.md).
- Dive into daily feature work and incremental refactoring patterns in [Build features, refactor, and control scope](../how-to/05-build-features-and-refactor.md).
