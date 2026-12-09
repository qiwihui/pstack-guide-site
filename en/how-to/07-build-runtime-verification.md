---
title: "Build repeatable runtime verification skills for your project"
lang: "en"
version: "pstack v0.15.51"
part: "Part II · Daily Engineering & Verification Workflows"
chapter: "10"
canonical_html: "https://pstack.qiwihui.com/en/how-to/07-build-runtime-verification.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/07-build-runtime-verification.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Build repeatable runtime verification skills for your project

Every time you start a new AI conversation, the agent acts like it is seeing your repository for the first time. It does not know how to start local services, where test accounts come from, or how to simulate real user clicks and commands. As a result, it often stops after running unit tests or leaves orphan processes holding local ports.

`pstack` provides two companion skills for this. `/create-verification-skill` builds a project-specific driving and evidence manual right inside your repository as a local skill named `/verify-*`. `/maintain-verification-skill` checks your source code and reruns checks on a live instance after business logic changes, keeping your verification docs aligned with actual behavior.

## Generate a project verification manual with `/create-verification-skill`

Run `/create-verification-skill` in any repository where agents repeatedly verify web pages, HTTP APIs, or CLI tools. Here, a "harness" is a scriptable tool like Playwright, `curl`, or a pseudo-terminal (PTY) that drives your app on behalf of a user.

```text
/create-verification-skill Generate a local verification skill for the ticket management portal in this repository. The main interface is the web admin portal (plus a set of CLI import commands). It needs to start local services from an empty data directory, verify ticket creation and status transitions, and save screenshots and terminal logs as evidence.
```

**What you will see next**:

1. **Read the repository before asking questions.** The agent checks startup scripts, test configs, and docs to answer five questions: what interface users actually touch (Surface), how to start locally (Run), what tool drives it (Drive), what evidence to capture (Observe), and whether multiple instances can run side by side (Isolate). It only asks you what the code cannot answer, such as missing local credentials or external keys. If the current code fails to boot, it fixes startup or reports the blocker instead of writing steps against broken code.
2. **Generate a skill for the next unfamiliar agent.** The generated file lives at `.cursor/skills/verify-<app>/SKILL.md` (or `.agents/skills/verify-<app>/SKILL.md` in Antigravity) and contains six fixed sections:
   - **Launch**: Startup commands from an empty data directory to a fully ready state, including migrations, seed data, and real readiness signals; short-lived CLIs build once and open a fresh terminal session per run.
   - **Doctor**: A single read-only health check command to verify the running instance, build version, port ownership, and login state.
   - **Drive**: Action steps based on real button labels, ARIA roles, route paths, or command prompts rather than fragile screen coordinates.
   - **Evidence**: Rules requiring real user paths, capturing both actions and resulting state (including file writes or database rows), and specifying where proof is saved.
   - **Cleanup**: Stops only processes started by the run and cleans temporary data, never killing processes by name and always keeping evidence files intact after cleanup.
   - **Helpers**: Executable permissions on helper scripts plus usage instructions in the main doc.
3. **Initialize the feature map.** The agent creates `features/README.md` as an index along with 3 to 5 core feature files, each using four fixed sections: `Sub-features`, `How to get to it (user POV)`, `Driving it with <harness>`, and `Gotchas`. If missing seed data blocks a flow, the agent marks it failed and documents why in `Gotchas` instead of weakening checks.
4. **Run one full end-to-end check before delivery.** The agent runs Launch, Doctor, at least one feature drive, evidence capture, and Cleanup, then verifies evidence survived cleanup. If that proof fails, do not use the generated output.

## Call `/verify-*` during daily development

Once your verification manual is generated and passes its trial run, reference it inside `/poteto-mode` tasks when building features or fixing bugs, or call the generated command directly (for example, `/verify-order-portal` for a project named `order-portal`):

```text
/verify-order-portal Verify "ticket assignment" and "status transitions" against the feature map, and save before-and-after screenshots plus database change records.
```

**What you will see next**:

1. The agent runs the `Doctor` check from the manual, then follows the user entry points and driving commands in `features/` for the requested flows.
2. If a page button, API field, or CLI flag differs from the feature map, it stops and reports the exact mismatch or failure evidence instead of guessing a workaround path.

