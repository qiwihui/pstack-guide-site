---
title: "pstack-all: Install pstack Skills on Antigravity, Codex, Copilot, and Other Agents (v0.15.51)"
lang: "en"
version: "pstack v0.15.51"
part: "Host & Ecosystem Guides"
canonical_html: "https://pstack.qiwihui.com/en/guides/pstack-all.html"
markdown_url: "https://pstack.qiwihui.com/en/guides/pstack-all.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# pstack-all: Install pstack Skills on Antigravity, Codex, Copilot, and Other Agents (v0.15.51)

[`pstack-all`](https://github.com/qiwihui/pstack-all) mirrors upstream [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack) (`v0.15.51`, 60 Skills and 2 Agents) with zero source modifications, and generates multi-harness plugin trees, `SessionStart` automatic routing hooks, and a zero-dependency CLI installer (`npx pstack-all`, Node >= 20). Use it to run `pstack` across **Antigravity**, **Claude Code**, **Codex**, **GitHub Copilot**, **Cursor**, and shared **`~/.agents/skills/`** tools such as Gemini CLI, DeepSeek Harness, and Prime Agent.

## Step 1: install across detected agents with npx pstack-all

Run [`pstack-all`](https://www.npmjs.com/package/pstack-all) directly with `npx`, install it globally with `npm install -g pstack-all`, or execute `node bin/pstack-all.mjs` from a local clone:

```bash
npx pstack-all            # interactive picker on a TTY
npx pstack-all --list     # show supported harnesses and CLIs on PATH
npx pstack-all --yes      # install into every detected CLI on PATH
```

By default, `--yes` excludes `skills` (`~/.agents/skills/`) so Codex does not load every Skill twice alongside its native plugin. Pass explicit flags to target one agent or workspace:

| Flag | Behavior |
| --- | --- |
| `--only <ids>` | Install selected harnesses (`agy,claude,codex,copilot,skills`) |
| `--workspace <dir>` | Install into `<dir>/.agents/plugins` (`agy`) or `<dir>/.agents/skills` (`skills`) |
| `--symlink` | Symlink the plugin directory instead of copying (`agy`) |
| `--cli` / `--copy` | Force `agy plugin install` or direct file copy for Antigravity |
| `--dry-run` | Print planned steps without modifying files or running commands |

## Step 2: per-agent installation and invocation

Pick the command sequence for your specific agent runtime:

| Agent runtime | Installation command | Invocation and notes |
| --- | --- | --- |
| Antigravity | `npx pstack-all --only agy --yes` (or `agy plugin install ./harness/pstack/antigravity` or `./scripts/install-antigravity.sh`) | Omits top-level `agents/`, places agent prompts under `references/agents/`, and routes subagents through built-in `self` and `research` to avoid Antigravity's 4x quota billing for plugin custom agents. Invoke `/poteto-mode` without a prefix. |
| Claude Code | `/plugin marketplace add qiwihui/pstack-all` then `/plugin install pstack@pstack-all` (or `npx pstack-all --only claude --yes`) | Adds a `SessionStart` routing hook on top of upstream parity. Invoke commands with the `pstack:` prefix, such as `/pstack:poteto-mode`. |
| Codex | `codex plugin marketplace add qiwihui/pstack-all` then `codex plugin add pstack@pstack-all` (or `npx pstack-all --only codex --yes`) | Uses `.agents/plugins/marketplace.json` and `harness/pstack/codex/`. Invoke skills with `$pstack:<name>` or `/skills`. |
| GitHub Copilot (CLI and App) | `copilot plugin marketplace add qiwihui/pstack-all` then `copilot plugin install pstack@pstack-all` (or `npx pstack-all --only copilot --yes`) | Uses `.github/plugin/marketplace.json` and `harness/pstack/copilot/`. Load skills by bare name or `/pstack:<name>`. |
| Shared `~/.agents/skills/` (Gemini CLI, DeepSeek Harness, Prime Agent) | `npx pstack-all --only skills --yes` (add `--workspace <dir>` for repo-local install) | Symlinks each skill folder into `~/.agents/skills/`. Has no `SessionStart` hook, so invoke `poteto-mode` explicitly or add a standing note in `AGENTS.md` or `GEMINI.md`. |
| Cursor | Register `qiwihui/pstack-all` via `.cursor-plugin/marketplace.json`, or run `/add-plugin pstack` | Uses upstream `pstack/` directly with native `/poteto-mode` and Custom Mode support. |

## Step 3: SessionStart routing hook and model sheets

All plugin harnesses with hook support (`claude-code`, `antigravity`, `codex`, `copilot`) bundle a `SessionStart` hook that injects the `poteto-mode` routing prompt and validates role overrides with POSIX `awk` from each runtime's model sheet:

- **Antigravity**: `~/.gemini/config/pstack-models.md` (falls back to `~/.gemini/config/rules/pstack-models.md`).
- **Claude Code**: `.claude/pstack-models.md`, `${CLAUDE_CONFIG_DIR:-~/.claude}/rules/pstack-models.md`, or `${CLAUDE_CONFIG_DIR:-~/.claude}/pstack-models.md`.
- **Codex**: `${CODEX_HOME:-~/.codex}/pstack-models.md`.
- **GitHub Copilot**: `${COPILOT_HOME:-~/.copilot}/pstack-models.md`.

To disable automatic `SessionStart` routing injection while keeping validated role overrides where supported, add `session hook: off` to your model sheet or set the `PSTACK_SESSION_HOOK=off` environment variable.

## Step 4: runtime verification status

The `pstack-all` test suite (`npm run check` and `npm test`) verifies generated manifests, adapter coverage, relative links, model-sheet parsing, and hook scripts across all targets:

| Runtime | Verification status in `pstack-all` |
| --- | --- |
| Cursor and Claude Code | Upstream tree and generated manifests validated; Claude `SessionStart` hook tested locally. |
| Antigravity | Adapter terms, omitted `agents/`, `SessionStart` JSON output, and global or workspace installers verified locally. |
| Codex and GitHub Copilot | Manifests, marketplace entries, adapter coverage, and `SessionStart` hooks tested locally; live third-party `codex` and `copilot` CLIs were not executed in the test environment. |
| Shared `~/.agents/skills/` | Symlink installer and relative adapter paths (`./references/skills-adapter.md` and `../poteto-mode/references/skills-adapter.md`) verified locally; live Gemini CLI, DeepSeek Harness, and Prime Agent sessions were not executed there. |

## Where to go next

- Complete the full onboarding walkthrough in [Quickstart: install, configure, and run your first verified task](../tutorials/01-first-verified-task.md).
- Compare all six host setups and rule paths in [Specialized reference, cross-host setup, and glossary](../reference/04-specialized-reference-and-glossary.md).
- Read host-specific tips in [pstack for Cursor](./pstack-cursor.md) and [pstack for Claude Code](./pstack-claude-code.md).
- Inspect source adapters, sync scripts, and tests at [qiwihui/pstack-all](https://github.com/qiwihui/pstack-all).
