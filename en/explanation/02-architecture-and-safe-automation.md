---
title: "Architecture, adapters, and safe automation"
lang: "en"
version: "pstack v0.15.51"
part: "Part III · Parallel Collaboration, Shipping & Team Rollout"
chapter: "17"
canonical_html: "https://pstack.qiwihui.com/en/explanation/02-architecture-and-safe-automation.html"
markdown_url: "https://pstack.qiwihui.com/en/explanation/02-architecture-and-safe-automation.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Architecture, adapters, and safe automation

Understanding how `pstack` works under the hood comes down to three ideas: how the router protects a finite context window, how model routing and host adapters keep workflows portable across tools, and why engineering memory must live in the codebase before unattended automation becomes safe.

## The `/poteto-mode` lazy-loading router and subagent isolation

Local `pstack` v0.15.51 ships 60 skill directories (36 task [pstack skills](../reference/02-skills-reference.md) and 24 `principle-*` rules), 22 playbooks, and 2 built-in agents. Preloading all of them into every chat degrades reasoning in two ways: unrelated rules compete for attention, and real source files and error logs get compressed out too early. That is the exact failure `guard-the-context-window` prevents.

To avoid that bloat, `/poteto-mode` acts as a lightweight router of roughly a hundred lines:

- **Silent by default**: Aside from `/setup-pstack`, skills declare `disable-model-invocation: true`, so installing the plugin injects nothing into ordinary turns. Rules load only when you invoke a skill explicitly or a matched playbook reaches that step.
- **Single-turn versus persistent mode**: Pressing Enter on `/poteto-mode` attaches it to one message and lets it fade over later turns. Starting it as a Custom Mode (Option+Enter on Mac, Alt+Enter on Windows, or Use as Mode) keeps the router active across turns until you exit; saying `new task` matches a fresh playbook mid-chat.
- **Clear four-layer boundaries**: The router carries only a one-line trigger index for the 24 principles. It reads a full principle file only when its condition fires (such as reading `attack-the-premise` after two failed attempts on the same hypothesis) and cites only principles actually read in that run.

| Component | Count and path | Core responsibility | When it enters context |
| --- | --- | --- | --- |
| Playbook | 22 files in `poteto-mode/playbooks/` | Defines step order and verification gates | Only 1 matched file loads into the checklist |
| Principle | 24 dirs under `principle-*` | Constrains engineering tradeoffs and proof | One-line index in router; full text on trigger |
| Skill | 36 standalone skill dirs | Encapsulates specialized actions like review or design | Loaded on explicit call or playbook step |
| `poteto-agent` | Built-in subagent in `agents/` | Handles heavy work in an isolated thread | Spawned when delegating research, edits, or review |

The main thread and `poteto-agent` form a two-layer boundary. Generic subagents do not see slash-command standards and drift easily. `poteto-agent` starts with a first-line instruction to read `worker.md`, loads `poteto-mode`'s `SKILL.md` and host adapter rules, and reads leaf principles on demand. For large logs, multi-file scans, or parallel reviews, the parent passes file paths rather than pasting raw dumps, and the subagent returns only compact findings and proof. Fresh tasks spawn fresh subagents by default, reusing an existing worker only when preserving uncommitted edits, an isolated workspace, or a live process.

## Role-based model routing and multi-host adapters

