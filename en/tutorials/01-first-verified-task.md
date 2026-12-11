---
title: "Quickstart: install, configure, and run your first verified task"
lang: "en"
version: "pstack v0.15.51"
part: "Part I · Getting Started & Core Mental Model"
chapter: "01"
canonical_html: "https://pstack.qiwihui.com/en/tutorials/01-first-verified-task.html"
markdown_url: "https://pstack.qiwihui.com/en/tutorials/01-first-verified-task.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Quickstart: install, configure, and run your first verified task

When you first use AI to write code, it often edits a file and declares the job done. Sometimes it only checks that the code compiles, and the endpoint still fails on real requests. `pstack` enforces a default workflow that defines data structures first, keeps changes minimal, and verifies the code in a live environment. This tutorial walks you through three tasks: installing the plugin, configuring model budgets with `/setup-pstack`, and running your first verified API task with `/poteto-mode`.

## Step 1: install the `pstack` plugin

Choose the installation steps for your host tool. If you also want cleanup and terminal or UI control tools (`/deslop`, `control-cli`, `control-ui`), you can install the companion plugin `cursor-team-kit` after you finish.

- **Cursor**: Type `/add-plugin pstack` in the chat input and press Enter to install. For full Custom Mode shortcuts, cloud agents, and troubleshooting, read [pstack for Cursor](../guides/pstack-cursor.md).
- **Claude Code**: Run these two commands in order to add the marketplace and install the plugin (or see the dedicated walkthrough [pstack for Claude Code](../guides/pstack-claude-code.md)):

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

In Claude Code, plugin commands include a prefix. Write `/pstack:setup-pstack` instead of `/setup-pstack`, and write `/pstack:poteto-mode` instead of `/poteto-mode`. Claude Code also turns off automatic updates for third-party marketplaces by default. Run `/plugin`, open the **marketplaces** tab, select `cursor-plugins`, and turn on **enable auto-update**. You can also update manually with `claude plugin update pstack@cursor-plugins`.

- **Antigravity**: The plugin lives in the global directory `~/.gemini/config/plugins/pstack` or the workspace directory `.agents/plugins/pstack`. You do not need a prefix after installation. Type `/setup-pstack` or `/poteto-mode` directly in the chat.

## Step 2: run `/setup-pstack` to configure models and reasoning budgets

After you install the plugin, enter `/setup-pstack` in the chat (or `/pstack:setup-pstack` in Claude Code). This command detects the models available in your session and writes a global rules file that maps each engineering role to a model tier.

Setup centers on two concepts, **reasoning budgets** and **role assignments**:

