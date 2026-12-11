---
title: "快速上手：安装、配置与首个带验证的任务"
lang: "zh-Hans"
version: "pstack v0.15.51"
part: "第一部分 · 起步与核心方法"
chapter: "01"
canonical_html: "https://pstack.qiwihui.com/tutorials/01-first-verified-task.html"
markdown_url: "https://pstack.qiwihui.com/tutorials/01-first-verified-task.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/llms-zh.txt"
---

# 快速上手：安装、配置与首个带验证的任务

初次让 AI 辅助写代码时，最常见的问题是它改完文件就宣布“完成”，或者只跑通了编译就交差，结果接口在真实请求里依然报错。`pstack` 把“先定数据结构、写最小改动、再在真实环境里跑通验证”固定成默认流程。这篇教程带你完成三件事：安装插件、用 `/setup-pstack` 配好模型预算，以及用 `/poteto-mode` 跑通第一个带实测验收的日常 API 任务。

## 第一步：安装 `pstack` 插件

根据你使用的宿主工具选择对应的安装方式。如果你使用 Antigravity、Codex、GitHub Copilot、Gemini CLI 或需要在多台终端一键分发，可以直接使用跨宿主零依赖安装器 [`pstack-all`](https://github.com/qiwihui/pstack-all)（Node >= 20）。如果你希望顺手补齐去味清理和终端/界面控制能力（`/deslop`、`control-cli`、`control-ui`），可以在装好后按需加装配套插件 `cursor-team-kit`。

- **一键跨宿主安装（推荐多 Agent 用户）**：通过 npm 上的 [`pstack-all`](https://github.com/qiwihui/pstack-all) 把上游 60 个 Skill 与适配好的 `SessionStart` 自动路由 Hook 分发到各运行端。`--yes` 默认跳过 `skills`（`~/.agents/skills/`），避免 Codex 同时加载插件版与共享目录版导致重复：

```bash
npx pstack-all                  # 交互式选择已安装的宿主工具
npx pstack-all --list           # 查看支持的宿主与本地 CLI 检测状态
npx pstack-all --yes            # 自动安装到检测到的各宿主 CLI
npx pstack-all --only agy --yes # 仅安装 Antigravity 适配包
```

- **Cursor**：在对话框输入 `/add-plugin pstack` 回车即可完成安装，或将 `qiwihui/pstack-all` 添加为插件市场。
- **Claude Code**：可通过官方市场安装，也可通过 [`qiwihui/pstack-all`](https://github.com/qiwihui/pstack-all) 安装以获得 `SessionStart` 自动路由 Hook（支持 `/plugin marketplace add qiwihui/pstack-all` 与 `/plugin install pstack@pstack-all`）：

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

在 Claude Code 中插件命令会自动带上前缀，例如 `/setup-pstack` 要写成 `/pstack:setup-pstack`，`/poteto-mode` 要写成 `/pstack:poteto-mode`。另外，Claude Code 默认关闭第三方插件市场的自动更新，你可以运行 `/plugin` 打开 **marketplaces** 标签页，选中 `cursor-plugins` 开启 **enable auto-update**，或手动执行 `claude plugin update pstack@cursor-plugins` 升级。

- **Antigravity**：推荐使用 `npx pstack-all --only agy --yes`（或直接安装 `./harness/pstack/antigravity` / `./scripts/install-antigravity.sh`）。该适配包会移除顶层 `agents/` 并改由内置 `self` 与 `research` 路由，规避 Antigravity 对插件自定义 Agent 的 4 倍配额计费，同时附带 `SessionStart` 路由 Hook；插件目录仍位于全局 `~/.gemini/config/plugins/pstack` 或工作区 `.agents/plugins/pstack`，安装后直接输入 `/setup-pstack` 或 `/poteto-mode`（无需前缀）。
- **Codex**：通过 `codex plugin marketplace add qiwihui/pstack-all` 与 `codex plugin add pstack@pstack-all`（或 `npx pstack-all --only codex --yes`）安装，在会话中使用 `$pstack:<name>` 或 `/skills` 调用技能。
- **GitHub Copilot（CLI 与 App）**：通过 `copilot plugin marketplace add qiwihui/pstack-all` 与 `copilot plugin install pstack@pstack-all`（或 `npx pstack-all --only copilot --yes`）安装，使用裸名或 `/pstack:<name>` 调用技能。
- **共享 `~/.agents/skills/`（Gemini CLI、DeepSeek Harness、Prime Agent 等）**：运行 `npx pstack-all --only skills --yes`（加 `--workspace <dir>` 可装入工作区 `.agents/skills/`）。该目录没有 `SessionStart` Hook，需要显式调用 `poteto-mode` 或在 `AGENTS.md` / `GEMINI.md` 中写入固定引导。

## 第二步：运行 `/setup-pstack` 配置模型与推理预算

装好插件后，先在对话中输入 `/setup-pstack`（Claude Code 中输入 `/pstack:setup-pstack`）。这个命令会检测当前会话可用的模型，并生成一份全局规则文件，规定不同工程角色该调用哪一档模型。

配置过程中最核心的两个概念是**推理预算**与**角色分工**：

- **推理预算（Reasoning Budget）**：指模型在输出代码或结论前愿意花多少深度思考步骤，预算越高通常判断越稳，但耗时与消耗也相对增加。`/setup-pstack` 提供三档选择：`large`（对应 `xhigh` 深度推理，与内置默认一致）、`medium`（整体下调一档至 `high`）、`small`（下调两档至 `medium`）。新手初次体验可先选 `large` 或 `medium`。
- **角色分工**：`pstack` 不会用同一套设置应付所有工作，而是按职责拆成四类角色：负责写代码与修缺陷的执行角色（`feature, refactoring`、`bug-fix`、`perf-issue`、`hillclimb`）；负责写说明与做判断的 `judgment and prose`；负责批量机械改写或验证的 `swarm workers`；以及多模型同台对比或互审的评审面板（`arena runners`、`arena cross-judge pool`、`interrogate reviewers`）。

不同宿主平台的配置文件路径与写法略有差异：Cursor 写入 `~/.cursor/rules/pstack-models.mdc`（开启 `alwaysApply: true`，填具体模型名或使用 `inherit-parent` / `auto` 跟随当前对话模型）；Claude Code 写入 `~/.claude/rules/pstack-models.md`（`pstack-all` 同时支持 `.claude/pstack-models.md` 与 `${CLAUDE_CONFIG_DIR:-~/.claude}/pstack-models.md`）；Antigravity 写入 `~/.gemini/config/rules/pstack-models.md`（必须带 `trigger: always_on` 头信息，`pstack-all` 优先读取 `~/.gemini/config/pstack-models.md` 并向下兼容该路径），且只用 `inherit`、`pro`、`flash`、`flash_lite` 四档枚举；Codex 与 GitHub Copilot 经 `pstack-all` 分别读取 `${CODEX_HOME:-~/.codex}/pstack-models.md` 与 `${COPILOT_HOME:-~/.copilot}/pstack-models.md`。

**发送后你会看到什么**：

1. Agent 自动扫描当前环境可用的模型名称或层级列表，并在存在旧规则时识别过时字段。
2. 弹窗或文字向你询问推理预算（`large` / `medium` / `small`）以及各角色是否按默认方案生成。
3. 确认后写出对应的全局规则文件，之后新开的对话都会自动生效；随时重新运行 `/setup-pstack` 即可更新。
4. 末尾它可能会顺便问一次是否要为当前仓库生成验证 Skill（通过 `/create-verification-skill` 或 `/create-formal-verification-skill`）。第一次上手可以先选跳过，等跑通首个任务后再按需要补充。

## 第三步：用 `/poteto-mode` 跑通首个带验证的任务

配好模型后，就可以发起第一个真实开发任务了。在输入框先键入 `/` 选中 `/poteto-mode`，再接着写出需求。在 Cursor 中，用 `Option+Enter`（Mac）或 `Alt+Enter`（Windows）发送可以把 `/poteto-mode` 锁定为当前窗口的持续模式，整个多轮对话都会保持开启；直接按 `Enter` 则只对这一条消息生效。

下面是一段适合首次试水的日常后端 API 任务，要求改完后必须启动本地服务并用 `curl` 实测正常与异常请求：

```text
/poteto-mode 给本地任务服务接口 GET /api/tasks 增加 overdue=true 查询参数，只返回截止时间早于当前时间且状态未完成的任务；如果 overdue 传入非法值则返回 400。先确认数据结构，再补齐行为测试，最后启动本地服务并用 curl 实测正常请求和 400 报错响应，贴出真实输出。
```

**发送后你会看到什么**：

1. **先复述目标并建清单**：Agent 不会立刻埋头改代码，而是先用一两句话确认你的需求与最小改动范围，随后自动匹配 `feature` 工作清单（Playbook），把执行步骤列成一份任务列表。
2. **先定结构与边界校验**：遵循 `foundational-thinking` 原则，Agent 会先明确查询参数与任务过滤字段的数据结构；再按 `boundary-discipline` 原则，把 `overdue` 的合法性校验集中在接口入口，对非法参数直接返回 400，不把脏输入带进内部逻辑。
3. **写最小改动与行为测试**：按 `laziness-protocol` 原则保持改动克制，不顺手重构无关代码；同时按 `test-behavior-not-implementation` 原则补上接口行为测试，验证“已逾期未完成任务被返回、已完成或未到期任务被过滤、非法参数报 400”这些外部可见结果。
4. **真跑服务拿实测证据**：按 `prove-it-works` 原则，Agent 不能只贴一句“测试或编译通过”就收工，它会在本地拉起服务，用 `curl` 分别请求正常参数和错误参数，把真实返回状态码与 JSON 结果贴回给你。

## 第四步：验收结果与使用边界

收到最终回复后，你可以按下面三个要点快速核对这次交付是否合格：

- **是否贴出了真实运行证据**：回复里应当有最终改动之后跑出来的测试结果，以及 `curl` 请求正常和 400 场景的原始响应输出。
- **改动边界是否干净**：运行 `git diff` 看一眼，确认只动了与 `overdue` 查询和对应测试相关的文件，没有夹带多余的兼容性垫片或无关注释。
- **规则命中是否透明**：`/poteto-mode` 会在回复中点出本次具体起作用的原则以及它改变了哪一步决策，方便你判断它有没有偷懒跳过验证。

有一条使用边界需要提前知道：`/poteto-mode` 会调度子代理并执行完整验证门禁，因此 Token 消耗高于普通对话。改错别字、调整单行文案这类一眼能看明白的小改动，直接用普通对话完成即可，把 `/poteto-mode` 留给需要严谨验证的工程任务。想进一步控制成本或排查配置问题，可看 [成本控制、适用边界与故障排查](../how-to/14-cost-boundaries-and-troubleshooting.md)。

如果在后续任务里不确定该用哪条命令，直接输入 `/poteto-help` 说明你想做的事，它会帮你挑出最合适的 Skill 并给出可直接复制的提示词。

## 下一步读什么

- 想看一个跨模块功能怎样从背景对齐、原型定型一路走到 PR 合入，继续看 [从零走完一个完整功能：对齐背景、原型定型到合入 PR](02-end-to-end-feature-walkthrough.md)。
- 想掌握怎么写高信噪比提示词、怎么用 `/poteto-help` 和一句话中途纠偏，看 [启动 `/poteto-mode`、打磨提示词与中途纠偏](../how-to/01-frame-prompts-and-steer.md)。
- 想理解 `pstack` 为什么坚持先做实单代理验证再放开并行，看 [为什么先建立验证闭环，再放大并行规模](../explanation/01-why-verification-precedes-scale.md)。
