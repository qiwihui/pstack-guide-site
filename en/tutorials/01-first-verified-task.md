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

Choose the installation steps for your host tool. If you use Antigravity, Codex, GitHub Copilot, Gemini CLI, or want one installer across multiple agents, use the zero-dependency [`pstack-all`](https://github.com/qiwihui/pstack-all) CLI (Node >= 20; see [pstack-all multi-agent setup](../guides/pstack-all.md)). If you also want cleanup and terminal or UI control tools (`/deslop`, `control-cli`, `control-ui`), you can install the companion plugin `cursor-team-kit` after you finish.

- **One-step cross-agent install (recommended for multi-agent setups)**: Distribute all 60 upstream Skills and adapted `SessionStart` routing hooks with [`pstack-all`](https://github.com/qiwihui/pstack-all) on npm. By default, `--yes` excludes `skills` (`~/.agents/skills/`) so Codex does not load every Skill twice alongside its native plugin:

```bash
npx pstack-all                  # interactive picker for detected hosts
npx pstack-all --list           # show supported harnesses and detected CLIs
npx pstack-all --yes            # install into all detected host CLIs
npx pstack-all --only agy --yes # install the Antigravity bundle only
```

- **Cursor**: Type `/add-plugin pstack` in the chat input and press Enter to install, or register `qiwihui/pstack-all` as a plugin marketplace. For full Custom Mode shortcuts, cloud agents, and troubleshooting, read [pstack for Cursor](../guides/pstack-cursor.md).
- **Claude Code**: Install from the official marketplace below, or from [`qiwihui/pstack-all`](https://github.com/qiwihui/pstack-all) (`/plugin marketplace add qiwihui/pstack-all` then `/plugin install pstack@pstack-all`) to include the `SessionStart` automatic routing hook. See the dedicated walkthrough [pstack for Claude Code](../guides/pstack-claude-code.md):

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

In Claude Code, plugin commands include a prefix. Write `/pstack:setup-pstack` instead of `/setup-pstack`, and write `/pstack:poteto-mode` instead of `/poteto-mode`. Claude Code also turns off automatic updates for third-party marketplaces by default. Run `/plugin`, open the **marketplaces** tab, select `cursor-plugins`, and turn on **enable auto-update**. You can also update manually with `claude plugin update pstack@cursor-plugins`.

- **Antigravity**: Install via `npx pstack-all --only agy --yes` (or `agy plugin install ./harness/pstack/antigravity` or `./scripts/install-antigravity.sh`). This bundle omits top-level `agents/` and routes subagents through built-in `self` and `research` to avoid Antigravity's 4x quota billing for plugin custom agents, and includes a `SessionStart` routing hook. The plugin directory lives at `~/.gemini/config/plugins/pstack` globally or `.agents/plugins/pstack` per workspace, and you invoke `/setup-pstack` or `/poteto-mode` directly without a prefix.
- **Codex**: Run `codex plugin marketplace add qiwihui/pstack-all` then `codex plugin add pstack@pstack-all` (or `npx pstack-all --only codex --yes`). Invoke skills with `$pstack:<name>` or `/skills`.
- **GitHub Copilot (CLI and App)**: Run `copilot plugin marketplace add qiwihui/pstack-all` then `copilot plugin install pstack@pstack-all` (or `npx pstack-all --only copilot --yes`). Load skills by bare name or `/pstack:<name>`.
- **Shared `~/.agents/skills/` (Gemini CLI, DeepSeek Harness, Prime Agent)**: Run `npx pstack-all --only skills --yes` (pass `--workspace <dir>` for `<dir>/.agents/skills/`). This target has no `SessionStart` hook, so invoke `poteto-mode` explicitly or add a standing note in `AGENTS.md` or `GEMINI.md`.

## Step 2: run `/setup-pstack` to configure models and reasoning budgets

After you install the plugin, enter `/setup-pstack` in the chat (or `/pstack:setup-pstack` in Claude Code). This command detects the models available in your session and writes a global rules file that maps each engineering role to a model tier.

Setup centers on two concepts, **reasoning budgets** and **role assignments**:

- **Reasoning budget**: This sets how many reasoning steps a model takes before it outputs code or conclusions. Higher budgets produce steadier decisions, but they take longer and use more tokens. `/setup-pstack` offers three tiers: `large` (maps to `xhigh` reasoning, matching the built-in default), `medium` (drops one tier to `high`), and `small` (drops two tiers to `medium`). Start with `large` or `medium` for your first run.
- **Role assignments**: `pstack` does not use one setting for every task. It splits work into four role groups: execution roles that write code and fix defects (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`), `judgment and prose` for explanations and decisions, `swarm workers` for batch mechanical edits or checks, and review panels where multiple models compare or audit outputs (`arena runners`, `arena cross-judge pool`, `interrogate reviewers`).

Config paths and syntax vary by host tool. Cursor writes `~/.cursor/rules/pstack-models.mdc` with `alwaysApply: true`, using either explicit model names or `inherit-parent` or `auto` to follow your active chat model. Claude Code writes `~/.claude/rules/pstack-models.md` (`pstack-all` also reads `.claude/pstack-models.md` and `${CLAUDE_CONFIG_DIR:-~/.claude}/pstack-models.md`). Antigravity writes `~/.gemini/config/rules/pstack-models.md` with a `trigger: always_on` header (`pstack-all` reads `~/.gemini/config/pstack-models.md` first and falls back to that rules path), using four tier values: `inherit`, `pro`, `flash`, and `flash_lite`. Under `pstack-all`, Codex reads `${CODEX_HOME:-~/.codex}/pstack-models.md` and GitHub Copilot reads `${COPILOT_HOME:-~/.copilot}/pstack-models.md`.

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
