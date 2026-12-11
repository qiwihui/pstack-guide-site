---
title: "pstack Companion Tools, Ecosystem Directory, and When to Use It (v0.15.51)"
lang: "en"
version: "pstack v0.15.51"
part: "Host & Ecosystem Guides"
canonical_html: "https://pstack.qiwihui.com/en/guides/pstack-tools.html"
markdown_url: "https://pstack.qiwihui.com/en/guides/pstack-tools.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# pstack Companion Tools, Ecosystem Directory, and When to Use It (v0.15.51)

`pstack` centers on one router, `/poteto-mode`, backed by 22 Playbooks, 36 functional Skills, 2 built-in Agents, and 24 Principles. Around that core plugin, upstream packages, a multi-agent installer, and interactive web tools on `pstack.qiwihui.com` solve cross-host setup, skill selection, model-sheet generation, and quick reference lookup.

## Official core and companion plugins

| Project or tool | Source | Core purpose | When to use it |
| --- | --- | --- | --- |
| [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack) | Official upstream plugin (Cursor and Claude Code) | Ships all 22 Playbooks, 36 Skills, 2 Agents, and 24 Principles | Standard installation inside Cursor (`/add-plugin pstack`) or Claude Code (`/plugin install pstack@cursor-plugins`) |
| `cursor-team-kit` | Official Cursor companion plugin | Adds `/deslop`, terminal automation (`control-cli`), and browser automation (`control-ui`) | Pair alongside `pstack` when you want pre-commit cleanup helpers and live UI or CLI verification tools |

## Multi-agent installer and cross-host ports

| Project or tool | Source | Core purpose | When to use it |
| --- | --- | --- | --- |
| [`qiwihui/pstack-all`](https://github.com/qiwihui/pstack-all) | Open-source multi-harness distribution and CLI (`npx pstack-all`, Node >= 20) | Mirrors upstream `pstack/` verbatim and builds adapted bundles plus `SessionStart` automatic routing hooks | Deploy `pstack` across **Antigravity** (omits top-level `agents/` to prevent 4x custom-agent quota billing), **Codex**, **GitHub Copilot**, **Claude Code**, **Cursor**, and shared **`~/.agents/skills/`** (Gemini CLI, DeepSeek Harness, Prime Agent) |

## Interactive web tools and guides on this site

All interactive pages below run purely in the browser against structured data extracted from `pstack` `v0.15.51` documentation, with no login or backend required:

- **Interactive Skills Explorer and Task Finder**: Open [Skills Explorer and Skill Finder](https://pstack.qiwihui.com/en/tools/skills-explorer.html) to pick a real engineering task for instant Skill and Playbook recommendations, filter all 36 Skills and 2 Agents, and switch command prefixes across all 6 hosts.
- **Online `pstack-models` Config Generator**: Open [`pstack-models` Config Generator](https://pstack.qiwihui.com/en/tools/config-generator.html) to pick your host runtime, reasoning budget (`large`, `medium`, or `small`), review panel size (2 or 3 seats), and `SessionStart` hook mode, then copy or download the exact config file and CLI command.
- **One-Page Printable Cheat Sheet**: Read [pstack Cheat Sheet](./pstack-cheat-sheet.md) for a compact overview of commands, all 22 Playbooks, top principle steering prompts, and host prefix switching ready to print as PDF.
- **Host setup guides and 9-language handbook**: Jump directly to [pstack-all Multi-Agent Setup](./pstack-all.md), [pstack for Cursor](./pstack-cursor.md), [pstack for Claude Code](./pstack-claude-code.md), or the [English Handbook Home](../README.md).

## Match your problem to the right tool

| What you need right now | Open this tool or guide | What you get |
| --- | --- | --- |
| Installed `pstack` and unsure which of the 36 Skills fits your task | [Skills Explorer and Skill Finder](https://pstack.qiwihui.com/en/tools/skills-explorer.html) | Scenario-based recommendations plus copy-ready prompts with the right host prefix |
| Generating `~/.cursor/rules/pstack-models.mdc` or Antigravity `trigger: always_on` headers without syntax mistakes | [`pstack-models` Config Generator](https://pstack.qiwihui.com/en/tools/config-generator.html) | Complete rule file, exact destination path, panel concurrency summary, and install command |
| Installing `pstack` on Codex, GitHub Copilot, Antigravity, or Gemini CLI | [pstack-all Multi-Agent Setup](./pstack-all.md) | One-command setup via `npx pstack-all` and `SessionStart` hook configuration |
| Keeping essential commands and steering lines on one printable page | [pstack Cheat Sheet](./pstack-cheat-sheet.md) | Stage-by-stage command map, 22 Playbooks summary, and print stylesheet |
| Comparing `pstack` with `/grill-me`, Superpowers, `gstack`, or Spec Kit | [Comparing `pstack` with mainstream AI engineering workflows](../explanation/03-comparing-ai-engineering-workflows.md) | Clear comparison of strengths, persistence models, and how to combine them |

## Is `pstack` worth using? (Decision matrix)

Because `/poteto-mode` dispatches isolated subagents, enforces behavioral tests, and requires live runtime proof before declaring done, it spends more tokens and wall-clock time than plain chat. Use this table to decide when `pstack` earns its overhead:

| Situation | Worth using `pstack`? | Why and practical rule |
| --- | --- | --- |
| Multi-file features, cross-module refactors, or unfamiliar codebases | Yes | `/architect`, `/how`, and `foundational-thinking` lock data shapes before edits start |
| Reproducing subtle bugs, concurrency races, or latency regressions | Yes | Enforces live reproduction, `/tdd`, `/statechart`, or `hillclimb` evidence before closing |
| High-stakes PR review and encoding recurring team mistakes | Yes | `/interrogate` filters for reproducible defects and `/correct` hardens types, lints, and tests |
| Single-line typos, copy tweaks, or quick factual Q&A | Skip `/poteto-mode` | Regular chat finishes in seconds without subagent dispatch overhead |
| Early product ambiguity before requirements are decided | Pair `/grill-me` first | Resolve product questions upfront, then hand the settled spec to `/poteto-mode` |
| Strict single-turn token budgets or throwaway one-off scripts | Skip or downshift budget | Use plain chat, or rerun `/setup-pstack` on `small` with 2-seat review panels |

## Where to go next

- Complete your first verified run end to end in [Quickstart: install, configure, and run your first verified task](../tutorials/01-first-verified-task.md).
- Inspect all 6 host installations and model rule paths in [Specialized reference, cross-host setup, and glossary](../reference/04-specialized-reference-and-glossary.md).
- Tune budgets and troubleshoot rule or quota issues in [Cost boundaries, upgrades, and troubleshooting FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md).
