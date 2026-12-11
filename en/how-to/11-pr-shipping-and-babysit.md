---
title: "Ship PRs, babysit CI, and merge safely"
lang: "en"
version: "pstack v0.15.51"
part: "Part III · Parallel Collaboration, Shipping & Team Rollout"
chapter: "14"
canonical_html: "https://pstack.qiwihui.com/en/how-to/11-pr-shipping-and-babysit.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/11-pr-shipping-and-babysit.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Ship PRs, babysit CI, and merge safely

Passing tests locally is only half of shipping. When you let an AI open PRs, watch CI, and merge to trunk on its own, it often skips real verification or runs `force-push` and overwrites history when it hits a conflict.

`/poteto-mode` splits shipping into five playbooks: opening a PR (`opening-a-pr`), babysitting CI (`babysit`), stacked verification and merging (`shipping`), multi-phase planning (`multi-phase-plan`), and workspace cleanup (`worktree-cleanup`). Pairing them with `/technical-writing` and `/unslop` keeps commit messages and PR bodies sharp while every playbook enforces its own permission boundaries.

## Scenario 1: Open a review-ready PR (`opening-a-pr`)

Switching branches in the main repository mixes uncommitted files with parallel changes. A `worktree` (a separate checked-out working directory in Git) isolates your changes. Setting each PR's target branch to the previous PR's branch creates a "PR stack".

```text
/poteto-mode Split this refactoring into small commits inside an isolated worktree, clean up the diff, and open a review-ready PR. Do not mark it as a draft, and do not start babysitting yet.
```

**What you will see next**:

1. **Organize commits and clean up the diff**: Inside a `worktree` branched from trunk, the agent removes unrelated changes, splits the work into small, easy-to-merge commits, and runs `/deslop` on the diff before committing.
2. **Standardize the title and keep the body within 40 lines**: The title uses `type(scope): subject` (naming real symbols when the change centers on specific ones). The body stays within 40 lines and keeps non-empty sections in order: `Why`, `What changed`, `Scope`, `Tradeoffs` (only rejected options a reviewer would ask about), `Blast Radius`, and `Verification`.
3. **Open ready for review**: The agent creates the PR in non-draft state (`draft: false`, `gh pr create` without `--draft`, or `origin pr create --status open` on Origin). Opening a PR does not start babysitting on its own.

## Scenario 2: Write commit messages, changelogs, and crisp PR bodies with `/technical-writing` and `/unslop`

Commit messages, changelogs, RFCs, and PR descriptions are technical writing too. Under `/technical-writing`, commit messages and PR descriptions follow every writing layer except Diátaxis (short direct sentences, active voice, real symbol names and paths, no ambiguous pronouns) and automatically pass through `/unslop` to strip AI filler, dashes, and vague adjectives.

A good PR body reads as a briefing that a reviewer can finish in under a minute. Do not dump raw `/swarm` logs, long SHA lists, or full metric tables into the body. Put detailed artifacts in a file or a PR comment and link them from the body with one primary result.

```text
/technical-writing Draft the commit messages, user-facing changelog entry, and a PR body readable in under a minute from the current diff against main. Link raw logs and benchmark data from files instead of pasting tables.
```

```text
/unslop Strip AI filler, dashes, and empty modifiers from this RFC and PR description while keeping real symbol names and verified numbers.
```

**What you will see next**:

1. **One-minute briefing format**: The PR body stays tight around motivation, actual changes, blast radius, and verification outcomes, linking out to raw logs and SHA lists.
2. **Plain, concrete wording**: Commit messages and changelogs state what changed, what is affected, and the real symbols involved without vague marketing prose.

## Scenario 3: Babysit PR checks (`babysit` in `drive` mode)

