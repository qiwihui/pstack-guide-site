---
title: "Comparing pstack with mainstream AI engineering workflows"
lang: "en"
version: "pstack v0.15.51"
part: "Part III · Parallel Collaboration, Shipping & Team Rollout"
chapter: "18"
canonical_html: "https://pstack.qiwihui.com/en/explanation/03-comparing-ai-engineering-workflows.html"
markdown_url: "https://pstack.qiwihui.com/en/explanation/03-comparing-ai-engineering-workflows.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Comparing `pstack` with mainstream AI engineering workflows

Once a team moves past ad-hoc chat prompting, the next question is which engineering harness gives the most reliable results. Alongside `pstack`, several open-source workflows see broad adoption: Matt Pocock's `mattpocock/skills` (centered on `/grill-me`), `obra/superpowers`, `garrytan/gstack`, `EveryInc/compound-engineering-plugin`, and spec-driven tools such as `github/spec-kit` and `BMAD-METHOD`.

All of them reject unconstrained vibe coding, yet each optimizes a different bottleneck and stores lessons differently. Understanding where each one excels makes it easier to decide when to use `pstack` alone and when to combine strengths across tools.

## Overview of six mainstream workflows

| Framework | Entry point & signature commands | Strongest stage | How lessons persist | Best fit |
| --- | --- | --- | --- | --- |
| `pstack` (Lauren Tan) | Single `/poteto-mode` router loading 22 Playbooks, 36 Skills, and 24 Principles | Runtime proof, brownfield debugging/profiling, multi-model review (`/interrogate`, `/arena`), TLA+/Lean 4 | `/correct` 4-tier ladder: code structure, types, and tests first; prose rules last | Complex existing codebases, high-reliability shipping, teams needing bug/perf/refactor/overnight coverage in one system |
| `mattpocock/skills` (Matt Pocock) | `/grill-me` -> `/to-spec` -> `/to-tickets` -> `/tdd` -> `/code-review` | Pre-code interview along a decision tree with recommended answers until no ambiguity remains | `/grill-with-docs` writing ADRs and glossary entries to the repo | Ambiguous specs and unsettled API boundaries where alignment must happen before coding |
| `obra/superpowers` (Jesse Vincent) | `brainstorming` -> `writing-plans` -> `subagent-driven-development` -> TDD | Hard process gates: 2 to 5 minute atomic tasks, fresh subagent per task, strict red-green TDD | Modular Markdown skills and two-stage review (spec compliance, then code quality) | Test-backed repositories where strict TDD discipline stops agents from skipping tests |
| `garrytan/gstack` (Garry Tan / YC) | `/office-hours`, `/plan-ceo-review` -> `/review` -> `/browse`, `/qa` -> `/ship` | Product/CEO framing plus a persistent Chromium daemon (`/browse`) for live end-to-end UI QA | Role-based `SKILL.md` commands and evidence-backed PR/CHANGELOG shipping | Web/SaaS startups prioritizing browser-level verification and fast releases |
| `compound-engineering` (EveryInc) | `/ce-explain` -> `/ce-plan` -> `/ce-work` -> `review` -> `/ce-compound` | Post-task compounding loop that captures lessons so future planning pulls them automatically | `docs/solutions/` YAML-indexed notes plus repository instruction files | Long-lived product repos wanting searchable institutional knowledge to compound over time |
| `github/spec-kit` & `BMAD-METHOD` | `/specify` -> Plan -> Tasks (Spec Kit); multi-persona agile team (BMAD) | Spec-driven development (SDD) enforcing signed-off formal blueprints before code generation | Versioned Markdown spec artifacts or YAML agile blueprints | Greenfield 0-to-1 modules, multi-tool standardization across 40+ assistants (Spec Kit), or full agile role simulation (BMAD) |

## Deep dive: how each differs from `pstack`

### 1. Versus Matt Pocock's `/grill-me` (`mattpocock/skills`)

Both systems target the same root failure: letting an agent write code before expectations are clear.

`/grill-me` works through a dependency-ordered decision tree. It tracks the decision frontier, asks only questions whose prerequisites are settled, and includes a recommended answer for every item so human and agent eliminate hidden assumptions before running `/to-spec` and `/to-tickets`.

`pstack` also offers pre-code framing through `/in-your-own-words`, `/sharpen`, `/reframe`, and contract design, but draws a sharp line on technical choices: anything an experiment can settle should be tested via a minimal prototype rather than debated in chat, leaving only genuine product preferences for the human, then shifting most rigor to runtime verification and adversarial review.

