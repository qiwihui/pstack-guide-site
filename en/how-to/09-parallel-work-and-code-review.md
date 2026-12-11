---
title: "Parallel development and multi-angle code review"
lang: "en"
version: "pstack v0.15.51"
part: "Part III · Parallel Collaboration, Shipping & Team Rollout"
chapter: "12"
canonical_html: "https://pstack.qiwihui.com/en/how-to/09-parallel-work-and-code-review.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/09-parallel-work-and-code-review.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Parallel development and multi-angle code review

When a single AI writes code along one line of thought, it often picks the wrong structure at the first step or fixes an immediate error while missing downstream side effects. Splitting work across independent agents running in parallel exposes design blind spots earlier.

This guide focuses on parallel design and pre-release review on your own branch, covering six `pstack` tools. Use `/arena` to pit competing implementations against each other and merge the best parts, `/swarm` to run batch checks in parallel, and `/interrogate` for an evidence-only adversarial review. Use `/blast-radius` to verify hidden impact boundaries, `/no-comments` with `comment-sicko` to strip comments that hide bad code, and `/typescript-best-practices` to tighten type constraints. To review a teammate's PR or handle external review threads, see [Review teammates' PRs and handle human review threads](./10-review-others-prs-and-threads.md).

## Scenario 1: Pit competing implementations and merge the best parts (`/arena`)

When a module has no single standard solution, such as refactoring authentication middleware or designing a job retry queue, `/arena` gives you a safer path than a single generation pass. It first defines a **rubric**, which is a small set of acceptance criteria scored objectively. Multiple models then implement the change independently in isolated workspaces, and a cross-model judge scores every candidate against that rubric. Finally, the lead agent selects the clearest base branch and grafts strong ideas from the other candidates by hand.

```text
/arena Design an idempotency validation layer for the order refund flow. It must support concurrent deduplication and out-of-order payment callbacks, and include standalone unit tests. Each candidate should state its design tradeoffs first, then score and merge based on extensibility and boundary clarity.
```

**What you will see next**:

1. **Set the rubric and isolate workspaces**: The agent lists 3 to 6 scorable criteria and follows `separate-before-serializing-shared-state`, assigning each candidate its own Git worktree or output directory so edits do not overwrite shared state.
2. **Implement in parallel and cross-score**: Candidate agents start at the same time and record the alternative approaches they rejected. Once they finish, read-only judge agents score each item on the rubric and recommend a base branch.
3. **Graft the best parts and verify**: The lead agent reads every branch, picks the easiest branch to maintain, and copies one or two strong ideas from the other candidates into it by hand. If candidates mostly agree, it adopts the consensus directly. If they diverge too far, it tightens the requirements and reruns. It finishes by running tests against the final code.

## Scenario 2: Shard coverage and run batch tasks in parallel (`/swarm`)

`/arena` answers who writes one task best. `/swarm` handles cases where many similar checks or independent subtasks take too long in a single thread. You can split the work into non-overlapping shards, such as grouping by directory or endpoint, or have multiple agents race under an upfront selection rule such as `first pass`, `rank all`, or `best-of`.

Concurrent execution also follows `separate-before-serializing-shared-state`. Give each worker its own file, branch, or result directory and merge only when reading the outputs. Serialize access structurally with a lockfile, a single writer, or sequential phases only when one shared write target is a true invariant, never by relying on prompt instructions.

```text
/swarm Check whether all 12 admin endpoints under src/api/ at commit 8f3a21c enforce admin role validation and pagination limits. Split the work into 4 module shards in parallel, and attach a reproduction command and response for every defect found.
```

**What you will see next**:

1. **Lock the scope and commit anchor**: The agent sets completion conditions and grouping rules. When a task involves verification or performance measurement, the prompt records the exact Git commit SHA and sampling rules.
2. **Report independently**: Each subagent returns only a `PASS`, `ISSUES`, or `BLOCKED` status with runtime evidence. When it finds problems, it lists every provable defect.
3. **Aggregate into a summary table**: Any result missing the commit SHA or measurement scope gets sent back for one rerun. If it still misses those details, the lead agent records it as a check gap rather than a pass, then outputs a summary table and a one-line issue list.

## Scenario 3: Adversarial bug hunting and impact analysis (`/interrogate` and `/blast-radius`)

Before merging a PR, code that "looks fine" often hides subtle defects. `pstack` splits pre-release deep self-review into two steps:

