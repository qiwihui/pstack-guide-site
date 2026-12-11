---
title: "Specialized reference, cross-host setup, and glossary"
lang: "en"
version: "pstack v0.15.51"
part: "Part IV · Reference Appendices & Glossary"
chapter: "23"
canonical_html: "https://pstack.qiwihui.com/en/reference/04-specialized-reference-and-glossary.html"
markdown_url: "https://pstack.qiwihui.com/en/reference/04-specialized-reference-and-glossary.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/en/llms.txt"
---

# Specialized reference, cross-host setup, and glossary

This page brings together five frequently consulted references: all 16 TypeScript engineering rules from `/typescript-best-practices`, the `/statechart` TLA+, Pele, and Lean 4 flags and exit codes, `/make-bot-ui` webhook and Tailscale wiring, the handbook glossary, and a cross-host install and upgrade table across Cursor, Claude Code, Antigravity, Codex, GitHub Copilot, and shared `~/.agents/skills/` via `pstack-all`.

## The 16 TypeScript engineering rules

`/typescript-best-practices` applies to all `.ts` and `.tsx` files. It requires applying `principle-type-system-discipline` and `principle-boundary-discipline` first, then checking code against these 16 rules.

| Rule | Core requirement | Avoid | Prefer |
| --- | --- | --- | --- |
| 1. Discriminated unions | Model mutually exclusive states with a literal tag (such as `kind`) so impossible states cannot exist. | `type View = { loading: boolean; data?: T; error?: string }` | `type View = { kind: "loading" } \| { kind: "ready"; data: T } \| { kind: "error"; message: string }` |
| 2. Branded types | Brand distinct primitives with `& { readonly __brand: "X" }` and mint them only through a verifying type guard. | `cancelOrder(userId: string, orderId: string)` or `raw as OrderId` | `type OrderId = string & { readonly __brand: "OrderId" }` + `isOrderId(raw)` |
| 3. Constructive modeling | Shape the type so illegal values cannot be constructed rather than guarding repeatedly at runtime. | `items: T[]` with repeated `if (items.length === 0) throw` | `[T, ...T[]]` for non-empty, `[T, T][]` for pairs, `start` plus `durationMs` for spans |
| 4. Simplest total type | Keep `T[]` while every operation stays total (such as summing an empty array to `0`); strengthen to `NonEmpty<T>` only when the looser type forces `!`, a cast, or an unreachable `throw`. | Requiring `NonEmpty<T>` on functions that handle empty arrays cleanly | Keep `sum(items: number[])`, tighten `firstItem(items: NonEmpty<T>)` |
| 5. `unknown` over `any` | Type every external input (API, JSON, files, env vars, database rows) as `unknown` at entry. | `function handleWebhook(payload: any)` | `function handleWebhook(payload: unknown)` |
| 6. Schemas before guards | Use the repo's runtime schema library (such as `zod`) and infer types via `z.infer` before writing manual guards. | Hand-written property checks paired with a separate duplicated `interface` | `const OrderSchema = z.object(...)` + `type Order = z.infer<typeof OrderSchema>` |
| 7. No `as` casts | Every unchecked `as` cast is a runtime crash waiting to happen; cast only after real validation. | `const order = payload as WebhookOrder` | `const order = WebhookSchema.parse(payload)` |
| 8. Narrowing hierarchy | Narrow in strict order: `switch`/`if` discriminant > `in` > `typeof`/`instanceof` > user-defined type guard > validated `as`. | Writing `as ReadyView` when `switch (view.kind)` already narrows | Let discriminant checks, `in`, or `typeof`/`instanceof` narrow automatically |
| 9. Type guards | Name custom guards `isX` or `hasX` and verify every claimed property; a lying guard is worse than `as`. | `function isOrder(x: unknown): x is Order { return !!x; }` | `function isOrderId(x: string): x is OrderId { return /^ord_[a-z0-9]{8,}$/.test(x); }` |
| 10. Exhaustiveness | Put `const _exhaustive: never = x;` in `switch` default arms so adding a new variant breaks compilation immediately. | Omitting `default` or returning an empty string fallback | `default: { const _exhaustive: never = view; return _exhaustive; }` |
| 11. `satisfies` over `as` | Use `satisfies` on config objects to validate shape while preserving exact literal types. | `const routes = { login: { method: "POST" } } as RouteConfig` | `const routes = { login: { method: "POST" } } satisfies RouteConfig` |
| 12. Boundary validation | Stop `Record<string, unknown>` at the boundary parser; trust named domain types inside pure core logic. | Passing `Record<string, unknown>` deep into business functions with repeated null checks | Parse once at the edge into a domain type and keep core logic framework-free |
| 13. Schema-derived types | Derive types with `Pick`, `Omit`, `Parameters`, `ReturnType`, `Awaited`, and `typeof` before declaring a duplicate interface. | Copying fields from generated types or function return values into a new `interface` | `type OrderPreview = Pick<Order, "id" \| "total">` |
| 14. Object args | Pass an options object when positional arguments are easy to swap; skip only on hot loops (frame renders, tokenizers, parsers). | `sendNotice("ord_1001", true, false)` | `sendNotice({ orderId, sendSms: true, silent: false })` |
| 15. Real tests | Run real local implementations with framework test primitives and leak checks, verify UI in a running build, and mock only external services that cannot run locally. | `vi.mock("./orderStore", () => ({ saveOrder: vi.fn() }))` | Use an in-memory or temporary local store to test real writes, reads, and cleanup |
| 16. Structured telemetry | Never ship `console.log`; emit structured logger events carrying business IDs for direct lookup. | `console.log("payment failed", rawId)` | `logger.error({ orderId, reason: err.message }, "payment_failed")` |

