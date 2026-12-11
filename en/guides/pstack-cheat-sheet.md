---
title: "pstack Cheat Sheet: Commands, Playbooks, Principles, and Host Prefixes (v0.15.51)"
lang: "en"
version: "pstack v0.15.51"
part: "Host & Ecosystem Guides"
canonical_html: "https://pstack.qiwihui.com/en/guides/pstack-cheat-sheet.html"
markdown_url: "https://pstack.qiwihui.com/en/guides/pstack-cheat-sheet.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# pstack Cheat Sheet: Commands, Playbooks, Principles, and Host Prefixes (v0.15.51)

This one-page reference packs core slash commands, all 22 Playbooks by stage, the top 10 principle steering prompts, and prefix differences across all 6 supported hosts into a printable layout. For scenario-based recommendations, open [Skills Explorer and Skill Finder](https://pstack.qiwihui.com/en/tools/skills-explorer.html). For ready-to-save model config files, open [`pstack-models` Config Generator](https://pstack.qiwihui.com/en/tools/config-generator.html).

## Host install and prefix quick table

| Host runtime | Install command | Invocation prefix | Model config path |
| --- | --- | --- | --- |
| Cursor | `/add-plugin pstack` | `/poteto-mode` | `~/.cursor/rules/pstack-models.mdc` |
| Claude Code | `/plugin marketplace add qiwihui/pstack-all` and `/plugin install pstack@pstack-all` | `/pstack:poteto-mode` | `~/.claude/rules/pstack-models.md` or `.claude/pstack-models.md` |
| Antigravity | `npx pstack-all --only agy --yes` | `/poteto-mode` | `~/.gemini/config/pstack-models.md` (fallback `rules/pstack-models.md`) |
| Codex | `npx pstack-all --only codex --yes` | `$pstack:poteto-mode` or `/skills` | `${CODEX_HOME:-~/.codex}/pstack-models.md` |
| GitHub Copilot | `npx pstack-all --only copilot --yes` | `/pstack:poteto-mode` or bare name | `${COPILOT_HOME:-~/.copilot}/pstack-models.md` |
| Shared `~/.agents/skills/` | `npx pstack-all --only skills --yes` | Request `poteto-mode` explicitly | Add standing note in `AGENTS.md` or `GEMINI.md` |

## Core skills by engineering stage

| Stage | Primary commands | When to invoke |
| --- | --- | --- |
| Start, config, and framing | `/poteto-mode`, `/setup-pstack`, `/poteto-help`, `/sharpen`, `/reframe`, `/in-your-own-words` | Configure model tiers, pick a Skill safely, or clarify ambiguous requirements before editing |
| Understand unfamiliar code | `/how`, `/why`, `/teach`, `/recall` | Trace execution flow, look up commit rationale, pull prior session context, or inspect a module |
| Architecture and contracts | `/architect`, `/statechart`, `/typescript-best-practices` | Lock down module interfaces, verify concurrency invariants, or enforce strict TypeScript types |
| Bug fixes and optimization | `/tdd`, `/benchmark-checklist` | Lock in a failing behavioral test first, or validate speedup measurements before trusting numbers |
| Parallel work and reviews | `/arena`, `/swarm`, `/interrogate`, `/blast-radius`, `/no-comments` | Compete multiple designs, shard disjoint files, run adversarial diff attacks, or prune noise comments |
| Verification and repo standards | `/create-verification-skill`, `/correct`, `/no-prose`, `/reflect` | Package live app checks into a local Skill or encode recurring fixes into lints, types, and tests |
| Handover and writing quality | `/ketchup`, `/show-me-your-work`, `/technical-writing`, `/unslop` | Summarize long runs, inspect background progress, or strip filler prose from docs and PR descriptions |

## All 22 Playbooks grouped by stage

When you invoke `/poteto-mode`, the router selects one matching checklist from these five stage groups automatically:

| Stage group | Playbooks included (22 total) | Mandatory verification gate |
| --- | --- | --- |
| Research and triage | `investigation`, `runtime-forensics`, `trace-forensics` | Strictly read-only; back findings with source paths, live profiles, or trace queries |
| Design, build, and tune | `prototype`, `feature`, `refactoring`, `visual-parity`, `bug-fix`, `perf-issue`, `hillclimb` | Define data shapes or baselines first; prove behavior on the matching live surface |
| Delivery and PR shipping | `opening-a-pr`, `babysit`, `shipping`, `worktree-cleanup` | Resolve review threads, pass CI, obtain non-author Verdict, and preserve `git patch-id` |
| Autonomous and handover | `autonomous-run`, `autopilot-full`, `autopilot-stack`, `session-pickup`, `pause-safely`, `multi-phase-plan` | Require command-checkable finish predicates and leave resumable handoff state |
| Skill authoring and eval | `authoring-a-skill`, `eval` | Verify new Skills with blinded evaluation against a baseline run |

## Top 10 copy-ready principle steering lines

Paste one of these lines into chat whenever an agent drifts, guesses, or over-engineers:

1. **Stop build-only claims**: `Apply principle-prove-it-works. Do not stop at compilation or unit mocks; run the live flow and paste the actual output and diff.`
2. **Cut unnecessary abstractions**: `Apply principle-laziness-protocol. Delete extra wrappers and keep the smallest diff that solves the problem.`
3. **Define data shapes before logic**: `Apply principle-foundational-thinking. Name the core types, data structures, and shared concurrent state before editing logic.`
4. **Break out of failed fix loops**: `Apply principle-attack-the-premise. Write down the shared assumption behind the last two failed fixes and test it directly first.`
5. **Fix the first point of failure**: `Apply principle-fix-root-causes. Trace the bug back to where invalid state first originates instead of adding defensive guards.`
6. **Stop testing internal mocks**: `Apply principle-test-behavior-not-implementation. Test observable user behavior against real modules instead of mocking internal calls.`
7. **Keep validation at boundaries**: `Apply principle-boundary-discipline. Parse and validate external input at system entrypoints only, and keep core domain functions pure.`
8. **Delete legacy code in one wave**: `Apply principle-migrate-callers-then-delete-legacy-apis. Update every caller and remove old compatibility shims in the same change.`
9. **Isolate concurrent writers first**: `Apply principle-separate-before-serializing-shared-state. Give parallel workers separate directories or git worktrees before adding locks.`
10. **Turn repeat corrections into code checks**: `Apply principle-encode-lessons-in-structure. Encode this rule as a type, lint, or test check instead of adding another prose paragraph.`

## When to skip `/poteto-mode`

- One-line typo fixes, obvious config tweaks, or single-line copy adjustments.
- Pure concept questions or read-only lookups where no files change.
- Switching to an unrelated task in a persistent Cursor Custom Mode thread: send `new task` first to drop the previous Playbook.

## Where to go next

- Filter all 36 Skills and 2 Agents interactively in [Skills Explorer and Skill Finder](https://pstack.qiwihui.com/en/tools/skills-explorer.html).
- Generate host-specific model rules in [`pstack-models` Config Generator](https://pstack.qiwihui.com/en/tools/config-generator.html).
- Browse companion tools and worth-it decision rules in [pstack Companion Tools](./pstack-tools.md).
- Read complete lookup tables in [Playbooks reference](../reference/01-playbooks-reference.md), [Skills reference](../reference/02-skills-reference.md), and [Principles reference](../reference/03-principles-reference.md).
