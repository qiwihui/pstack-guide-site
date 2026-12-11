---
title: "Cost boundaries, upgrades, and troubleshooting FAQ"
lang: "en"
version: "pstack v0.15.51"
part: "Part III · Parallel Collaboration, Shipping & Team Rollout"
chapter: "19"
canonical_html: "https://pstack.qiwihui.com/en/how-to/14-cost-boundaries-and-troubleshooting.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/14-cost-boundaries-and-troubleshooting.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Cost boundaries, upgrades, and troubleshooting FAQ

`pstack` trades extra tokens and wall-clock time for subagents, independent verification, and multi-model review panels. Running the full workflow on a one-line fix burns quota and slows you down for no gain.

This guide gives you four operational guardrails: when to skip or exit `/poteto-mode`, how to keep token and model costs in check, how to use `/poteto-help` for zero-execution routing and FAQ troubleshooting, and what to verify when upgrading to `v0.15.51`.

## When not to use `/poteto-mode` and how to exit

Save `/poteto-mode` for tasks that genuinely need strict verification, multi-step planning, or changes that are costly to reverse. Stay in plain chat for:

- **Small, obvious edits**: fixing typos, tweaking a single config line, applying one clear rename, or simple formatting.
- **Pure exploratory Q&A**: quick syntax checks, concept lookups, or reading a few lines without editing code or shipping an engineering verdict.

If you started `/poteto-mode` as a persistent Custom Mode (Option+Enter on Mac, Alt+Enter on Windows, or Use as Mode), use any of three ways to step out:

1. Exit the Custom Mode in the UI to return to plain chat.
2. Stay in the same chat when switching goals by saying `new task` to match a fresh playbook, or tell the agent that this turn does not need the mode.
3. For one-off rigor, start `/poteto-mode` with plain Enter instead so it attaches to one message and fades naturally on later turns.

## Keep token and model costs in check

Extra token spend in `pstack` comes from subagents and review panels. Tighten costs with four direct levers:

1. **Lower the reasoning budget or split chat and worker models**: Rerun `/setup-pstack` and switch from the default `large` (`xhigh`) budget to `medium` (`high`) or `small` (`medium`). Keeping a strong model in the main chat with cheaper, faster models in code or worker roles is a practical split.
2. **Shorten review panel lists**: Every entry in `arena runners` or `interrogate reviewers` spawns one subagent, including `auto` or `inherit-parent` aliases. Trimming a three-model panel to two cuts panel spend by a third immediately.
3. **Use `auto` or `inherit-parent` to follow the chat model**: Setting non-critical roles to `auto` or `inherit-parent` omits a dedicated model override so subagents run on your parent chat model instead of pulling a heavier slug.
4. **Delegate routine checks and `/swarm` to faster tiers**: Assign `swarm workers` to a faster tier (`flash` or `flash_lite` in Antigravity for mechanical scans and batch checks) and reserve deep reasoning for root-cause debugging and architecture calls.

```text
/setup-pstack Lower the default budget to medium and trim interrogate reviewers to two models while keeping my custom code role overrides.
```

## Zero-cost routing and troubleshooting with `/poteto-help`

When you are unsure which skill fits or how to configure a workflow, ask `/poteto-help` first. It returns an answer, one copy-paste prompt, and a source link **without starting the work**, so you do not spend workflow tokens before confirming the plan.

```text
/poteto-help I want to review a teammate's small PR and vet their claimed speedup. Which two commands should I use? Give me the recommendation and prompts only, and do not start the work.
```

When a run goes wrong or a host setup misbehaves, match the symptom in this FAQ:

