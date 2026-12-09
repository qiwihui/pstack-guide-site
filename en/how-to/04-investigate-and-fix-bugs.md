---
title: "Investigate and fix bugs with /poteto-mode"
lang: "en"
version: "pstack v0.15.51"
part: "Part II · Daily Engineering & Verification Workflows"
chapter: "07"
canonical_html: "https://pstack.qiwihui.com/en/how-to/04-investigate-and-fix-bugs.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/04-investigate-and-fix-bugs.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Investigate and fix bugs with `/poteto-mode`

When you ask an AI to fix a bug directly, it often reads a few lines of code, guesses a cause, and adds null-check patches. Those patches stop the error on the surface, but they hide the real problem.

`/poteto-mode` is the main task entry point in `pstack`. It picks a matching playbook from your prompt and requires the agent to prove the bug with real runtime output before finding the root cause and verifying the fix. This guide covers four debugging stages: read-only investigation, live process diagnostics, bug reproduction and fixing, and using `/tdd` alongside flaky-test boundaries.

## Scenario 1: Read-only code investigation (`investigation`)

Use read-only investigation when you want to see why a piece of logic fails or which modules a change affects before deciding to edit code. If your prompt says "read-only investigation, do not edit any code", `/poteto-mode` matches the `investigation` playbook. It outputs only findings and changes no files.

```text
/poteto-mode Investigate why the user login endpoint occasionally returns 401. Run a read-only investigation only, and do not modify any code. List the involved file paths, the token validation flow, and which branches trigger 401.
```

**What you will see next**:

1. The agent traces the call chain from the entry function. If you ask why the code was written that way, it runs `/why` to check the historical design reason.
2. The final reply gives a clear conclusion with relevant file paths, or a table comparing options and tradeoffs. The repository `git status` stays clean, and the agent creates no new branch or PR.

If you only want a quick look at how a module works without running a full investigation, run `/how` directly (see [Understand an unfamiliar codebase, ownership, and design history](02-understand-unfamiliar-code.md)).

**When you cannot name the problem, start with `/reframe`**: some bugs you can only describe by their symptom, such as "when two people edit the same order, whoever saves last wipes out the other person's changes", without knowing what the problem is called or where to look. Hand the symptom to `/reframe` first:

```text
/reframe When two people edit the same order at once, whoever saves last overwrites the fields the other person changed, with no warning.
```

It tells you the industry name for this kind of problem (here, a "lost update", usually fixed with optimistic locking and a version check) and rewrites your description with those terms. Give the rewritten description to `/poteto-mode` for the investigation, and the agent goes straight to whether the save endpoint checks versions, instead of adding a frontend warning and calling it done.

## Scenario 2: Live process diagnostics (`runtime-forensics`)

Some issues do not show up in static source code, such as 100% CPU usage while idle, steady memory growth, or choppy page animations. In those cases, ask the agent to inspect the live process instead of guessing from source files. The `runtime-forensics` playbook requires the agent to collect live runtime data first and map anomalies back to source line numbers.

```text
/poteto-mode The local background worker process stays at 100% CPU while idle. Follow the runtime forensics workflow to capture a live CPU profile. Find the busiest call stacks and their source line numbers. Show diagnostic evidence first, and do not edit any code.
```

Here, a "CPU profile" records sampled function execution time, and a "heap snapshot" records current memory usage.

**What you will see next**:

1. The agent starts or attaches to the target process and captures a real profile or snapshot file. It passes the raw data to a subagent to extract key call stacks so large output does not fill your conversation window.
2. The reply lists the profile file path, hotspot function names, and matching source line numbers. The agent does not edit code until you confirm.

## Scenario 3: Reproduce and fix bugs (`bug-fix`)

When you confirm a bug needs fixing, tell `/poteto-mode` the symptoms, the steps to trigger it, and the expected result. It picks the `bug-fix` playbook and forbids the agent from guessing a fix.

```text
/poteto-mode When sorting the product list by price ascending with pagination, items disappear on page 2 if multiple products share the same price. Reproduce this against the local endpoint first, find the root cause, fix it, and paste the curl output before and after the fix.
```