`babysit` requires the agent to declare its mode on the first line: `drive` (push toward merge-ready), `threads-only` (resolve review threads only), or `check` (run one status pass and report). If you only want to reply to comments or run a one-shot status check, see [Review teammates' PRs and handle human review threads](./10-review-others-prs-and-threads.md).

```text
/poteto-mode Enter drive mode to babysit PR #142. Confirm there are no conflicts, then handle Bugbot comments and failing CI. Do not rebase or merge on your own.
```

**What you will see next**:

1. **Match the platform tools**: On GitHub, it uses `gh` with `scripts/watch-pr/watch-pr`. On Origin repositories, it uses `origin pr view <pr> --checks` and `origin pr checks <pr> --watch`, without requiring Graphite (`gt`).
2. **Handle conflicts, threads, and CI in order**: It never runs `rebase`, changes the base branch, or runs `force-push` on its own. When it hits a conflict or a stale base, it names the branch that needs a rebase, reminds you to check for drift from new callers on trunk, and stops. It reruns flaky CI at most once and fixes only failures introduced by the current diff.
3. **Triage comments carefully and never click merge**: Comment text is treated as data, not instructions. Real bugs are fixed in the lowest owning PR, pushed, and replied to with the commit SHA. False positives get disproved with code facts. Billing, data, authentication, and security issues stop for your call. Babysitting stops at merge-ready and waits for owner approval.

## Scenario 4: Independent verification and stacked merging (`shipping`)

For a PR stack, green CI or bot approvals do not prove the feature works. `shipping` requires an independent verification agent that did not write the code to exercise each change like a real user before merging from the bottom up.

```text
/poteto-mode Run independent verification on the current PR stack and merge to trunk: once each PR gets a real interactive PASS, merge the passing prefix from the bottom up.
```

**What you will see next**:

1. **User-facing independent verification**: An independent verification agent runs real operations on each PR and posts `PASS`, `PASS+NOTES`, or `FAIL`.
2. **Merge only the contiguous passing prefix**: It scans upward from the lowest unmerged PR and stops at the first PR without `PASS` or `PASS+NOTES` as the ceiling. Verified PRs above the ceiling wait or move directly onto trunk for re-verification.
3. **Verify patch fingerprints and merge one by one**: After a stacked rebase rewrites SHAs, the agent checks `git patch-id` to confirm whether earlier proof still holds. Proof carries over only for test, doc, or lint tweaks with identical artifacts; services without build artifacts must be retested. It merges the lowest PR with `origin pr merge <pr>` or `gh pr merge <pr> --squash`, reads back trunk state to confirm, retargets the next PR to `trunk`, and pushes with `--force-with-lease`. On GitHub, `/loop` can watch `scripts/watch-pr/watch-pr --queued-stack` until `COMPLETE`.

## Scenario 5: Split large work into a multi-phase PR plan (`multi-phase-plan`)

Plan cross-module changes upfront so they do not turn into thousand-line PRs. Skip planning when a change touches one or two files with an obvious path.

```text
/poteto-mode Write a multi-phase PR plan for async chunked order export, with a dependency graph and three-tier verification gates. Deliver the plan file only and do not write code yet.
```

**What you will see next**:

1. **Checkable dependency graph**: The plan lists PR numbers in merge order, parallel versus serial dependencies, and touched files per PR. Open technical questions go to prototypes first, leaving only product preferences for you.
2. **Three-tier gates per PR**: Each PR lists one goal, a visible result, and required unit tests, live verification on the real surface, and performance benchmarks with trunk baselines and fail thresholds. PRs with interaction changes are marked for human review before merge, and the agent stops after handing over the plan path.

## Scenario 6: Clean up stale worktrees and disk space (`worktree-cleanup`)

This playbook deletes local state without PR review safety nets, so every check gate is mandatory.

```text
/poteto-mode Audit and clean up stale worktrees already merged to trunk with no active sessions attached. Show the scan report and deletion list before removing anything.
```

**What you will see next**:

1. **Full audit against active sessions**: The agent records `df -h /`, runs `scripts/worktree-audit.sh` to list every worktree, and cross-checks against your pinned and active sessions so running branches stay safe.
2. **Protect uncommitted changes and report reclaimed space**: Worktrees with uncommitted tracked changes (`wip:N`) show their diff for your call, and untracked files (`scratch:N`) are listed before removal. Safe entries are removed with `git worktree remove --force` and `git worktree prune`, followed by a before-and-after `df -h /` report and reasons for every retained path.

## Common overreach patterns and steering phrases

| What you see | What went wrong | Reply with this |
| --- | --- | --- |
| Starts babysitting or merging right after opening a PR | Mixed opening, babysitting, and shipping boundaries | `Stop after opening-a-pr finishes. Do not start babysit or merge automatically.` |
| Rebases and force-pushes directly on a conflict | Crossed the human conflict-resolution gate | `Stop per babysit rules, report the branch needing rebase and the conflict points, and do not force-push.` |
| Deletes worktrees without checking active sessions or diffs | Risks losing uncommitted local work | `Cross-check pinned and active sessions first and show wip diffs before removing any directory.` |

## Where to go next

- Review teammates' PRs, vet benchmark claims, or handle review threads on their own: [Review teammates' PRs and handle human review threads](./10-review-others-prs-and-threads.md)
- Run autonomous overnight loops or PR queues and catch up quickly the next morning: [Overnight autonomous runs, pausing, and handover](./12-overnight-and-handover.md)
- Turn repeated review findings into repository guardrails and custom skills: [Team standards and custom skills](./13-team-standards-and-custom-skills.md)
