---
title: "Profile bottlenecks and optimize performance with /poteto-mode"
lang: "en"
version: "pstack v0.15.51"
part: "Part II · Daily Engineering & Verification Workflows"
chapter: "09"
canonical_html: "https://pstack.qiwihui.com/en/how-to/06-profile-and-optimize-perf.html"
markdown_url: "https://pstack.qiwihui.com/en/how-to/06-profile-and-optimize-perf.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Profile bottlenecks and optimize performance with `/poteto-mode`

When you ask an AI to optimize slow code directly, it often adds a quick cache layer or tweaks a loop, and it may even claim a big speedup without measuring. Optimization without measurement often fails to help and can introduce subtle bugs.

In `pstack`, performance work follows the `explain-the-number` principle: before trusting, reporting, or acting on any performance number, identify the real bottleneck limiting it and rule out measurement mistakes or silent errors. Use `perf-issue` to fix a single slow endpoint or job, `trace-forensics` to inspect saved profile files, `hillclimb` to run multi-round tuning, and `/benchmark-checklist` to vet every set of numbers.

## Scenario 1: Fix a slow endpoint or job (`perf-issue`)

When an endpoint or job is clearly slow, state the symptom and your target directly. The agent first captures a baseline trace (a recording of latency and call distribution under real load before optimization, used as the reference for before-and-after comparison), then locates and fixes the bottleneck.

```text
/poteto-mode The order summary endpoint GET /api/orders/summary has a P95 latency of 900 ms, and the target is under 250 ms. Capture a baseline trace first and check it with benchmark-checklist, then locate and fix the bottleneck following the performance optimization workflow, and finally compare the before-and-after trace artifacts.
```

**What you will see next**:

1. **Capture and verify the baseline first.** The agent runs the matching control skill to capture a baseline trace, checks that the trace is trustworthy with `/benchmark-checklist`, and uses that data to locate the bottleneck.
2. **Work through the 7 optimization rules in order.** The agent tests changes strictly from lowest to highest change cost, and stops as soon as a lighter fix meets the target instead of rewriting algorithms blindly:
   1. **Do nothing.** Remove work whose result nobody uses instead of making it faster.
   2. **Do it once, not repeatedly.** Reuse or cache results that were already computed.
   3. **Do less.** Shrink the processing scope, fields, or batch size.
   4. **Do it later.** Defer work with lazy loading until it is actually needed.
   5. **Do it out of sight.** Move work to an async background task or precompute it in advance.
   6. **Do it in parallel.** Run independent slow steps concurrently.
   7. **Do it more cheaply.** Only switch algorithms or data structures if the first six steps still miss the target.
3. **Verify each unit and compare artifacts.** For changes across function boundaries, the agent runs `/architect` first to lock the structure, hands implementation to a subagent, verifies each unit, and captures a post-fix trace. It loads both trace files into SQLite to compare them. Inconclusive results or measurements on the wrong code path fail verification. The final report states the baseline value, post-fix value, percentage change, and trace file paths.

**When you only know it is "slow" but not where**: a description like "the list page lags once there is a lot of data, especially while scrolling" is hard to turn into acceptance criteria. Use `/reframe` first to turn the symptom into something measurable:

```text
/reframe The list page lags once there is a lot of data, especially while scrolling. It is fine with little data.
```

It separates the likely causes (too many rendered nodes, recomputing on every scroll, long tasks blocking the main thread), says which metric to measure for each, and gives you the matching terms, such as "virtualized list" and "long task". Once you pick the most likely cause, write a `/poteto-mode` prompt with a baseline and a target value in the format above.

## Scenario 2: Analyze saved trace files (`trace-forensics`)

Unlike `runtime-forensics`, which attaches to a live process, `trace-forensics` inspects **saved local trace artifacts** (such as `.cpuprofile`, `.json.gz`, `.heapsnapshot`, or hang dump files). It reads existing data only and does not rerun the program.

```text
/poteto-mode Follow the trace-forensics workflow to analyze artifacts/worker.cpuprofile. Find the slowest call paths along with their source files and line numbers. Give diagnostic conclusions only, and do not modify any code.
```

**What you will see next**:

1. **Parse in an isolated subagent.** For large trace files, the agent dispatches a subagent to load samples, stack frames, or nodes into SQLite for querying, then returns only a concise summary to the main conversation so raw data does not fill the context window.
2. **Locate hotspots and retainer chains.** For latency, the agent builds the hot call tree. For memory leaks, it follows the GC retainer chain (the reference path blocking garbage collection) back to the source. For hang dumps, it identifies blocked threads and what they are waiting on.
3. **Map to source code and state confidence.** Hot stack frames map to files and line numbers via symbol information, and the agent notes any missing symbols honestly. If paired before-and-after files exist, the agent compares them to confirm. With only a single trace, it labels the finding as the strongest hypothesis supported by the trace and returns a read-only diagnosis without editing code.

