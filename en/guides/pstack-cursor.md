---
title: "pstack for Cursor: Install, Custom Mode, Model Rules, and Skills (v0.15.51)"
lang: "en"
version: "pstack v0.15.51"
part: "Host & Ecosystem Guides"
canonical_html: "https://pstack.qiwihui.com/en/guides/pstack-cursor.html"
markdown_url: "https://pstack.qiwihui.com/en/guides/pstack-cursor.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# pstack for Cursor: Install, Custom Mode, Model Rules, and Skills (v0.15.51)

`pstack` was originally built inside Cursor (`v0.15.51`) to turn single-agent chats into a structured engineering workflow backed by 22 Playbooks, 36 [pstack skills](../reference/02-skills-reference.md), 2 built-in subagents (`poteto-agent` and `comment-sicko`), and 24 engineering Principles. In Cursor, installing the plugin takes one slash command, and `/poteto-mode` can run either for a single task or as a persistent Custom Mode across the entire thread. This guide covers installation, `~/.cursor/rules/pstack-models.mdc`, Custom Mode shortcuts, Cursor-native cloud and automation features, and troubleshooting.

## Step 1: install pstack in Cursor

Open the Cursor chat or agent input and install `pstack` directly from the plugin manager:

```bash
/add-plugin pstack
```

Only `/setup-pstack` can trigger automatically when you mention model configuration or reasoning budgets. All remaining 35 functional Skills set `disable-model-invocation: true`, so installing `pstack` does not bloat ordinary Cursor chats until you invoke a slash command explicitly.

If you also want cleanup helpers and UI/CLI interaction tools (`/deslop`, `control-cli`, `control-ui`) that `/poteto-mode` pre-commit checklists recommend as optional companions, install `cursor-team-kit` from the Cursor plugin manager as well.

## Step 2: configure models and budgets with /setup-pstack

Run `/setup-pstack` in Cursor right after installation. It inspects the models currently available in your session, asks you to choose a reasoning budget, and writes `~/.cursor/rules/pstack-models.mdc` with `alwaysApply: true`.

