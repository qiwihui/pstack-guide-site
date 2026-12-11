---
title: "Start /poteto-mode, sharpen prompts, and steer mid-run"
lang: "en"
version: "pstack v0.15.51"
part: "Part I · Getting Started & Core Mental Model"
chapter: "03"
canonical_html: "https://pstack.qiwihui.com/en/how-to/01-frame-prompts-and-steer.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/01-frame-prompts-and-steer.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Start `/poteto-mode`, sharpen prompts, and steer mid-run

Two common mistakes show up when people prompt an AI: being too vague or micromanaging every step. Saying only "optimize this" forces the agent to guess acceptance criteria, while hardcoding steps and skill order breaks built-in playbook gates. This guide covers when to turn on `/poteto-mode`, how to ask `/poteto-help` without spending execution tokens, how to sharpen prompts before coding, and how to course-correct in one sentence.

## Start `/poteto-mode`, switch tasks, and skip trivial edits

You can trigger `/poteto-mode` in two ways:

- **Single-turn trigger (press `Enter`)**: Select `/poteto-mode` and press `Enter`. The rules attach only to that turn and fade as the chat grows, which fits standalone small tasks.
- **Custom Mode (press `Option+Enter` or `Alt+Enter`)**: Highlight `/poteto-mode` in the skills menu and press `Option+Enter` on macOS or `Alt+Enter` on Windows (or click "Use as Mode"). It stays active every turn until you exit (supported in the Cursor Agents window and CLI; in clients such as Antigravity, include `/poteto-mode` when starting each new task).

**Skip `/poteto-mode` for small, obvious edits**: Fixing a typo, adjusting one line of copy, or making an obvious local tweak belongs in a regular chat. `/poteto-mode` spawns subagents and runs verification gates, so save it for work that needs rigor (see [Cost control, boundaries, and troubleshooting](14-cost-boundaries-and-troubleshooting.md)).

When switching to an unrelated topic in the same conversation, start with `new task`:

```text
/poteto-mode new task. Find out why user preferences remain in local cache after logout. Run a read-only investigation only, and do not modify any code.
```

**What you will see next**: `new task` drops the previous checklist and matches a fresh read-only investigation playbook. While the topic stays the same, short follow-ups like `continue` or `work until done` keep the active checklist moving.

## Ask `/poteto-help` first without spending execution tokens

When you are unsure which skill, playbook, or setup option fits a task, ask `/poteto-help` instead of guessing with `/poteto-mode`. `/poteto-help` stays read-only: it never edits code, starts a run, or spends subagent execution tokens. It picks the right skill and hands you a prompt you can copy and send.

```text
/poteto-help I need to add concurrent deduplication checks to our payment webhook endpoint and do not know which skill or playbook to start with. Recommend an approach and give me a prompt I can copy.
```

**What you will see next**: The agent only explains what to pick and how to ask without starting the work. If `/setup-pstack` or a project verification skill is missing and relevant, it flags that too, then returns a single copyable prompt for `/poteto-mode`.

## State your goal and acceptance criteria instead of listing skills

Plain sentences stating what to solve and how to verify it beat a long spec. Include up to five elements:

1. **Goal**: What is broken right now, or what capability you want to add.
2. **Acceptance criteria**: A clear pass/fail check ("make it better" or "run for two hours" does not count).
3. **Verification evidence**: Raw command output, a screen recording of UI steps, stored database rows, or before-and-after metrics.
4. **Known clues**: Observed symptoms, repro steps, log snippets, or ticket IDs to skip blind searching.
5. **Real constraints**: Rules such as "reproduce first", "read-only, do not edit code", "zero external behavior change", or "confirm before editing".

```text
/poteto-mode The order-timeout closing job sends duplicate notifications when triggered concurrently; test-environment job 3042 reproduced this issue. Reproduce it locally first, find the root cause, and fix it without guessing a lock. Acceptance criteria: running 20 concurrent triggers sends only one notification. Paste the load-test script output from before and after the fix.
```

Leave two things out: **do not dictate how to work or list skills in order** (playbooks already sequence gates, and manual ordering often skips checks; name a skill only to override a default stage), and **hold back your guess about the cause** until the agent restates the problem so it does not narrow its search around your assumption.

## Four ways to sharpen your prompt before editing code

When a requirement is rough or context is unclear, use these four read-only skills to frame the problem before editing code. None of them touch files; pick based on where you are stuck:

| Where you are | Use | What you get |
| --- | --- | --- |
| The input is messy (a long ticket, a chat thread) and you worry the AI will misread it | `/in-your-own-words` | A restatement of the goal and boundaries for you to correct |
| You know what to build but suspect the request is too shallow | `/sharpen` | What a senior engineer would also consider, plus a rewritten prompt |
| You can describe the symptom but not name it, so you do not know what to search for | `/reframe` | Expert terms, solutions from neighboring fields, and your description rewritten with those terms |
| You do not understand the code you are about to change | `/teach` | How the current code runs and why it was designed that way |

You can chain them: restate first if the input is messy, run `/reframe` if you cannot name the issue, then `/sharpen` to deepen the request before sending the result to `/poteto-mode`. Skip polishing when the request is already clear.

### 1. Check understanding with `/in-your-own-words`

For a noisy bug report or long thread, have the agent restate the goal and boundaries in plain language first:

```text
/in-your-own-words Read the ticket thread above and restate in plain words the real goal and the problem to solve. Do not edit any code yet.
```

