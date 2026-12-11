---
title: "pstack for Claude Code: Install, /pstack:* Commands, and Setup (v0.15.51)"
lang: "en"
version: "pstack v0.15.51"
part: "Host & Ecosystem Guides"
canonical_html: "https://pstack.qiwihui.com/en/guides/pstack-claude-code.html"
markdown_url: "https://pstack.qiwihui.com/en/guides/pstack-claude-code.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# pstack for Claude Code: Install, /pstack:* Commands, and Setup (v0.15.51)

`pstack` (`v0.15.51`) runs inside Anthropic Claude Code through the official `cursor/plugins` marketplace and the `docs/harness/claude-code.md` adapter tree (`harness/pstack/`). Every core engineering workflow stays intact: 22 Playbooks routed by `/pstack:poteto-mode`, all 36 functional [pstack skills](../reference/02-skills-reference.md), 2 built-in subagents (`poteto-agent` and `comment-sicko`), and 24 engineering Principles. Because Claude Code namespaces plugin commands and disables third-party auto-updates by default, setup requires three extra steps compared to Cursor.

## Step 1: add the marketplace and install pstack

In Claude Code, run these two commands in sequence to register the Cursor plugins marketplace and install `pstack`:

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

Claude Code pulls a generated copy of `pstack` from `harness/pstack/` inside the repository, including the `claude-code.md` adapter that translates Cursor tool references into Claude Code native tools and subagents. If you also want `SessionStart` automatic routing hooks or one installer across Antigravity, Codex, GitHub Copilot, and Claude Code, install via [`qiwihui/pstack-all`](https://github.com/qiwihui/pstack-all) (`/plugin marketplace add qiwihui/pstack-all` then `/plugin install pstack@pstack-all`, or `npx pstack-all --only claude --yes`).

## Step 2: enable automatic updates for third-party marketplaces

By default, Claude Code leaves automatic updates turned off for third-party plugin marketplaces, which pins your installation to the exact version you first fetched. Keep `pstack` current with either option:

- **Turn on auto-update in the UI.** Run `/plugin`, open the **Marketplaces** tab, select `cursor-plugins`, and choose **enable auto-update**.
- **Update manually from the terminal.** Whenever a new `pstack` release lands, run:

```bash
claude plugin update pstack@cursor-plugins
```

After upgrading across minor releases, rerun `/pstack:setup-pstack` once so your model rules file reflects any updated default roles or budgets.

## Step 3: use /pstack:* commands and configure ~/.claude/rules/pstack-models.md

Claude Code automatically prefixes every plugin Skill and agent with `pstack:`. Whenever a guide or Playbook mentions `/<skill>`, invoke it as `/pstack:<skill>` in Claude Code:

| Purpose | Cursor command | Claude Code command |
| --- | --- | --- |
| Main workflow router | `/poteto-mode` | `/pstack:poteto-mode` |
| Configure models & reasoning budget | `/setup-pstack` | `/pstack:setup-pstack` |
| Read-only skill & prompt advisor | `/poteto-help` | `/pstack:poteto-help` |
| Architecture design before editing | `/architect` | `/pstack:architect` |
| Behavior-first bug reproduction | `/tdd` | `/pstack:tdd` |
| Multi-model adversarial diff review | `/interrogate` | `/pstack:interrogate` |
| Competing parallel implementations | `/arena` | `/pstack:arena` |
| Convert repeated lessons into repo checks | `/correct` | `/pstack:correct` |

When you run `/pstack:setup-pstack`, it inspects models available in your Claude Code session, lets you pick a reasoning budget (`large`, `medium`, or `small`), and writes your role configuration to:

```text
~/.claude/rules/pstack-models.md
```

Open a **new** Claude Code session after running `/pstack:setup-pstack` so the updated rules take effect. Keep routine single-line edits outside `/pstack:poteto-mode`, and check [Architecture, adapters, and safe automation](../explanation/02-architecture-and-safe-automation.md) for how the four-layer lazy router keeps context usage lean.

## Step 4: Claude Code vs Cursor feature parity

Almost all engineering capabilities run identically across both tools. Only strictly Cursor-hosted services differ:

| Capability | Behavior in Claude Code | Notes |
| --- | --- | --- |
| 22 Playbooks, 36 [pstack skills](../reference/02-skills-reference.md), 24 Principles | Full parity | Routed through `/pstack:poteto-mode` using the same verification gates. |
| `poteto-agent` & `comment-sicko` | Full parity | Dispatched automatically by `/pstack:poteto-mode` and `/pstack:no-comments`. |
| Multi-model `/arena`, `/swarm`, `/interrogate` | Works with configured models | Configured per role inside `~/.claude/rules/pstack-models.md`. |
| Cursor Bugbot, Automations (`benny`), Cloud Agent Dashboard | Graceful skip with one-line note | Claude Code adapter prints a single skip line for Cursor-only steps and continues cleanly. |

## Step 5: run your first verified task with /pstack:poteto-mode

Test the full loop on a small local endpoint or module task with explicit runtime evidence required:

```text
/pstack:poteto-mode Reproduce why GET /api/health returns 500 when the cache is empty, define the fallback data shape first, add a behavior test, start the local server, run curl to prove HTTP 200 before reporting done, and paste the output.
```

Unlike vanilla prompts that stop after editing files or running mocked unit tests, `/pstack:poteto-mode` enforces live verification before declaring completion. Browse all 36 commands in the [pstack skills](../reference/02-skills-reference.md) reference to see what else loads on demand.

## Common Claude Code setup issues

| Symptom | Likely cause | Fix in Claude Code |
| --- | --- | --- |
| `/poteto-mode` is unrecognized | Missing `pstack:` namespace prefix | Type `/pstack:poteto-mode`, `/pstack:setup-pstack`, or `/pstack:poteto-help`. |
| `pstack` stays on an old version | Auto-update is disabled for third-party marketplaces | Enable auto-update under `/plugin` -> **Marketplaces** -> `cursor-plugins`, or run `claude plugin update pstack@cursor-plugins`. |
| New model budget does not take effect | `~/.claude/rules/pstack-models.md` changed inside an existing thread | Start a fresh Claude Code session after saving the rules file. |
| Step mentions Bugbot or Cursor Automations | Playbook reached a Cursor-only host integration | Expect a one-line skip note from `docs/harness/claude-code.md`; PRs and local checks continue normally. |

## Where to go next

- Complete the full end-to-end onboarding tutorial in [Quickstart: install, configure, and run your first verified task](../tutorials/01-first-verified-task.md).
- Inspect all 36 Skills and 2 Agents in [pstack skills: all 36 Skills and 2 built-in Agents](../reference/02-skills-reference.md).
- Compare with Cursor installation and Custom Mode shortcuts in [pstack for Cursor](./pstack-cursor.md).
- Installing across Antigravity, Codex, GitHub Copilot, or shared `~/.agents/skills/`? Read [pstack-all multi-agent setup](./pstack-all.md).
- Review adapter internals and cross-host mappings in [Specialized reference, cross-host setup, and glossary](../reference/04-specialized-reference-and-glossary.md).