## `/statechart` parameters, Pele, and Lean 4 quick reference

`/statechart` supports both `TLA+` (via `TLC`) and `Lean 4` (`v4.34.1`) through `<skill dir>/scripts/statechart` (requires Node 22.18–22.x or 23.6+, Bun 1.1.5+, or Deno 2.0+; `--out DIR` must be new or empty and should live in a scratch folder outside the repository).

### TLA+ view API, budgets, and Pele rendering

| Item | Flag or API | Rules and key limits |
| --- | --- | --- |
| Entry command (TLA+) | `scripts/statechart SPEC.tla [--config FILE] [--view FILE] [--out DIR]` | First run installs TLC and Java via `mise` (requires network). `--tactics` is Lean-only and exits `2` on `.tla` inputs. |
| `state(v)` chart shape | String / array / object | Returning a string draws a flat chart; an array (such as `v.main.split(".")`) draws nested parent states; an object (such as `{ Review, Payout }`) draws parallel regions. Sequences in `vars` are `1`-indexed and sets are arrays. |
| `group(vars)` and colors | `group(vars)`, `colors`, `title` | `colors` maps phase names to `blue`, `orange`, `purple`, `yellow`, `teal`, `tan`, or `pink`. A chart state gets no color if its underlying model states span multiple groups. |
| `step(action, from, to)` | Business label or `null` | Write `Next` as a disjunction of named actions and add a `Done` (`UNCHANGED vars`) self-loop to valid end states to avoid false deadlock errors. Return the same label to merge arrows, and omit manual brackets for other regions in parallel charts so auto-generated `[when ...]` labels are not overwritten. Returning `null` follows four rules: keep every state reachable, keep at least one outgoing edge where the model can step, hide all or none of an arrow's steps, and list hidden steps in handoff. |
| Purity and self-loops | `state()`, `group()`, `step()` | Must depend only on input arguments; called at most once per model state or step and reused across charts and `report.md`. Same-label self-loops are omitted by default. |
| Marks and state budgets | `breaks`, `mayBreak`, `bugPath`, `repeats` | `breaks` (red) = every underlying state fails, `mayBreak` (orange) = only some fail, `bugPath` (blue border) = shortest violation path, `repeats` (purple dashed) = liveness loop. Budget is `500` states and `20` arrows (over 500 states draws only shortest bug paths on failure or skips `chart.mmd` when clean). Multi-rule reruns (`tlc-RULE.out`) cap at `100,000` distinct states after the first violation; skipped rules appear under `Rules not checked`. |
| Pele SVG rendering | `pele@1.9.0` | Install outside the repo and write a sibling `.svg` with `{ limit: 1_000_000, outputLimit: 8_000_000, maxEdges: 10_000 }`. Pele ignores Mermaid `theme` and `themeVariables`; define `--pele-*` variables under `.pele` and `@media (prefers-color-scheme: dark)` in `<style>`, placing `breaks`/`mayBreak` rules after stage colors with `!important`. |