- **Reasoning budget**: This sets how many reasoning steps a model takes before it outputs code or conclusions. Higher budgets produce steadier decisions, but they take longer and use more tokens. `/setup-pstack` offers three tiers: `large` (maps to `xhigh` reasoning, matching the built-in default), `medium` (drops one tier to `high`), and `small` (drops two tiers to `medium`). Start with `large` or `medium` for your first run.
- **Role assignments**: `pstack` does not use one setting for every task. It splits work into four role groups: execution roles that write code and fix defects (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`), `judgment and prose` for explanations and decisions, `swarm workers` for batch mechanical edits or checks, and review panels where multiple models compare or audit outputs (`arena runners`, `arena cross-judge pool`, `interrogate reviewers`).

Config paths and syntax vary by host tool. Cursor writes `~/.cursor/rules/pstack-models.mdc` with `alwaysApply: true`, using either explicit model names or `inherit-parent` or `auto` to follow your active chat model. Claude Code writes `~/.claude/rules/pstack-models.md`. Antigravity writes `~/.gemini/config/rules/pstack-models.md` with a `trigger: always_on` header, and uses four tier values: `inherit`, `pro`, `flash`, and `flash_lite`.

**What you will see next**:

1. The agent scans your environment for available model names or tiers and flags outdated fields if an older rules file exists.
2. It prompts you in a dialog or text for your reasoning budget (`large`, `medium`, or `small`) and asks whether to generate the default role mapping.
3. After you confirm, it writes the global rules file, which takes effect in every new conversation. You can run `/setup-pstack` again anytime to update it.
4. At the end, it may ask if you want to generate a verification Skill for the current repository using `/create-verification-skill` or `/create-formal-verification-skill`. Skip this step on your first run and add it later once your first task succeeds.

## Step 3: run your first verified task with `/poteto-mode`

With your models configured, you can start your first real development task. Type `/` in the chat input, select `/poteto-mode`, and write your request right after it. In Cursor, press `Option+Enter` on Mac or `Alt+Enter` on Windows to pin `/poteto-mode` for the entire conversation window. Pressing `Enter` applies it to that single message only.

The prompt below defines a small backend API task for your first run. It requires the agent to start the local server after editing and test both valid and invalid requests with `curl`:

```text
/poteto-mode Add an overdue=true query parameter to the local task service endpoint GET /api/tasks. Return only incomplete tasks whose due time is earlier than the current time, and return 400 if overdue receives an invalid value. Confirm the data structures first, add behavior tests, then start the local server and run curl against both a valid request and a 400 error case, and paste the actual output.
```

**What you will see next**:

1. **Restate the goal and build a checklist.** The agent does not jump straight into editing files. It confirms your goal and the smallest needed scope in one or two sentences, matches the `feature` Playbook, and lists the execution steps.
2. **Define structures and boundary checks first.** Following `foundational-thinking`, the agent specifies the data structures for the query parameter and task filter fields before writing code. Following `boundary-discipline`, it validates `overdue` at the endpoint boundary and returns 400 immediately on invalid values instead of passing bad input deeper into internal logic.
3. **Make minimal edits and write behavior tests.** Under `laziness-protocol`, the agent keeps edits small and skips unrelated refactoring. Under `test-behavior-not-implementation`, it adds endpoint behavior tests covering three external outcomes: overdue incomplete tasks are returned, completed or non-overdue tasks are filtered out, and invalid parameters return 400.
4. **Run the server for live evidence.** Under `prove-it-works`, the agent cannot finish by saying tests or compilation passed. It starts the local server, runs `curl` against both valid and invalid inputs, and pastes the actual HTTP status codes and JSON payloads back to you.

## Step 4: verify the output and usage boundaries

When the final reply arrives, check three items to confirm the result meets the bar:

- **Live execution evidence is included.** The reply shows test output run after the final edit, plus raw `curl` responses for both the valid query and the 400 error case.
- **The diff stays within scope.** Run `git diff` and verify that changes touch only the files for the `overdue` query and its tests, with no extra compatibility shims or unrelated comments.
- **Applied principles are explicit.** `/poteto-mode` names the principles that shaped the run and explains which decision each one changed, so you can see whether any verification step was skipped.

Keep one boundary in mind as you start using `pstack`: `/poteto-mode` spawns subagents and enforces full verification gates, so it spends more tokens than a normal chat turn. For small, obvious edits such as fixing a typo or tweaking one line of copy, use a regular chat instead and save `/poteto-mode` for work that needs rigor. See [Cost control, boundaries, and troubleshooting](../how-to/14-cost-boundaries-and-troubleshooting.md) for budget tuning and troubleshooting.

If you are unsure which command fits a later task, type `/poteto-help` and describe what you want to do. It selects the matching Skill from the full [pstack skills](../reference/02-skills-reference.md) list and gives you a prompt you can copy and run.

## Where to go next

- Follow a full cross-module feature from context alignment and throwaway prototypes to a merged PR in [Walk through an end-to-end feature from context to merged PR](02-end-to-end-feature-walkthrough.md).
- Learn how to write verifiable prompts, query `/poteto-help`, and steer mid-run in [Start `/poteto-mode`, sharpen prompts, and steer mid-run](../how-to/01-frame-prompts-and-steer.md).
- Read why `pstack` locks down single-agent verification before scaling in parallel in [Why Verification Precedes Scale](../explanation/01-why-verification-precedes-scale.md).