- **`/interrogate` (adversarial review)**: The agent first restates the change intent with `/in-your-own-words`, then copies branch diffs and uncommitted changes into separate worktrees. Review agents must run real tests or reproduction scripts to prove a defect breaks the intended behavior. Style nitpicks and unverified guesses get dropped.
- **`/blast-radius` (impact analysis)**: This check hunts for breakage that `grep` cannot find, such as internal dependency behavior under pinned versions, async microtask and component unmount timing, database fields, JSON wire formats, or cross-language reads and writes. It identifies the single critical fact that keeps the change safe and runs a script against real code to verify it.

```text
/interrogate Review the payment callback changes on the current branch against main, and keep only defects reproduced by a real command. Then run /blast-radius to verify whether serialization formats and async retries affect downstream reconciliation jobs.
```

**What you will see next**:

1. **Keep only reproduced evidence**: `/interrogate` reruns every reproduction command, keeps only reproducible findings that violate intent, merges findings that share one root cause, and reports how many guesses it dropped. If nothing breaks, it reports no verified findings and leaves the code untouched.
2. **Replace verbal guarantees with live checks**: `/blast-radius` states how far it proved the critical safety fact (from verbal claim or file line to running a script or reproducing in the live app), separates confirmed risks from cleared checks, and attaches the cheapest pre-merge regression script. For wide changes, it runs `/arena` across multiple models.

## Scenario 4: Strip noise comments and tighten TypeScript types

AI-generated code often leaves process narration, commented-out dead code, or `eslint-disable` and `@ts-ignore` directives that hide real errors. When you run `/no-comments`, the `comment-sicko` subagent scans the changed files or the diff against `main` and allows only five comment categories: license headers, external dependency quirks confirmed via `/why` or surrounding context, `// prettier-ignore` or pure formatting directives, public API doc comments, and links to issues or RFCs. It deletes everything else and flags bad workaround code as `MUST KILL`.

The lead agent audits the report and blocks out-of-scope edits. If a structural refactor is needed, it calls `/architect` first and fixes the root cause. When it hits a "do not remove" constraint comment, it proposes encoding the rule in types, tests, or CI first, and removes the comment only after you confirm the code landed.

For `.ts` and `.tsx` files, pair this with `/typescript-best-practices` to catch mistakes at compile time:

- **Discriminated unions**: Distinguish states with a `kind` tag and add `const _exhaustive: never = x;` in the `switch` default branch so missing cases fail compilation.
- **Boundary validation at the edge**: Treat external input as `unknown` and parse it at the entry point with a schema library (such as `z.infer`) into domain types or branded types, keeping `any`, `Record<string, unknown>`, and `as` casts out of inner modules.
- **Valid shapes and real tests**: Use `[T, ...T[]]` for non-empty arrays, prefer object parameters outside hot paths, and replace heavy mocking and `console.log` with real tests and structured logs. For the full 16 TypeScript rules, see [Specialized reference and glossary](../reference/04-specialized-reference-and-glossary.md).

```text
/no-comments Check the newly added comments and lint suppressions on this branch. After cleanup, audit the type definitions in src/billing/ with /typescript-best-practices to remove any and unnecessary as casts.
```

**What you will see next**:

1. **Clear noise before fixing root causes**: `comment-sicko` only deletes noise comments and marks `MUST KILL` workarounds without editing business logic. The lead agent reviews the report, applies minimal root-cause fixes, and summarizes deleted lines, restored items, and constraints to encode.
2. **Tighter types without behavior drift**: Entry points parse external input cleanly, misleading type guards disappear, and real tests confirm behavior stays unchanged.

## Common pitfalls and steering phrases

| What you see | What it actually means | Reply with this |
| --- | --- | --- |
| `/interrogate` reports naming nits and hypothetical risks | The review drifted into opinions without running commands | `Follow interrogate rules and drop every item without a real command and failing output.` |
| `/blast-radius` only lists callers and verbal assurances | It only ran grep and never tested the hidden safety fact | `Name the single safety fact this change relies on, then run a script against real code to prove it.` |
| `/no-comments` removes a comment and adds an extra `if` null check | A local patch masked the root cause flagged by `MUST KILL` | `Do not add defensive null checks or workarounds. Fix or refactor the root cause flagged by comment-sicko.` |

## Where to go next

- Review incoming PRs, vet performance claims, and respond to review threads: [Review teammates' PRs and handle human review threads](./10-review-others-prs-and-threads.md)
- Open a PR, babysit checks, and merge safely after self-review: [Ship PRs, babysit CI, and merge safely](./11-pr-shipping-and-babysit.md)
- Look up all 16 TypeScript rules in full: [Specialized reference and glossary](../reference/04-specialized-reference-and-glossary.md)