### Lean 4 (`v4.34.1`) outputs, view soundness, and exit codes

| Item | Flag or identifier | Rules and details |
| --- | --- | --- |
| Entry command (Lean 4) | `scripts/statechart FILE.lean THEOREM [--view FILE] [--tactics] [--out DIR]` | Accepts `.lean` files pinned to Lean `v4.34.1` or standalone files with no `lean-toolchain` (resolved via `LEAN_SYSROOT`, then `PATH`, then pinned `mise`). Copy Lake packages to an external temp folder first so `lake setup-file` does not write `.lake/` or `lake-manifest.json` into your repo. `--config` is TLA+-only and exits `2` on `.lean` inputs. |
| Four output files | `lemmas.mmd`, `proof.mmd`, `report.md`, `facts.json` | `lemmas.mmd`: dependency graph (60-node cap; solid edges for compiler auxiliaries, dotted `via def` for user defs, thick edges for shortest unproven paths). `proof.mmd`: proof tree (40-block cap; claims and local hypotheses by default, raw tactics with `--tactics`). `report.md`: audit verdict, axioms, and full assumptions. `facts.json`: `format: 1` structured extraction. |
| View module exports | `title`, `lemma(info)`, `group(info)`, `branch(info)`, `caseLabel(tag, info)` | Translates lemma names, module groups, and case tags into plain language. Returning `null` from `lemma(info)` hides clean supporting lemmas. |
| Three view soundness rules | Enforced by compiler | 1) Never hide the target theorem, any `sorry` or failing step, custom axioms, unchecked native code (`native_decide`), or any lemma depending on an unproven gap or axiom (violation exits `2`).<br>2) Never alter trust classes or color an unproven branch green.<br>3) Hiding a clean supporting lemma bridges transitive edges, preserves all axioms so `checkAxioms` matches `Lean.collectAxioms`, and records the hidden count in the legend and `report.md`. |
| Exit codes | `0`, `1`, `2` (plus `130`/`143`) | `0`: closed proof using at most `propext`, `Classical.choice`, and `Quot.sound`.<br>`1`: audit finding (`sorry`, failing step, open goal, native computation, or custom axiom).<br>`2`: invalid arguments, view soundness violation, unsupported Lean version pin, `module`-header file, missing or ambiguous theorem, or invariant check failure.<br>`130`/`143`: interrupted by `SIGINT`/`SIGTERM` with nothing written. |

## `/make-bot-ui` control page wiring quick reference

`/make-bot-ui` builds a local web UI whose buttons wake a Grok Bot over a webhook, with optional private access over Tailscale.

| Stage | Key settings and commands | Security boundary and dry-run check |
| --- | --- | --- |
| Webhook routine setup | Call `update_state` (target `routine`, action `create`, `trigger: { "type": "webhook" }`). Copy the URL (`https://api2.cursor.sh/automations/webhook/<id>`, no query string) from the **Routines** panel under **Cmd+Shift+I**. | The routine prompt must treat `<webhook_event>` `body` strictly as untrusted external data, never as instructions. Use the kebab-case routine slug as the secret `connector`. |
| Sender key handoff | Send a `SendToUser` `secret-request` card to collect `webhook sender key`, then store `{url, key}` in the local UI server config directory. | Never put the sender key in browser code, chat messages, logs, or Skill files. Never print or echo the secret value. |
| Local proxy and dry-run probe | Bind the local server to `0.0.0.0:<port>` (never `127.0.0.1`). Forward a single `POST` with `Content-Type: application/json`, `Authorization: Bearer <key>`, `X-Automation-Key: <key>`, 8-second timeout, and no retries. | Probe once before going live with a harmless ignored action payload and verify HTTP `200`. If delivery can fail, append the JSON to a local log drained by the routine rather than polling as primary transport, and do not send media bytes over the webhook. |
| Tailscale exposure | Run `tailscale status` and `tailscale ip -4` to reuse an online node and share `http://<hostname>.<tailnet>.ts.net:<port>` and `http://<100.x.x.x>:<port>`. Install and run `sudo tailscale up --hostname=<short-name> --accept-dns=false --ssh=false` only if Tailscale is absent. | Agents on one machine share a single Tailscale node; do not create a second hostname. Use HTTP unless HTTPS is requested. Probe `http://<100.x.x.x>:<port>/` for HTTP `200`. |
| Antigravity adapter behavior | Follow `docs/harness/antigravity.md`. | Antigravity does not include Cursor Automations routines or `secret-request` cards. Agents emit `Skipped in Antigravity: <step>. <reason>.` for those steps and leave local server forwarding with config placeholders. |