## Design internal CLIs and ops scripts for humans and agents (`build-the-lever`)

Committing the verification skill is step one; next, apply the `build-the-lever` principle. Whenever agents across sessions keep writing throwaway scripts to click through the UI, seed test data, or inspect database state, stop paying that token tax and commit a small control CLI that `/verify-*` calls instead.

An internal control CLI that both humans and agents use reliably has six traits:

- **A few composable subcommands**: each command does real work instead of exposing dozens of thin wrappers.
- **`--dry-run` on destructive actions**: preview impact before wiping state, rolling back batches, or sending notifications.
- **Progressive feature discovery**: subcommands reveal specialized options gradually rather than dumping every flag at once.
- **Actionable error messages**: errors tell the caller what flag to fix or what prerequisite command to run next.
- **Rich `--help` text**: clear flags, preconditions, and minimal runnable examples.
- **Machine-readable JSON output**: a `--json` flag so agents parse structured fields cleanly instead of fragile regexes.

While building that lever, make local dev setup repeatable too: include seeded data, fixed test users, and one command that brings the environment up identically every time. Ask the agent to build it directly:

```text
/poteto-mode Agents keep writing throwaway scripts to seed ticket fixtures and inspect transition state. Apply build-the-lever to add a small control CLI (with seed, reset, and inspect subcommands) supporting --help, --json, and --dry-run on reset, then wire it into /verify-order-portal and prove it works live.
```

## Keep your feature map in sync with `/maintain-verification-skill`

As business code evolves, feature maps and driving scripts fall out of date (known as doc drift). Run `/maintain-verification-skill` at least once a day (ideally on a scheduled automation) or after major updates so the agent aligns docs with source code and reruns full live verification.

```text
/maintain-verification-skill Audit the verification skill in this repository, check the new batch export endpoint and permission error messages, update outdated feature map entries, and run a full live pass.
```

**What you will see next**:

1. **Strict edit boundary: never touch application code.** Edits stay strictly inside the verification skill directory (`SKILL.md`, `features/`, and helper scripts). Wrong docs or stale scripts get fixed; real app regressions are logged as product defects without editing app code or weakening docs to hide them.
2. **Audit source in parallel first, then run every feature live.** After checking `features/README.md`, read-only subagents audit each feature file in parallel against source code, then the main agent drives **every feature** live, leaving evidence intact and zero stray processes.
3. **Three clear outcomes only:** `clean` (full coverage with no edits and no PR), `changed` (one PR containing only live-verified doc or script fixes), or `blocked` (names the missing permission, env var, or external dependency with no PR).

## Common mistakes and how to correct them

| What you see | What went wrong | Reply with this message |
| --- | --- | --- |
| The agent stops after writing docs with no live run proof | It delivered an untested draft | `Follow step 4 of create-verification-skill: run a full pass of Launch, Doctor, Drive, evidence capture, and Cleanup, and confirm evidence files remain after cleanup.` |
| During maintenance, it edits application code or removes failing steps | It crossed the verification-directory edit boundary | `Maintenance must not edit application code or weaken acceptance paths. Log any product regression separately as a product gap, and fix only docs or scripts inside the verify directory.` |
| Two instances collide and scramble local state | Isolation checks failed to block driving a shared instance | `This app does not support parallel instances. Update Doctor and isolation rules in SKILL.md to explicitly refuse reusing a running shared instance.` |

## Where to go next

- Plug your new `/verify-*` command straight into everyday debugging in [Investigate and fix bugs with `/poteto-mode`](04-investigate-and-fix-bugs.md).
- For concurrency races and state-machine edge cases that live runs rarely hit, continue to [Catch concurrency and state machine bugs with formal verification and statecharts](08-formal-verification-and-statecharts.md).
- To standardize team rules and package more repository skills, read [Codify team standards, TypeScript rules, and custom skills](13-team-standards-and-custom-skills.md).
- To see why reliable verification must come before scaling parallel agents, check [Why verification must precede scale](../explanation/01-why-verification-precedes-scale.md).