**What you will see next**:

1. **Reproduce locally first.** The agent triggers the bug itself in a real environment, such as calling the local API, running a CLI command, or opening the page. It does not ask you to run the reproduction.
2. **Narrow down by binary search.** The agent lists candidate causes and rules them out one by one with logs or breakpoints until it gets concrete runtime evidence. If two edits under the same hypothesis fail to fix the bug, it stops, discards that hypothesis, and restarts the investigation.
3. **Lock interfaces before fixing.** If the fix changes function interfaces across files, the agent runs `/architect` to confirm the structure before editing. When a lightweight local test path exists, it writes a failing regression test first and then commits the fix on top.
4. **Retest in the same environment.** After the fix, the agent runs the check again in the exact environment where it reproduced the bug. It pastes the raw output showing failure before the fix and success after the fix.

## Scenario 4: Drive fixes with `/tdd` and handle flaky tests

When a bug has a clear, cheap local test target, call `/tdd` to lock the fix into a red, green, and refactor cycle. Once the bug is clear in context, even a prompt as short as `/tdd implement` works:

```text
/tdd implement For the missing items when paginating equal-price products, write the smallest failing regression test first and confirm why it fails, apply the minimal fix until it turns green, then clean up and paste before-and-after test output.
```

**What you will see next**:

1. **Red, green, then tidy.** The agent picks the closest existing test file, writes a focused test encoding intended behavior (not mirroring current implementation), verifies it fails for the expected reason, applies the smallest production fix, reruns until green, and refactors lightly without weakening existing assertions.
2. **Clear boundary: prefer no new test over a bad test.** If adding a unit test requires heavy harness setup, brittle mocks, slow end-to-end infrastructure, or broad unrelated fixture churn, `/tdd` skips forcing a unit test and uses the closest real executable check instead (a targeted script, CLI repro command, browser automation, or log assertion).
3. **Handling flaky tests.** For intermittent failures, the agent makes the test deterministic first (controlling clocks, seeds, or ordering triggers) and documents the exact signal being locked down before landing the fix. If failing-before evidence cannot be produced deterministically, it states why and names the closest regression check used instead.

## How to correct the AI when it skips steps

Even with `/poteto-mode` enabled, an agent sometimes skips steps. When you notice any of these signs, copy the matching reply and send it without rewriting your full prompt:

| What you see | What went wrong | Reply with this message |
| --- | --- | --- |
| You asked for investigation only, but the agent starts editing files | It crossed the read-only boundary and changed code before confirmation | `I asked for root-cause investigation only, not code changes. Revert your edits and return to locating the cause.` |
| The agent says "build passed" or "fixed" with no runtime output | It substituted a build check for real functional verification | `Apply the prove-it-works principle. Paste the before-and-after output from the real endpoint or page, not just build logs.` |
| The agent adds `if` null checks without reproducing the bug | It is masking symptoms instead of fixing the root cause | `Apply the fix-root-causes principle. Show runtime evidence that triggers the issue before editing the root cause.` |
| The agent writes brittle mock-heavy tests or deletes a flaky assertion | It violated "prefer no new test over a bad test" and determinism guardrails | `Drop mock-heavy tests tied to internals and use the closest executable check. For a flaky failure, make the trigger deterministic first and document the locked signal.` |

## Where to go next

- To state symptoms and acceptance checks more sharply from the first prompt, return to [Frame prompts and steer work](01-frame-prompts-and-steer.md).
- To understand an unfamiliar subsystem or its design history before debugging, read [Understand an unfamiliar codebase, ownership, and design history](02-understand-unfamiliar-code.md).
- To turn repeated local reproduction and evidence checks into a reusable repo skill, see [Build repeatable runtime verification skills for your project](07-build-runtime-verification.md).
- To codify recurring debugging checks and engineering rules for your team, check [Codify team standards, TypeScript rules, and custom skills](13-team-standards-and-custom-skills.md).