1. **Choose a reasoning budget.** Select `large` (maps to `xhigh` effort), `medium` (`high`), or `small` (`medium`). Start with `large` or `medium` when testing a new repository.
2. **Map the 9 role groups.** `pstack` separates execution roles (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`), `judgment and prose`, `swarm workers`, and multi-model review panels (`arena runners`, `arena cross-judge pool`, `interrogate reviewers`). Use explicit model slugs, or set `inherit-parent` / `auto` to follow the active Cursor chat model (roles using `inherit-parent` or `auto` never act as cross-vendor judges).
3. **Start a new session after editing rules.** Changes written to `~/.cursor/rules/pstack-models.mdc` take effect in **new** Cursor conversations, never retroactively in the active thread.

## Step 3: single-turn vs persistent Custom Mode in Cursor

Pick `/poteto-mode` from the `/` command menu in Cursor before typing your request:

- **Press `Enter` (single-turn trigger).** Attaches `/poteto-mode` to that message so the router picks one Playbook and builds your checklist, while letting the prompt fade over later turns.
- **Press `Option+Enter` on macOS or `Alt+Enter` on Windows (Custom Mode).** Pins `/poteto-mode` as a persistent Cursor Custom Mode in the agents window and Cursor CLI. It stays active across turns until you exit the mode.
- **Switch tasks mid-session.** In a persistent Custom Mode thread, type `new task` when starting an unrelated change so the router drops the previous Playbook and selects a fresh one.

For trivial one-line typos or pure Q&A, skip `/poteto-mode` to avoid unnecessary subagent dispatches and token spend. Use `/poteto-help` when you want read-only advice on which Skill or Playbook fits best.

## Step 4: Cursor-native capabilities in pstack

Unlike cross-host adapters, Cursor is the baseline platform for `pstack` and supports every host-specific capability natively without skip notices:

| Cursor feature | Role in `pstack` workflows | Practical benefit in Cursor |
| --- | --- | --- |
| `environment: "cloud"` subagents | Used by `/swarm` and parallel review steps by default | Runs each worker in an isolated cloud VM and branch so concurrent edits never collide on local ports or build outputs. |
| Cursor Projects coordinator | Optional read-only coordinator pattern across long tasks | Directs multiple cloud subagents and pulls historical context across project threads. |
| `/loop` command | Paired with `/poteto-mode` `autonomous-run` Playbook | Re-runs verification and fix iterations toward explicit finish predicates for hours without manual nudges. |
| Bugbot & Cursor Automations (`benny`) | Automated PR checks and Slack bug-triage webhook routines | Triage incoming reports, reproduce failures, and gate merges alongside the `babysit` and `shipping` Playbooks. |

For cross-host differences when teammates run Claude Code, Antigravity, Codex, GitHub Copilot, or shared `~/.agents/skills/` via [`pstack-all`](https://github.com/qiwihui/pstack-all) on the same repo, see [pstack-all multi-agent setup](./pstack-all.md) and [Specialized reference, cross-host setup, and glossary](../reference/04-specialized-reference-and-glossary.md).

## Step 5: core pstack skills to use in Cursor

Every Playbook pulls from the full catalog of [pstack skills](../reference/02-skills-reference.md). The commands below cover 90% of daily Cursor engineering work:

| Skill | When to invoke in Cursor | Core deliverable |
| --- | --- | --- |
| `/poteto-mode` | Any feature, bug fix, refactor, or investigation needing verification | Picks 1 of 22 Playbooks and enforces runtime proof before reporting done. |
| `/architect` | Multi-file interface or state-ownership changes | Compares two structural designs and locks down boundaries before coding. |
| `/tdd` | Reproducible bugs in repos with fast local tests | Captures a failing test first, applies the minimal fix, and shows passing output. |
| `/arena` | High-stakes implementation choices | Runs competing models in isolated directories and cross-judges the winner. |
| `/swarm` | Repetitive cross-file checks or sharded migrations | Fans out non-overlapping slices in cloud or local workers and merges findings. |
| `/interrogate` | Before opening or merging a complex PR | Multi-model adversarial review keeping only bugs backed by reproduction commands. |
| `/create-verification-skill` | Setting up a repo for repeatable Cursor runs | Generates a repo-local `/verify-<app>` Skill and feature map. |
| `/correct` | After two or more repeated agent mistakes | Encodes guardrails into types, lints, CI checks, and tests instead of long prose rules. |

## Common Cursor setup issues

| Symptom | Likely cause | Fix in Cursor |
| --- | --- | --- |
| Role changes did not apply | `~/.cursor/rules/pstack-models.mdc` is only read at session start | Open a fresh Cursor chat or agent session after running `/setup-pstack`. |
| Model rejected by `/setup-pstack` | Selected slug is unavailable on your active Cursor plan or org | Rerun `/setup-pstack` and pick only verified available slugs or `inherit-parent`. |
| Subagents conflict on local ports | Switched parallel tasks from cloud mode to shared local workspace | Keep `environment: "cloud"` for `/swarm`, or assign distinct branches via git worktrees. |
| Custom Mode stays on old task | Previous Playbook context remained pinned in the thread | Start your next prompt with `new task` or open a new chat window. |

## Where to go next

- Walk through a real `/setup-pstack` and `/poteto-mode` run step by step in [Quickstart: install, configure, and run your first verified task](../tutorials/01-first-verified-task.md).
- Browse all 36 commands and 2 built-in subagents in [pstack skills: all 36 Skills and 2 built-in Agents](../reference/02-skills-reference.md).
- Setting up Claude Code alongside Cursor? Read [pstack for Claude Code](./pstack-claude-code.md).
- Installing across Antigravity, Codex, GitHub Copilot, or shared `~/.agents/skills/`? Read [pstack-all multi-agent setup](./pstack-all.md).
- Tune token budgets and exit conditions in [Cost boundaries, upgrades, and troubleshooting FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md).