## Scenario 3: Run multi-round metric optimization (`hillclimb`)

When the goal is not a one-off fix but driving a core metric down to a target threshold, use the `hillclimb` loop. It enforces strict single-step experiment discipline: **change one hypothesis per round and measure once; keep and commit the change alone only when the metric clears the noise floor and all regression checks pass, otherwise revert completely**. It never stacks unverified edits.

```text
/poteto-mode The nightly billing settlement job currently has a median runtime of 48 seconds. The target is to tune it iteratively until runtime drops by over 50%, running at least 10 rounds. Follow the hillclimb workflow: build and freeze the measurement harness first, and log every attempt in decision.tsv.
```

**What you will see next**:

1. **Calibrate and freeze the measurement harness.** The agent picks a realistic workload that reproduces the slowdown, locks a single metric and direction, and sets a stop rule pairing target improvement with a minimum round count to prevent stopping early on noise. The harness must pass high/low sensitivity checks and `/benchmark-checklist`, print error counts and actual work done, before freezing it. Subsequent rounds take the median across multiple runs behind an all-green regression gate.
2. **Maintain a decision log.** Using `/show-me-your-work`, the agent maintains an uncommitted `decision.tsv` file that logs each round's hypothesis, change, before-and-after metrics, regression status, and keep-or-revert decision.
3. **Iterate and break through plateaus.** Each round proposes a concrete hypothesis grounded in architecture (following the 7-rule order, without stopping early until the stop condition is met). Non-conflicting hypotheses go to subagents in separate worktrees for parallel exploration. At a plateau, the agent switches rule categories, combines near-threshold wins, or simplifies code, always keeping correctness and simplicity ahead of raw numbers.

## Check every set of numbers with `/benchmark-checklist`

`/benchmark-checklist` is the working form of the `explain-the-number` principle. `perf-issue` and `hillclimb` run it automatically; invoke it directly whenever you ran a benchmark outside them, plan to put a speedup number in a PR, or want to test someone else's claim that looks too good to be true (see [Review others' PRs, triage threads, and vet speedup claims](10-review-others-prs-and-threads.md) when reviewing teammates' numbers):

```text
/benchmark-checklist Vet the 40% order-export speedup claim before it goes into the PR: confirm the active limiter, production tuning on both sides, and 5-round alternating medians and spread.
```

Even for a quick single-run sanity check, verify items 4 and 7 and state that only one run took place. Before running, write down your expected claim, read what the script's timer actually measures, and check machine load and core count with `uptime` and `nproc`. Then answer these 7 questions using actual run evidence:

1. **Why is it not twice as fast?** Identify the limiter capping throughput (such as single-core CPU, I/O, syscalls, or a saturated load generator). Runs with a profiler attached do not count toward final results.
2. **Did both sides run with production settings?** Release builds, batch transactions, connection pools, and cache warm/cold state must match so default settings do not masquerade as code differences.
3. **Did the result beat physical limits?** Check bandwidth, compute bounds, and Amdahl's cap (removing a 10% step gives at most about an 11% overall speedup). Exceeding the bound means real work was skipped.
4. **Were there silent errors?** Count failure rates and validate output correctness. Fast error exits often create fake speedups.
5. **Is the result reproducible?** Run at least 5 alternating A/B rounds and inspect the median and spread. Differences smaller than the noise mean no measurable difference.
6. **Does it matter end to end?** Pair microbenchmarks with end-to-end latency under realistic data volume and concurrency to confirm local gains reduce real wait time.
7. **Did the work actually run inside the timed window?** Confirm requests reached the server, the code read and wrote the data, and the code consumed the results, ruling out uniterated generators, unawaited async calls, or dead-code elimination.

Lead the final report with the verdict (faster, slower, no measurable difference, or inconclusive), followed by numbers with units, round counts, spread, and the active limiter. If you cannot name the limiter or one side ran untuned, mark the verdict inconclusive.

## Where to go next

- If a slowdown also involves intermittent failures or an idle CPU spin in a live process, return to [Investigate and fix bugs with `/poteto-mode`](04-investigate-and-fix-bugs.md) for `runtime-forensics`.
- When vetting a teammate's benchmark claim during code review, read [Review others' PRs, triage threads, and vet speedup claims](10-review-others-prs-and-threads.md).
- To balance multi-round `hillclimb` cost against payoff and know when to stop, see [Cost boundaries and troubleshooting](14-cost-boundaries-and-troubleshooting.md).