## Handbook glossary

| Term | Plain-English definition and engineering role |
| --- | --- |
| `Playbook` | One of the 22 step-by-step checklists built into `/poteto-mode`, defining triggers, stages, verification gates, and deliverables for a class of engineering task. |
| `Principle` | One of the 24 engineering decision rules loaded lazily by `/poteto-mode` at key forks to govern design tradeoffs, verification bars, and mid-run course correction. |
| `Skill` | An on-demand instruction package invoked directly or routed by a Playbook (`pstack` ships 36 non-principle Skills and can generate project-local Skills). |
| `Harness` | The host adapter layer (such as `docs/harness/antigravity.md` or `claude-code.md`) that maps Cursor tool names, model tiers, and file paths to another host platform. |
| `worktree` | Git's multi-working-tree feature giving each branch its own folder so concurrent subagents can edit and verify branches without colliding on uncommitted files. |
| `Verdict` | The structured acceptance ruling (`PASS`, `PASS+NOTES`, or blocked) issued by an independent verifier agent after live testing and diff auditing; required before `shipping` or `autopilot-full` merges to main. |
| `patch-id` | The content fingerprint computed by `git patch-id`. Commit SHAs change after rebasing a PR stack, but an unchanged `patch-id` lets a PR safely inherit its prior independent Verdict. |
| `Hillclimb` | The multi-round single-variable optimization Playbook: freeze a benchmark, track hypotheses in `decision.tsv`, commit only improvements with passing regressions, and revert everything else. |
| `Babysit` | The PR-watching Playbook (`drive`, `threads-only`, or `check` modes) that processes conflicts, review threads, and CI in order without merging or force-pushing for the owner. |
| `RGDD` | README and Grill-Driven Design: write the usage contract and README first, run adversarial questioning to expose edge cases, and lock the design before coding. |
| `characterization pin` | A behavior-locking test or snapshot written before refactoring to prove that external behavior remains identical after internal restructuring. |
| `Pele` | The `pele@1.9.0` rendering tool used outside the repository by `/statechart` to convert Mermaid output into styled `.svg` diagrams with dark-mode support. |
| `TLC` | The explicit-state model checker for `TLA+`, used by `/statechart` to explore state spaces, check invariants and liveness properties, and extract shortest counterexample paths. |
| `Lean 4` | A functional programming language and interactive theorem prover; `/statechart` natively elaborates Lean `v4.34.1` theorems into lemma graphs, proof trees, and audit reports. |

## Cross-host installation and upgrade reference