**What you will see next**: The agent creates no files and edits no code, returning only a plain restatement. Correcting a misread in one sentence costs far less than discarding wrong code.

### 2. Deepen your prompt with `/sharpen`

When your request feels too shallow, use `/sharpen` to deepen it without expanding scope:

```text
/sharpen Add a local cache fallback mechanism to our config-loading module.
```

**What you will see next**: Without implementing anything, the agent gives four assessments (what extra detail a top engineer watches for, which raw sources to read first, which methods and tools apply, and what external proof verifies the result), then outputs a rewritten prompt that leaves experiment-verifiable choices to prototypes and product calls to you.

Here is roughly how the prompt changes (illustrative; real output depends on your code):

```text
Before: Add a local cache fallback mechanism to our config-loading module.

After: When the config service is unavailable, the config loader must fall back to a local cache so the app can still start.
First read the current config-loading code and recent config-service incident notes to confirm the failure modes (timeout, empty response, stale version).
For where the cache lives, when it expires, and what happens if it is corrupted, build a minimal prototype for each choice an experiment can settle and recommend one.
Acceptance: with the config service disconnected, the app starts from cache; after it recovers, the app picks up new config. Paste real runtime logs for both steps.
Whether to alert on fallback and how stale a config is acceptable are product decisions. List them for me to choose.
```

**After you get the rewrite**: delete parts you do not need, answer the product questions it listed, and paste the edited prompt to `/poteto-mode`. Forwarding it unchanged leaves those product choices open, so the agent will still pause to ask.

### 3. Add technical terms with `/reframe`

When you can describe a symptom but cannot name it in industry terms, pass the description and related files to `/reframe`:

```text
/reframe On our data-sync page over a weak network, unsaved local form inputs and server pushes overwrite each other.
```

**What you will see next**: If the symptom is ambiguous, the agent lists candidate problem categories and distinguishing signals first. It then gives 8 to 12 ranked technical terms (with definitions, verified open-source or paper links, and how to use each term in prompts), borrows solutions from 2 or 3 adjacent fields while noting where analogies break, flags missing considerations, and rewrites your description with the new terms.

The description changes roughly like this (illustrative):

```text
Before: On our data-sync page over a weak network, unsaved local form inputs and server pushes overwrite each other.

After: The sync page has a concurrent write conflict: the user's local draft (optimistic update) and the server's pushed version have no conflict detection, so whichever arrives last overwrites the other (last-write-wins).
Add a version number to each record and compare it with the local draft when a push arrives. Merge non-conflicting fields automatically; when the same field conflicts, keep both values and let the user choose.
Not mentioned but worth confirming: whether multiple edits made while offline must be replayed in order.
```

**After you get the terms**: send the rewritten prompt directly to `/poteto-mode`, or run `/sharpen` once more. Terms like "concurrent write conflict" and "version check" steer the agent toward established patterns instead of an ad hoc patch.

### 4. Learn the code and tradeoffs with `/teach`

Before editing an unfamiliar module, or when you want proof that a proposed fix addresses the root cause, run `/teach`. It runs `/how` (mechanics) and `/why` (history) in parallel and explains both with progressive visuals:

```text
/teach Explain how the auth middleware validates sessions today, and why the permission list was not put directly inside the token.
```

**What you will see next**: The agent stays read-only and explains the runtime flow and past design tradeoffs plainly, helping you place new logic in the right layer.

## Course-correct in one sentence when execution drifts

`/poteto-mode` loads the Principles index at the start of the chat. If execution cuts corners or drifts mid-run, send a short line restating your goal or naming the principle; the agent will report which decision changed:

| Drift you see | Reply with this message |
| --- | --- |
| The agent starts editing files before you asked for code changes | `My goal right now is only to reproduce the issue, not to change code. Revert your edits and go back to reproduction.` |
| The agent reports only that the build passed, with no real runtime output | `Apply the prove-it-works principle. Paste the real command or endpoint output, not just build logs.` |
| The agent adds null checks at call sites without finding the root cause | `Apply the fix-root-causes principle. Use runtime evidence to locate where the error first occurs, then fix it at the source.` |
| The agent stops to ask for confirmation on a small reversible change | `Apply the never-block-on-the-human principle. Proceed with a reasonable option for reversible changes and report the result.` |
| The agent layers new code on top of dead code or speculative guards | `Apply the subtract-before-you-add principle. Delete the dead code and redundant validators first, then build on the simpler base.` |
| The agent adds single-caller wrappers or hard-to-trace mutable state | `Apply the minimize-reader-load principle. Inline pass-through wrappers and shrink mutable state scope.` |
| The agent keeps a legacy internal API shim instead of migrating callers | `Apply the migrate-callers-then-delete-legacy-apis principle. Migrate all callers and delete the old API in the same wave.` |

## Where to go next

- Trace unfamiliar code paths and check blast radius before editing in [Understand unfamiliar code and trace blast radius](02-understand-unfamiliar-code.md).
- Settle interfaces and competing options before coding in [Design contracts and prototypes first](03-design-contracts-and-prototypes.md).
- Tune model budgets, control token spend, and fix common setup issues in [Cost control, boundaries, and troubleshooting](14-cost-boundaries-and-troubleshooting.md).
- Browse all 24 engineering principles and when each applies in [Principles reference](../reference/03-principles-reference.md).