They pair cleanly: run `/grill-me` first when product behavior is still vague, then hand the settled spec to `/poteto-mode` for implementation, verification, and PR delivery.

### 2. Versus `obra/superpowers`

Both frameworks isolate context with subagents, use `git worktree` branches, and plan before editing. Their main difference lies in TDD rigidity and task granularity.

`superpowers` makes red-green TDD an unbreakable rule (writing production code before a failing test requires deleting and restarting) and slices work into 2 to 5 minute tasks executed by fresh single-task subagents under a two-stage spec-and-quality review.

`pstack`'s `/tdd` adopts "prefer no new test over a bad test": write a failing test first when a lightweight local suite exists, but skip brittle mocked unit tests in heavy scaffolding or UI paths in favor of real runtime verification scripts (`/create-verification-skill`), alongside profiling (`trace-forensics`) and formal statecharts (TLA+ / Lean 4).

### 3. Versus `garrytan/gstack`

Both reject "compiles cleanly" as a finish line and require live runtime proof before shipping.

`gstack` packages startup engineering roles (`/office-hours`, `/plan-ceo-review`, `/plan-eng-review`, `/review`, `/qa`, `/ship`) together with a persistent local browser daemon (`/browse`), giving Web and SaaS teams an out-of-the-box browser QA workflow.

`pstack` stays runtime-agnostic as a general engineering harness: it integrates with browser checks when a project needs them, while also covering low-level latency profiling, formal concurrency proofs, and unattended multi-hour execution.

### 4. Versus `EveryInc/compound-engineering-plugin`

Both assume conversational memory fails across sessions and insist on capturing lessons back into the repository.

`compound-engineering` highlights `/ce-compound` as an explicit closing step, writing structured notes into `docs/solutions/` with YAML metadata and updating rule files so subsequent `/ce-plan` runs retrieve relevant past fixes.

`pstack`'s `/correct` follows a four-tier hierarchy that prioritizes structural code changes, type constraints, tests, and deterministic scripts first, treating written rules for the AI to read as the last resort. One focuses on searchable team documentation; the other focuses on mechanical prevention in code.

### 5. Versus `github/spec-kit` and `BMAD-METHOD`

Both represent the spec-driven school, replacing ad-hoc chat with explicit blueprint phases. `github/spec-kit` pairs a lightweight `specify` CLI and Markdown pipeline with over 40 coding assistants, while `BMAD-METHOD` orchestrates Architect, PM, Dev, and QA personas around YAML blueprints.

That structure fits greenfield 0-to-1 modules where formal documentation is an explicit deliverable. For everyday maintenance on existing systems, such as triaging a regression, profiling a slow endpoint, preserving external behavior during a refactor, or answering PR review threads, running a full specification cycle per task adds heavy overhead. `pstack`'s single-entry router loads only the matching Playbook on demand for faster task switching.

## How to choose and combine them

If you are picking one primary harness:

- **Daily brownfield engineering, performance tuning, and skeptical review**: start with `pstack`.
- **0-to-1 Web/SaaS product iteration centered on live UI QA**: consider `gstack`.
- **Strict unit-test-first discipline across greenfield or test-heavy repos**: check `obra/superpowers`.
- **Formal spec retention across mixed IDE/CLI stacks**: evaluate `github/spec-kit` or `BMAD-METHOD`.
- **Long-term searchable engineering knowledge base**: adopt patterns from `compound-engineering`.

In practice, teams often combine the strongest stage from each without maintaining two full pipelines:

1. **Upfront framing**: run `/grill-me` (or `gstack`'s `/office-hours`) when requirements and product edges are still fuzzy.
2. **Execution and verification**: pass the settled brief to `/poteto-mode` for prototypes, implementation, runtime checks, and `/interrogate` review.
3. **Durable learning**: turn repeatable coding mistakes into structural checks with `pstack`'s `/correct`, and capture broader domain or operational context in repo docs following `compound-engineering`.

## Where to go next

- Review single-entry routing and the four stages of safe automation: [Architecture and the four stages of safe automation](02-architecture-and-safe-automation.md)
- Lock contracts and prototypes before coding: [Design contracts, grilling assumptions, and prototypes](../how-to/03-design-contracts-and-prototypes.md)
- Encode recurring lessons into codebase guardrails: [Team standards, `/correct`, and custom Skills](../how-to/13-team-standards-and-custom-skills.md)
- Check when not to use heavy workflows and how to control cost: [When not to use pstack, cost control, and FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md)