Running every step on the deepest reasoning tier slows down batch checks and inflates token spend, while running lightweight models everywhere breaks complex architecture and debugging work. `/setup-pstack` maps 9 roles (marked `# defaults: 3`) across three groups: 5 core engineering and judgment roles (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose`), 3 multi-model review and judge roles (`arena runners`, `interrogate reviewers`, `arena cross-judge pool`), and 1 mechanical execution and verification role (`swarm workers`).

Three budgets (`large` at `xhigh`, `medium` at `high`, `small` at `medium`) cap every role at `xhigh` and shift effort along `xhigh > high > medium > low`. The cross-judge pool picks a vendor different from the parent model in list order (models from the same vendor never cross-judge each other). Roles set to `inherit-parent` or `auto` follow the parent chat model and never serve as judges.

Because `pstack` skills are written with Cursor tool names, a host adapter (harness) translates tools, model fields, and host-specific capabilities across platforms:

| Adaptation area | Cursor (native baseline) | Claude Code | Antigravity |
| --- | --- | --- | --- |
| Command syntax | Unprefixed, such as `/poteto-mode` | Prefixed with `pstack:`, such as `/pstack:poteto-mode` | Unprefixed, such as `/poteto-mode` |
| Model rule file | `~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md` | `~/.gemini/config/rules/pstack-models.md` (requires `trigger: always_on`) |
| Model selection | Exact slug or `inherit-parent`/`auto` | Mapped via Claude Code adapter | Four tier enums `inherit`, `pro`, `flash`, `flash_lite` (never Cursor slugs) |
| Subagents and isolation | `Task`, `poteto-agent`, `environment: "cloud"` | Mapped via Claude Code adapter | `invoke_subagent`, `self`/`research`/`poteto-agent`, `Workspace: "branch"` or `"share"` |
| Host-only features | Native `/loop`, Bugbot, Automations | Prints a one-line skip note and continues | Prints `Skipped in Antigravity:` for Automations or absent Bugbot checks; uses `gh` for PRs |

Explicit degradation keeps one engineering process working across multiple hosts. Capabilities with native equivalents map cleanly (such as `gh pr create` in Antigravity and independent role-prompted review agents), while strictly host-specific steps skip transparently without stalling the workflow.

To distribute this workflow to additional agent runtimes without modifying upstream files, [`pstack-all`](https://github.com/qiwihui/pstack-all) mirrors `cursor/plugins/pstack` verbatim (60 Skills and 2 Agents) and builds five target bundles from standalone adapters: `claude-code`, `antigravity`, `codex`, `copilot`, and shared `~/.agents/skills/` (`skills`). Harnesses with hook support bundle a `SessionStart` script that injects the `poteto-mode` routing instruction and validates model-sheet overrides with POSIX `awk`. Because Antigravity bills plugin custom agents under `agents/` at 4x the standard quota rate, the Antigravity bundle omits top-level `agents/`, moves agent prompts into `references/agents/`, and routes subagents through built-in `self` and `research`.

## Codebase as durable memory and the four stages to safe automation

Chat windows are ephemeral. Once you open a new thread, compress context, or spawn parallel workers, verbal reminders vanish and fresh agents copy whatever nearby code they open. Following `encode-lessons-in-structure`, durable engineering memory lives in five repository carriers: architectural and static checks, project-local verification skills, refined skills and rule tables, reusable control scripts built under `build-the-lever`, and auditable `decisions.tsv` logs.

Running overnight loops before a repository can verify itself only multiplies rework. Safe unattended automation requires stepping through four stages in order:

1. **Direct verification**: Walk the real path yourself or supervise an agent end to end first so you know what real outputs and failure signals look like, never substituting a green build or pure mocks.
2. **Reproducible workflow**: Give the agent the same verification signals you rely on by packaging checks into a local verification skill or small control CLI (`build-the-lever`) so every step proves itself.
3. **Codebase as shared memory**: Lock repeated mistakes into types, lints, and module boundaries and delete misleading legacy code so handovers never depend on chat history. See [Team standards and custom skills](../how-to/13-team-standards-and-custom-skills.md) for the exact steps.
4. **Safe unattended automation**: Only after the first three stages hold should you run overnight loops or queues with checkable finish predicates. Pair them with `make-operations-idempotent` (read current state before applying deltas, swap files atomically, clean stale locks) so crashes and retries converge to one valid state. See [Overnight autonomous runs, pausing, and handover](../how-to/12-overnight-and-handover.md) for the exact prompts.

## Where to go next

- Revisit why verification precedes parallel scaling: [Why verification precedes scale](./01-why-verification-precedes-scale.md)
- Apply overnight loops, pausing, and handovers in practice: [Overnight autonomous runs, pausing, and handover](../how-to/12-overnight-and-handover.md)
- Encode repeated mistakes into repo structure and custom skills: [Team standards and custom skills](../how-to/13-team-standards-and-custom-skills.md)
- Check cost boundaries, exit criteria, and troubleshooting FAQs: [Cost boundaries, upgrades, and troubleshooting FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md)
- Compare pstack with `/grill-me`, Superpowers, gstack, and spec-driven workflows: [Comparing pstack with mainstream AI engineering workflows](./03-comparing-ai-engineering-workflows.md)