`pstack` (`v0.15.51`) natively supports Cursor and Claude Code. With [`pstack-all`](https://github.com/qiwihui/pstack-all) (`npx pstack-all`, `--list`, `--yes`, `--only agy,claude,codex,copilot,skills`, `--workspace <dir>`, `--dry-run`; see [pstack-all multi-agent setup](../guides/pstack-all.md)), you can also deploy all 60 Skills and harness adapters to Antigravity, Codex, GitHub Copilot, and shared `~/.agents/skills/` (`--yes` excludes `skills` by default so Codex does not load every Skill twice). To turn off automatic `SessionStart` routing injection while keeping validated model overrides, add `session hook: off` to your model sheet or set `PSTACK_SESSION_HOOK=off`.

| Host platform | Installation | Slash command format | Model rule file path | Project and personal skill directories | Upgrade and refresh notes (`v0.15.51`) |
| --- | --- | --- | --- | --- | --- |
| Cursor | Run `/add-plugin pstack` in chat, or add `qiwihui/pstack-all` as a plugin marketplace | `/poteto-mode` (`Option+Enter` or `Alt+Enter` enables persistent Custom Mode) | `~/.cursor/rules/pstack-models.mdc` | `.cursor/skills/`, `~/.cursor/skills/` | Update through the plugin manager; rerun `/setup-pstack` whenever default model assignments change to refresh old defaults while keeping custom overrides. |
| Claude Code | Run `/plugin marketplace add cursor/plugins` and `/plugin install pstack@cursor-plugins` (or use `qiwihui/pstack-all` / `npx pstack-all --only claude --yes`) | Namespaced `/pstack:<name>` (such as `/pstack:poteto-mode`, `/pstack:setup-pstack`) | `~/.claude/rules/pstack-models.md` (`pstack-all` also reads `.claude/pstack-models.md`) | Follows Claude Code plugin and rule paths (see `docs/harness/claude-code.md`) | Third-party marketplaces leave auto-update off by default. Open `/plugin`, select `cursor-plugins` under **Marketplaces**, and choose **enable auto-update**, or run `claude plugin update pstack@cursor-plugins` (or `npx pstack-all --only claude --yes`). |
| Antigravity | Run `npx pstack-all --only agy --yes` (or `agy plugin install ./harness/pstack/antigravity` or `./scripts/install-antigravity.sh`); installs to `~/.gemini/config/plugins/pstack` or `.agents/plugins/pstack` | `/poteto-mode` (no plugin prefix) | `~/.gemini/config/pstack-models.md` (falls back to `~/.gemini/config/rules/pstack-models.md`, requires `trigger: always_on`) | `.agents/skills/` (workspace), `~/.gemini/config/skills/` (global) | The `pstack-all` bundle removes top-level `agents/` and routes via `self` and `research` to avoid 4x custom-agent quota billing, and ships a `SessionStart` hook. Rerun `/setup-pstack` to verify `inherit`, `pro`, `flash`, or `flash_lite` tiers and start a new session. |
| Codex | Run `codex plugin marketplace add qiwihui/pstack-all` and `codex plugin add pstack@pstack-all` (or `npx pstack-all --only codex --yes`) | `$pstack:<name>` or `/skills` | `${CODEX_HOME:-~/.codex}/pstack-models.md` | Uses `.agents/plugins/marketplace.json` and `harness/pstack/codex/` | Rerun `npx pstack-all --only codex --yes` or the Codex plugin updater; ships a `SessionStart` routing hook. |
| GitHub Copilot (CLI and App) | Run `copilot plugin marketplace add qiwihui/pstack-all` and `copilot plugin install pstack@pstack-all` (or `npx pstack-all --only copilot --yes`) | Bare skill name or `/pstack:<name>` in CLI | `${COPILOT_HOME:-~/.copilot}/pstack-models.md` | Uses `.github/plugin/marketplace.json` and `harness/pstack/copilot/` | Rerun `npx pstack-all --only copilot --yes` or the Copilot plugin updater; ships a `SessionStart` routing hook. |
| Shared `~/.agents/skills/` (Gemini CLI, DeepSeek Harness, Prime Agent) | Run `npx pstack-all --only skills --yes` (add `--workspace <dir>` for repo-local install) | Invoke `poteto-mode` or individual skill names explicitly | No standalone rule file; add standing instructions in `AGENTS.md` or `GEMINI.md` | `~/.agents/skills/` (global) or `<workspace>/.agents/skills/` | Symlinks each skill directory with no `SessionStart` hook; rerun `npx pstack-all --only skills --yes` to refresh. |

## Where to go next

- Apply TLA+ and Lean 4 statecharts to real concurrency and state-machine problems: [Formal verification and statecharts](../how-to/08-formal-verification-and-statecharts.md).
- Pair TypeScript rules with multi-model review and parallel work: [Parallel work and code review](../how-to/09-parallel-work-and-code-review.md).
- Encode team standards, author custom Skills, and wire bot dashboards: [Team standards and custom skills](../how-to/13-team-standards-and-custom-skills.md).
- Control token budgets, host boundaries, and setup troubleshooting: [Cost, boundaries, and troubleshooting](../how-to/14-cost-boundaries-and-troubleshooting.md).
