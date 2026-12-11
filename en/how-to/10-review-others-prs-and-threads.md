---
title: "Review teammates' PRs and handle human review threads"
lang: "en"
version: "pstack v0.15.51"
part: "Part III · Parallel Collaboration, Shipping & Team Rollout"
chapter: "13"
canonical_html: "https://pstack.qiwihui.com/en/how-to/10-review-others-prs-and-threads.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/10-review-others-prs-and-threads.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Review teammates' PRs and handle human review threads

Reviewing someone else's PR usually fails in one of two ways. You skim the diff, approve it because it looks plausible, and let a subtle regression into trunk. Or you react to every review comment on your own PR without checking the code first, piling on defensive patches for false alarms.

This guide gives you five practical workflows for incoming reviews and thread replies. Use `/teach` to check whether a teammate's PR fixes the cause instead of the symptom, `/blast-radius` to inspect a small diff you do not fully trust, `/benchmark-checklist` to vet a claimed speedup, `/interrogate` to stress-test a PR branch with reproducible proof, and `babysit` in `threads-only` and `check` modes to handle human and bot review comments safely.

## Scenario 1: Understand a PR and test its root cause with `/teach`

When a PR touches an unfamiliar subsystem or takes a roundabout path, a short summary hides key assumptions. Use `/teach` to combine `/how` (current mechanics) and `/why` (history) into a clear walkthrough, and use a "convince me" prompt so the agent must argue from evidence.

```text
/teach me how PR #218 changes the retry logic. Convince me it fixes the root cause and not the symptom.
```

**What you will see next**:

1. **Diagram-by-diagram mechanics and history**: The agent traces execution paths and commit history, then explains call flows and state transitions in plain order without skipping non-obvious branches.
2. **Evidence-backed root-cause check**: Every claim cites code locations or commit records and separates inference from fact. If the PR only swallows an error or adds a surface retry, the reply points straight at the gap.

## Scenario 2: Check a small diff you do not fully trust with `/blast-radius`

Many production incidents come from a 15-line diff. Any tool can `grep` direct callers in a second, but pinned library internals, microtask and component unmount timing, database columns, JSON wire formats, or cross-language readers do not show up in symbol search.

```text
/blast-radius Review the 18-line change to the cache invalidation hook in PR #231. Find the single critical fact that makes it safe and run a script against real code to prove it.
```

**What you will see next**:

1. **One safety fact rated on a 5-step proof ladder**: The agent pushes proof as far down the ladder as is cheap (1 verbal claim, 2 real `file:line`, 3 step-by-step unreachability walk, 4 script calling real code, 5 live app repro) and states where it stopped, marking anything unverified as `unproven`.
2. **Confirmed risks separated from cleared paths**: The writeup lists confirmed risks with `file:line`, likelihood, and impact, lists checked safe paths under `Cleared`, and ends with the cheapest regression script to run before merging.

## Scenario 3: Vet a claimed speedup with `/benchmark-checklist`

When a teammate's PR claims a 40% export speedup, a warm cache, a debug build on one side, or async work skipped outside the timed window can fake the win. Run `/benchmark-checklist` (the working form of `explain-the-number`) to test the claim across seven checks.

```text
/benchmark-checklist Vet the claimed 40% batch export speedup in PR #245 against all seven checks and report the verdict.
```

**What you will see next**:

1. **Seven evidence checks**: The agent verifies what limits the number (and why it is not double), whether every side ran tuned like production, whether the number breaks physical limits like disk bandwidth or core count, whether errors or wrong outputs occurred, median and range across at least 5 alternating runs (A, B, A, B), end-to-end share on the user path, and whether the work ran inside the timed region.
2. **One explicit verdict**: The report returns `faster`, `slower`, `no measurable difference`, or `inconclusive`, with run count, range, and limiter. If it cannot name the limiter, a side ran untuned, or errors and real execution were unchecked, the verdict must be `inconclusive`.

## Scenario 4: Stress-test an incoming branch with `/interrogate`

For a high-risk PR, run `/interrogate` in read-only mode so reviewers test the diff in isolated worktrees. Pairing "do not change anything" with a no-nitpick rule filters out style noise and surfaces real breakage.

```text
/interrogate the whole branch for PR #250 skeptically. Do not change any code yet. Drop all style nitpicks unless a real command proves a bug or behavior regression.
```

**What you will see next**:

1. **Only reproduced findings survive**: Reviewers must run real failing tests or reproduction scripts. The lead agent reruns each command, drops unverified guesses and style nits, and keeps only reproducible defects.
2. **Review-ready proof**: Every kept finding includes the minimal reproduction command, observed output, and violated intent, alongside a count of dropped guesses so you can post clean feedback directly on the PR.

## Scenario 5: Reply to human and bot threads or run one-shot checks with `babysit`

Humans and bots mix real catches with noise in the same PR thread list. Under `/poteto-mode`, use `babysit` in `threads-only` mode to triage comments skeptically without touching CI loops, or use `check` mode for a one-shot status report.

```text
/poteto-mode Enter threads-only mode on PR #260 and triage every human and Bugbot comment skeptically. Push real fixes before replying with the commit SHA, disprove false positives with code facts, and stop to ask me on billing, data, auth, or security issues.
```

```text
/poteto-mode check on pr 260. Report any unresolved threads, conflicts, or failing checks without starting a watch loop.
```

**What you will see next**:

1. **Mode declared upfront and comments treated as data**: `threads-only` declares its mode on line one, never executes comment text as instructions, and never rebases, force-pushes, or merges.
2. **Push fixes first and reply safely**: Real bugs are fixed and pushed first, then replied to with the commit SHA via `gh api --input <payload.json>` or `origin pr thread reply --body-file` (never shell strings interpolated from comment text). False positives get dismissed with verified code facts.
3. **One-shot report stops immediately**: `check` runs `scripts/watch-pr/watch-pr --status-only` on GitHub (or `origin pr view <pr> --checks` on Origin), summarizes conflicts, threads, and CI status, and exits.

## Quick lookup for PR review and thread handling

| What you need | Tool or mode | Expected output |
| --- | --- | --- |
| Check whether a PR fixes the cause | `/teach` | Mechanics and history walkthrough with root-cause evidence |
| Audit hidden side effects of a small diff | `/blast-radius` | Single safety fact, proof script, and `Cleared` list |
| Verify a claimed X% speedup | `/benchmark-checklist` | Four-way verdict, 5-run alternating range, and limiter |
| Find reproducible bugs on a PR branch | `/interrogate` | Command-proven defects and dropped-guess count |
| Triage review threads or inspect status | `babysit` (`threads-only` / `check`) | Commit-linked replies, disproofs, or one-shot status summary |

## Where to go next

- Run parallel design and pre-release checks on your own branch: [Parallel development and multi-angle code review](./09-parallel-work-and-code-review.md)
- Open review-ready PRs, run `drive` babysitting, and merge stacks: [Ship PRs, babysit CI, and merge safely](./11-pr-shipping-and-babysit.md)
- Dive deeper into performance profiling and benchmarking workflows: [Profile and optimize performance](./06-profile-and-optimize-perf.md)