| Symptom | Cause | Fix |
| --- | --- | --- |
| `/poteto-mode` stopped applying after a few turns | Started with plain Enter, which attaches to one message only | Start it as a Custom Mode (Option+Enter on Mac, Alt+Enter on Windows), or prefix each new task with `/poteto-mode`. |
| A side question was treated as the next step of the last task | Still inside the active playbook context | Say `new task`, or state that this turn does not need the mode. |
| New model choices from `/setup-pstack` had no effect | The model rule loads only on new sessions | Open a fresh chat and rerun the task. |
| Token spend is much higher than expected | High reasoning budget or wide review panels | Rerun `/setup-pstack` on `medium` or `small`, shorten panel lists, and skip `/poteto-mode` for trivial edits. |
| A skill did not load automatically | Every skill except `/setup-pstack` sets `disable-model-invocation: true` | Type `/<skill>` explicitly, or let `/poteto-mode` invoke it from a playbook step. |
| `/poteto-mode` is not found in Claude Code | Claude Code namespaces plugin commands with a prefix | Use the `pstack:` prefix, such as `/pstack:poteto-mode` and `/pstack:setup-pstack`. |
| Model rules are ignored in Antigravity | Antigravity does not read `.mdc` and drops rules missing `trigger: always_on` | Confirm `~/.gemini/config/rules/pstack-models.md` exists with `trigger: always_on` in YAML frontmatter. |
| Parallel subagents overwrote each other's files | Multiple writers shared one working directory | Give each writer its own Git worktree, or run them in isolated branch or cloud workspaces. |
| Worktree lockfile or directory conflict errors | Stale locks or leftover worktrees from an aborted run | Run `git worktree list` to verify no live session owns it, then clean via `worktree-cleanup` and `git worktree prune`. |
| An overnight run stayed busy but finished nothing | `/loop` was given a duration instead of a pass/fail check | Replace the timer goal with a command-checkable finish predicate (such as green tests and zero legacy callers). |
| The reply claimed success from a green build alone | Violated the `prove-it-works` principle | Reply: `Apply prove-it-works and show me the real command output, live flow, or stored state.` |
| Subagent timeout or quota exhaustion | Oversized shards or exhausted top-tier model quota | Split `/swarm` into smaller shards, rerun `/setup-pstack` on a lower tier, or check remaining quota before retrying the single step. |
| Antigravity consumes quota at a 4x rate | Top-level `agents/` in a plugin triggers 4x custom-agent quota billing | Install via [`pstack-all`](https://github.com/qiwihui/pstack-all) (`npx pstack-all --only agy --yes`), which omits top-level `agents/` and routes subagents through built-in `self` and `research`. |
| Want to disable `pstack-all` `SessionStart` routing injection | Hook-enabled bundles inject routing instructions on session start by default | Add `session hook: off` to your model sheet or set `PSTACK_SESSION_HOOK=off` (validated role overrides still apply). |

## Upgrade and migration notes

After updating the plugin, run four quick checks to confirm your local configuration matches the current release:

1. **Check the installed version**: Inspect `plugin.json` (`.antigravity-plugin/plugin.json` in Antigravity) to confirm `v0.15.51`. In Claude Code, third-party marketplaces disable auto-update by default; enable auto-update or trigger an update from the `/plugin` marketplace tab. For multi-agent installs managed by [`pstack-all`](https://github.com/qiwihui/pstack-all), rerun `npx pstack-all --yes` (or `--only <ids>`) to sync updates.
2. **Rerun `/setup-pstack` to migrate legacy rules**: Legacy `# budget: unlimited` lines migrate automatically to `large` (no role runs above `xhigh`). Pre-`# defaults: 3` default entries and retired role lines are cleaned up while your intentional overrides stay intact.
3. **Verify host adapter rule paths**: Cursor reads `~/.cursor/rules/pstack-models.mdc` (`alwaysApply: true`), Claude Code reads `~/.claude/rules/pstack-models.md` (`pstack-all` also checks `.claude/pstack-models.md`), and Antigravity reads `~/.gemini/config/rules/pstack-models.md` (with `trigger: always_on` and only `inherit`, `pro`, `flash`, `flash_lite`, never Cursor slugs; `pstack-all` checks `~/.gemini/config/pstack-models.md` first). Codex and GitHub Copilot under `pstack-all` read `${CODEX_HOME:-~/.codex}/pstack-models.md` and `${COPILOT_HOME:-~/.copilot}/pstack-models.md`.
4. **Open a fresh session to verify**: Start a new chat after rewriting the rule and send one `/poteto-help` check before launching real work.

## Where to go next

- Revisit upfront prompt framing and one-line steering: [Frame prompts and steer runs](./01-frame-prompts-and-steer.md)
- Understand lazy loading, model routing, and cross-host adapters in depth: [Architecture, adapters, and safe automation](../explanation/02-architecture-and-safe-automation.md)
- Compare pstack with `/grill-me`, Superpowers, gstack, and spec-driven workflows: [Comparing pstack with mainstream AI engineering workflows](../explanation/03-comparing-ai-engineering-workflows.md)
- Look up specialized setups and terminology: [Specialized reference and glossary](../reference/04-specialized-reference-and-glossary.md)
