---
title: "Overnight autonomous runs, pausing, and handover"
lang: "en"
version: "pstack v0.15.51"
part: "Part III · Parallel Collaboration, Shipping & Team Rollout"
chapter: "15"
canonical_html: "https://pstack.qiwihui.com/en/how-to/12-overnight-and-handover.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/12-overnight-and-handover.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Overnight autonomous runs, pausing, and handover

When you let an AI run on its own for hours, two failure modes show up fast. Without an objective finish condition, it stops early with a weak result. Or it leaves half-finished, uncommitted edits that force the next session to start over.

`pstack` breaks long runs into verifiable, interruptible, handoff-ready loops. This guide covers running single-task and multi-PR queues safely overnight, designing custom workflows for complex migrations, pausing cleanly or picking up another session's branch, and catching up quickly with four concrete commands when you return.

## Single-task overnight runs: `autonomous-run` and `/loop`

When you want an agent to keep iterating on one goal until it passes, state a checkable finish predicate (an objective test or script that passes or fails) under `/poteto-mode` and tell it not to stop. That routes to the `autonomous-run` playbook.

```text
/poteto-mode Fix the out-of-memory crash on large files in the order import endpoint. Keep going until done and do not stop. Done means the 50k-row CSV stress script passes 3 consecutive runs with peak memory under 256MB.
```

**What you will see next**:

1. **Lock the finish predicate first**: The agent records the verifiable finish condition before editing. When it hits a wall, it changes approach rather than loosening the check.
2. **Wake on schedule with `/loop`**: It uses the host's built-in `/loop` command (not a `pstack` skill) as a timer. While waiting on CI or merges, it pairs a watcher subagent with a longer fallback heartbeat; otherwise it matches the retest interval.
3. **Small commits and side fixes**: Each round applies the smallest evidence-backed change, verifies one unit at a time per `sequence-verifiable-units`, commits progress, and reverts dead ends. Broken skills or adjacent small bugs get separate PRs, and each round logs one row via `/show-me-your-work`. It stops only for irreversible actions, product choices, or true dead ends.

## Batch parallel shipping: `autopilot-full` and `autopilot-stack`

When you have a queue of PRs for multiple agents to execute in parallel, pick between two modes based on auto-merge and stacking permissions:

- **`autopilot-full` (parallel delivery with auto-merge for authorized queue items)**: A coordinator assigns one owner per PR, each branched directly off trunk (no stacking). After an owner runs `/deslop` and `/no-comments` and rebases onto latest trunk, an independent `/swarm` verification team that did not write the code runs live checks and audits. The coordinator polls hourly via `/loop 1h`, replaces stalled workers based on real push or log side effects, reports changes with `/ketchup` (or stays silent when nothing changed), and freezes everything read-only the moment you say stop. Authorized queue PRs auto-merge once latest trunk commits are confirmed safe.
- **`autopilot-stack` (stacked PRs allowed, all stop at human merge)**: Verification and `/loop` polling follow the same rules with two differences. First, it never auto-merges; every verified, green PR waits on its commit for your call. Second, dependent PRs may stack; when a lower PR updates, upper PRs rebase automatically and reuse prior proof if their `git patch-id` stays unchanged.

## Custom workflows when no playbook fits: `/figure-it-out`

For cross-module migrations or large work you plan to audit after stepping away when no standard playbook fits, run `/figure-it-out` so the agent designs the workflow before touching code.

```text
/figure-it-out Migrate the auth middleware from legacy sessions to stateless tokens without breaking desktop or mobile sign-in, and leave an auditable decision trail.
```

**What you will see next**:

1. **Frame scope and order by risk (Phases A and B)**: The agent sizes the work, writes a falsifiable finish predicate, splits independent units with highest unknown risk first, builds the harness and pre-change baseline before edits, and runs `/architect` only at irreversible forks. Multi-hour runs present the phase list before starting.
2. **Evidence loop and audit trail (Phases C to E)**: Every unit compares real artifacts against baseline for a `VERIFIED`, `NOT VERIFIED`, or `INCONCLUSIVE` verdict (missing evidence never counts as pass), logs each step via `/show-me-your-work`, and encodes recurring lessons into scripts or checks at the end.

## Pausing cleanly and taking over branches: `pause-safely` and `session-pickup`

### Pause safely with `pause-safely`

This playbook runs only when you explicitly ask to pause (it never triggers on its own when you told the agent to keep going). The agent finishes or reverts to a clean atomic boundary, cancels nested subagents, and never opens a PR or pushes unasked. It saves workspace edits into a clear `wip:` commit (noting a broken tree on line one if needed) and writes intent, verified progress, next steps, and key files to a resume note outside chat (such as `/tmp/auth-migration-resume.md`), linking to any existing `/show-me-your-work` log rather than duplicating it.

### Resume a prior branch with `session-pickup`

When starting a fresh session or handing off an unfinished branch, resume directly with `session-pickup`:

```text
/poteto-mode Take over branch feat/token-migration using resume note /tmp/auth-migration-resume.md per session-pickup, and finish the remaining migration.
```

**What you will see next**:

1. **Read only workspace-scoped history**: It inspects only the current workspace's `agent-transcripts/`, cloud session links, or pushed branch records, using a subagent to compress long logs.
2. **Pick up from the exact resume point**: It compares `git log` and `git diff` to separate completed work from remaining steps, treats the prior decision trail as authoritative instead of redoing finished work, and still verifies inherited claims against real artifacts before reporting done.

## Catch up fast and audit decisions when you return

After an overnight run or when returning to an older thread, copy and run these four commands directly:

```text
/ketchup
```

```text
/ketchup-video
```

```text
/show-me-your-work Audit decisions.tsv against this session's transcript, then run a cross-model subagent review and output the Attention section.
```

```text
/recall Catch me up on last week's order export and retry queue work, verify current git and PR state, and give me one recommended next step.
```

| Tool | When to use | Core output and behavior |
| --- | --- | --- |
| `/ketchup` | Returning after stepping away to make calls | Read-only summary of everything since your last message, visuals first, under 100 words of plain prose, plus every item waiting on you with evidence, risk, and recommendation. |
| `/ketchup-video` | Larger batches easier to watch than read | Same window as `/ketchup`, rendered as a short silent landscape subtitled slide video (such as `.mp4`) with the waiting action items as text underneath. |
| `/show-me-your-work` | Logging and auditing overnight decisions | Append-only `decisions.tsv` (timestamp, phase, decision, why, evidence pointer, result) where mistakes are superseded by new rows; audits itself against the transcript and runs a cross-vendor model review for the `Attention` section. |
| `/recall` | Rebuilding cross-chat context before starting | Searches recent workspace chats in parallel alongside Git, issues, and error history, checks live status, and returns a brief, tagged threads, and one next step. |

## Where to go next

- Return to PR creation, babysitting, and stacked merging: [Ship PRs, babysit CI, and merge safely](./11-pr-shipping-and-babysit.md)
- Encode overnight lessons into repository guardrails and personal skills: [Team standards and custom skills](./13-team-standards-and-custom-skills.md)
- Understand why durable memory lives in the codebase and the four stages to safe automation: [Architecture, adapters, and safe automation](../explanation/02-architecture-and-safe-automation.md)
