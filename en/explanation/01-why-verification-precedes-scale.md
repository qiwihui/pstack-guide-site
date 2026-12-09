---
title: "Why Verification Precedes Scale"
lang: "en"
version: "pstack v0.15.51"
part: "Part I · Getting Started & Core Mental Model"
chapter: "04"
canonical_html: "https://pstack.qiwihui.com/en/explanation/01-why-verification-precedes-scale.html"
markdown_url: "https://pstack.qiwihui.com/en/explanation/01-why-verification-precedes-scale.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Why Verification Precedes Scale

When people first try AI coding tools, many share a common intuition: if one agent writes code fast, running five or ten in parallel should multiply delivery speed. Without a verification gate, adding more parallel agents produces the opposite result. You get more changed lines, which multiplies the manual work of reviewing every line, tracking down hidden bugs, and cleaning up failed rewrites.

This backlog of manual fixes is **review debt**. `pstack` takes a restrained approach: throughput without quality assurance is waste. To move fast, you must first make a single agent's verification loop solid. Once one agent can reliably hand back verifiable results on its own, scaling up in parallel multiplies real delivery speed.

## Does Parallelism Scale Delivery Speed or Review Debt?

Suppose your team needs to update 30 backend endpoints so they all validate auth headers with a new parser function. If you launch five ordinary agents in parallel, each one skims a few lines of context, starts editing on its own, and reports back: "Done, build passed." On the surface, you changed 30 files in five minutes. In practice, you now hold five inconsistent guesses: some skip the expired-token branch, some add redundant null checks that hide errors, and some never sent a single real request.

A task that should take 30 minutes quickly turns into two hours of code review and production debugging. `pstack` stops this failure mode with two rules. First, every non-trivial task starts in `/poteto-mode`, which matches a Playbook to lock down reproduction, verification, and cleanup steps. Second, when splitting work across parallel subagents, you use the built-in `poteto-agent` instead of a generic subagent. Before editing anything, `poteto-agent` reads `/poteto-mode` and the index of 24 engineering principles in full, so every subagent holds the same acceptance bar during `/swarm` (splitting bulk work into parallel slices across files or modules) or `/arena` (running multiple attempts on one brief and merging the best parts; see [Parallel work and adversarial code review](../how-to/09-parallel-work-and-code-review.md)).

## Replace Trusting the Model with Reproducible Evidence

The first defense against an agent cutting corners is `prove-it-works` (proving code works with real execution output). One common trap in software development is trusting **proxy signals** (indirect signs that suggest something changed, rather than proving the feature works), such as:

- A file's modification timestamp updated, so it looks edited
- The terminal prints "compile succeeded" or "build passed"
- Only old unit tests that rely on mocks (fake test data) passed
- The agent claims "fixed and verified" in its summary

None of these count as proof. `prove-it-works` requires checking the real artifact directly. If you change an API endpoint, start the server, send a real request, and inspect the response body. If you change a page, open the UI and check the rendered view. To inspect edits, check `git diff`. If a check fails, inspect whether your test method or environment matches reality before blaming the system itself.

Script any check you would otherwise eyeball manually. Use `/create-verification-skill` (which generates a repeatable end-to-end verification skill for your project; see [Build a runtime verification skill](../how-to/07-build-runtime-verification.md)) to turn real endpoint or UI checks into repeatable scripts. Whether you run one agent or several in parallel, reviewers can rerun those scripts to compare before and after.

## Turn Manual Repetition into a Rerunnable Lever

Once you have clear verification criteria, the second defense is `build-the-lever` (build the tool before doing the work). A "lever" here is the smallest script, generator, or **codemod** (a code transformation script that rewrites syntax trees accurately in bulk) that can run or verify the task automatically.

Deciding whether to build a lever does not depend on how many times you repeat an edit. It depends on whether the task is trivial enough to fix at a glance. Whenever a change goes beyond one or two obvious lines, write a small tool instead of editing by hand or launching a dozen agents to guess at it. Follow three steps:

1. **Solve one sample by hand first**: Pick one typical file or endpoint, update it along the real path, test it, and learn the edge cases.
2. **Write the smallest idempotent tool and re-test**: Turn those steps into a minimal script (without building a heavy framework), make sure it is **idempotent** (running it multiple times produces the exact same result), and rerun it on your first sample to prove it works.
3. **Parallelize only what the tool cannot cover**: When you still need multiple subagents to process shards, write the exact steps, acceptance contract, and out-of-bounds rules into a read-only Skill for those subagents before launching them in parallel.

Following this principle leaves a clear trail in your diff: a rerunnable script, codemod, or verification file. Deterministic tools are always more reliable than throwing more parallel agents at a problem.

## Encode Repeated Lessons in Structural Guardrails

Even with strict per-task verification, long-term collaboration hits a recurring snag: a mistake you warned the AI about last week comes back in a new session or under parallel runs. Many teams respond by making their prompts longer and longer, until the context window fills up and the agent misses rules anyway.

`encode-lessons-in-structure` requires a different response. The second time you repeat the same rule in a prompt, or correct the same class of mistake, stop adding prose. Move the rule into a **structural guardrail**, such as a lint check, type constraint, metadata tag, runtime assertion, or verification script. After collecting several corrections, you can also use `/correct` (which turns repeated corrections into repo rules or automated checks; see [Team standards and custom skills](../how-to/13-team-standards-and-custom-skills.md)) to lock those lessons into place.

Keep text rules (paired with bad examples) only for judgment calls that require context and cannot be decided by a machine. Whenever a tool or type system can enforce a constraint, replace verbal reminders with structure.

## How Three Defenses Support Confident Parallelism

| Principle | Common Failure It Blocks | Artifact Left Behind | Value for Parallelism |
| --- | --- | --- | --- |
| `prove-it-works` | Passing off "build succeeded" and verbal summaries as working code | Real execution output or rerunnable verification scripts | Each branch proves itself independently without leaving debugging to humans |
| `build-the-lever` | Having multiple agents brute-force bulk edits into inconsistent implementations | Minimal idempotent script, codemod, or read-only Skill | Turns concurrent guessing into deterministic batch execution |
| `encode-lessons-in-structure` | Relying on ever-longer prompts that agents forget in busy sessions | Lint rules, type constraints, and runtime checks | As parallel scale grows, machines enforce the rules automatically |

With these three defenses built into `/poteto-mode`, parallel execution stops being a gamble. You can run `/swarm` to split large refactors across shards, or run `/interrogate` (which has different models adversarially review a diff and surface only reproduced bugs; see [Parallel work and adversarial code review](../how-to/09-parallel-work-and-code-review.md)) to guard review quality. Make the single-agent loop solid first, and parallel scale becomes a real speed multiplier.

## Where to go next

- Apply this verification mindset to the first step of daily engineering work in [Understand unfamiliar code and trace blast radius](../how-to/02-understand-unfamiliar-code.md).
- Build repeatable project-level runtime checks in [Build a runtime verification skill](../how-to/07-build-runtime-verification.md).
- Learn how `pstack` handles routing, lazy loading, model assignments, and safe automation in [Architecture: routing, model roles, and safe automation](02-architecture-and-safe-automation.md).
