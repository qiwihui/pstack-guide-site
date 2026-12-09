---
title: "Understand an unfamiliar codebase, ownership, and design history"
lang: "en"
version: "pstack v0.15.51"
part: "Part II · Daily Engineering & Verification Workflows"
chapter: "05"
canonical_html: "https://pstack.qiwihui.com/en/how-to/02-understand-unfamiliar-code.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/02-understand-unfamiliar-code.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Understand an unfamiliar codebase, ownership, and design history

Editing code you do not understand is the fastest way to ship subtle regressions, and that holds for both humans and agents. AI edits usually fail for one of two reasons: the agent misread your goal, or it acted without enough context. [Frame prompts and steer work](01-frame-prompts-and-steer.md) handles the first problem. This guide handles the second with five read-only understanding skills in `pstack`.

## Pick the right skill for your question

Before editing unfamiliar code, choose the read-only entry point that matches your question:

| Command | When to use it | Evidence it reads | What it returns |
| --- | --- | --- | --- |
| `/how` | How a subsystem runs, which layer or package owns new logic | Live source code and call chains | Senior-level architecture, runtime flow, and placement guidance |
| `/why` | Design rationale, incident postmortems, legacy thresholds | Git commits, PR discussions, and change history | Cited decision trail separating facts, inferences, and gaps |
| `/teach` | Really understanding a subsystem, PR, or an agent's choice | Runs `/how` and `/why` in parallel and blends both | Plain-language walkthrough with progressive diagrams |
| `/recall` | Picking up recent work, prior decisions, and active bugs | Recent local chats, shared tickets, and live repo state | Tight status brief, tagged threads, and one concrete next step |
| `/reframe` | Decoding strange legacy patterns before asking AI to edit | Your description and related repository files | 8 to 12 expert terms, neighboring-field patterns, and a rewrite |

## Trace runtime behavior and ownership (`/how`)

When you take over an unfamiliar module or add new logic to an existing repo, the most common mistakes are placing code in the wrong layer, duplicating an existing helper, or missing a hidden call-chain invariant. Ask `/how` the exact question you have, whether it is about runtime flow or placement and ownership.

```text
/how How do we deduplicate outgoing notifications? Is there an N+1 query when loading subscribers? If I add per-user quiet-hours filtering, which package and layer should own it?
```

**What you will see next**:

1. The agent spawns a single read-only subagent to explore the codebase without modifying any files.
2. The reply explains the runtime call flow, key data structures, and non-obvious behavior at the level of a senior engineer onboarding you, and tells you clearly which package and layer own the new logic and why.

## Trace design rationale, postmortems, and legacy thresholds (`/why`)

Source code only shows what the system does today. It cannot tell you why a retry cap was set to 5, or whether an odd fallback branch came from an old production outage. Instead of letting an agent guess from current code, use `/why` to read the historical record.

```text
/why Why was the payment webhook retry cap set to 5? Did that come from an incident postmortem or a rough guess, and does the constraint still hold today?
```

**What you will see next**:

1. The agent reads the commits that introduced the code, PR discussions, later revisions, and linked records rather than guessing from code alone.
2. The reply cites what authors actually wrote, marks its own inferences explicitly as inferences, and states what the record does not answer. Learning that nobody ever wrote down a reason is a real finding on its own.

`/why` and `/how` compose cleanly. When you suspect messy code hides historical constraints, ask the agent to run `/why` first and then `/how` so you see both the history and the current runtime flow.

## Build real understanding with plain walkthroughs (`/teach`)

Sometimes a short summary is not enough. You need a solid mental model before making a risky change, or you want to verify that a PR fixes a root cause rather than a symptom. Run `/teach` and use a "convince me" framing so the explanation becomes an argument you can test.

```text
/teach Walk me through how this PR changes job retries. Convince me it fixes the root cause instead of masking a symptom.
```

**What you will see next**:

1. The agent orients itself in the touched code, runs `/how` and `/why` in parallel (or just one for a small change), and blends the findings into plain language while keeping `/why`'s confidence hedges intact.
2. Whenever three or more moving parts interact, it builds a short series of progressive diagrams that add one piece at a time instead of dropping one giant chart at the end.

`/teach` also works well on the agent's own decisions, such as asking it to explain why it chose one structure over a queue and what tradeoffs it made. Making the agent teach its own choice forces it back into the code to back every claim with evidence.

## Rebuild prior context before editing (`/recall`)

When you or your team worked on an area last week and a new bug or follow-up arrives today, starting a fresh chat leaves the agent blind to earlier decisions, failed attempts, and reverted fixes. Run `/recall` before changing code.

```text
/recall Catch me up on last week's export work, what broke or got reverted, and any errors still firing in prod, then read this new ticket.
```

**What you will see next**:

1. The agent locks the scope (defaulting to the last 7 days in the active workspace), fans out across your recent local chat transcripts while sweeping the shared record (issues, prior fixes, error trackers) in parallel, and verifies branches and PRs live with `git` and `gh`.
2. It returns a four-part brief: a capsule of at most 5 bullets, one line per thread with a fixed status tag (such as `[merged #N]`, `[open PR #N]`, `[in flight <branch>]`, or `[reverted #N]`), recurring problems and reverted attempts, and one concrete next move.

If you want to resume one specific unfinished chat or branch rather than pulling cross-thread context, use the `session-pickup` playbook inside `/poteto-mode` instead of `/recall`.

## Name strange legacy patterns before changing them (`/reframe`)

While reading old code, you often encounter an unfamiliar pattern you can only describe by its mechanics, such as writing a row to a status table inside a business transaction and polling it from a background worker. Asking an AI to change that pattern using informal words invites brittle custom patches. Run `/reframe` first to get the established industry vocabulary.

```text
/reframe Every time the order service updates an order table, it inserts a row into pending_events in the same transaction, and a cron worker polls that table to push downstream updates. What is this pattern called, and what pitfalls matter when changing it?
```

**What you will see next**:

1. If your description could match more than one problem, it lists the candidates and distinguishing signals first, then teaches 8 to 12 high-leverage terms tied to your code (here pointing to the transactional outbox pattern, at-least-once delivery, and idempotent consumers) with verified references.
2. It borrows solutions from 2 to 3 neighboring fields while noting where each analogy breaks, names blind spots you did not mention, and rewrites your description with the expert terms so your next `/architect` or `/poteto-mode` prompt targets the real mechanism.

## Where to go next

- Once you understand the code and are ready to write a sharp task prompt, continue to [Frame prompts and steer work](01-frame-prompts-and-steer.md).
- When you are ready to design new interfaces or boundaries on top of that module, read [Lock down contracts, architecture, and prototypes before coding](03-design-contracts-and-prototypes.md).
- If your reading points to a live defect, move to [Investigate and fix bugs with `/poteto-mode`](04-investigate-and-fix-bugs.md).
- If you are reviewing a teammate's PR or long discussion thread, see [Review others' PRs, triage threads, and vet speedup claims](10-review-others-prs-and-threads.md).
