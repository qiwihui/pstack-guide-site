---
title: "pstack 单页速查卡：命令、Playbook、原则与宿主前缀（v0.15.51）"
lang: "zh-Hans"
version: "pstack v0.15.51"
part: "生态指南与速查"
canonical_html: "https://pstack.qiwihui.com/guides/pstack-cheat-sheet.html"
markdown_url: "https://pstack.qiwihui.com/guides/pstack-cheat-sheet.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/llms-zh.txt"
---

# pstack 单页速查卡：命令、Playbook、原则与宿主前缀（v0.15.51）

这一页把高频斜杠命令、22 个 Playbook 阶段入口、最常用的 10 条纠偏短句与 6 类宿主前缀压缩在一屏内，方便开发时直接对照或打印成 PDF。如需按任务自动筛选技能，请打开 [Skills Explorer 与 Skill Finder](https://pstack.qiwihui.com/tools/skills-explorer.html)；如需生成模型配置，请打开 [`pstack-models` 配置生成器](https://pstack.qiwihui.com/tools/config-generator.html)。

## 宿主安装与调用前缀速查

| 宿主环境 | 安装命令 | 调用前缀示例 | 模型配置文件路径 |
| --- | --- | --- | --- |
| Cursor | `/add-plugin pstack` | `/poteto-mode` | `~/.cursor/rules/pstack-models.mdc` |
| Claude Code | `/plugin marketplace add qiwihui/pstack-all` 与 `/plugin install pstack@pstack-all` | `/pstack:poteto-mode` | `~/.claude/rules/pstack-models.md` 或 `.claude/pstack-models.md` |
| Antigravity | `npx pstack-all --only agy --yes` | `/poteto-mode` | `~/.gemini/config/pstack-models.md`（兼容 `rules/pstack-models.md`） |
| Codex | `npx pstack-all --only codex --yes` | `$pstack:poteto-mode` 或 `/skills` | `${CODEX_HOME:-~/.codex}/pstack-models.md` |
| GitHub Copilot | `npx pstack-all --only copilot --yes` | `/pstack:poteto-mode` 或裸名 | `${COPILOT_HOME:-~/.copilot}/pstack-models.md` |
| 共享 `~/.agents/skills/` | `npx pstack-all --only skills --yes` | 显式说明 `poteto-mode` | 无独立规则文件，写入 `AGENTS.md` / `GEMINI.md` |

## 按开发阶段选核心 Skill

| 开发阶段 | 优先输入的命令 | 什么时候调用 |
| --- | --- | --- |
| 起步、选型与打磨需求 | `/poteto-mode`、`/setup-pstack`、`/poteto-help`、`/sharpen`、`/reframe`、`/in-your-own-words` | 初始化预算、拿不准该用哪个 Skill、或者需求还含糊需要先对齐边界时 |
| 摸清陌生代码库 | `/how`、`/why`、`/teach`、`/recall` | 需要只读追清调用链、历史设计取舍、跨会话上下文或代码模块讲解时 |
| 编码前定架构与接口 | `/architect`、`/statechart`、`/typescript-best-practices` | 改动跨文件边界、状态机并发竞争或设计强类型领域模型前 |
| 复现修 Bug 与调性能 | `/tdd`、`/benchmark-checklist` | 要先写失败测试锁住复现，或者要汇报性能对比数字先排查测试失真时 |
| 并行推进与多模型审查 | `/arena`、`/swarm`、`/interrogate`、`/blast-radius`、`/no-comments` | 方案有分歧跑竞选、无重叠切片并行、提 PR 前对抗挑错或清理冗余注释 |
| 运行时验证与沉淀规范 | `/create-verification-skill`、`/correct`、`/no-prose`、`/reflect` | 把真实运行检查固化成项目 Skill，或把重复踩坑变成 Lint、类型与测试拦截 |
| 长程进度同步与文档清理 | `/ketchup`、`/show-me-your-work`、`/technical-writing`、`/unslop` | 长跑交接摘要、验证长任务没有空转，或清理文章与 PR 说明里的 AI 套话 |

## 22 个 Playbook 分组总览

启动 `/poteto-mode` 后，路由器会自动匹配下面 5 组中的 1 份工作清单（不需要自己背清单名）：

| 阶段组 | 包含的 Playbook（共 22 个） | 核心验收门槛 |
| --- | --- | --- |
| 调研与取证（3 个） | `investigation`、`runtime-forensics`、`trace-forensics` | 严格只读，必须拿到源码路径、实时采样或 trace 查询依据 |
| 设计、编码与调优（7 个） | `prototype`、`feature`、`refactoring`、`visual-parity`、`bug-fix`、`perf-issue`、`hillclimb` | 先定数据结构或基线，改动后必须在真实运行面证明有效 |
| 配送、审查与合入（4 个） | `opening-a-pr`、`babysit`、`shipping`、`worktree-cleanup` | 审清评审线程、CI 全绿、非作者独立验收通过且核对 `git patch-id` |
| 无人值守与接管（6 个） | `autonomous-run`、`autopilot-full`、`autopilot-stack`、`session-pickup`、`pause-safely`、`multi-phase-plan` | 必须有可执行命令判定的完成谓词，退出前保证可续跑状态落盘 |
| 元能力与 Skill 制作（2 个） | `authoring-a-skill`、`eval` | 编写项目 Skill 后通过隔离盲测与对照基线验证有效性 |

注：上表按职能列出全部 22 个 Playbook；`prototype` 常与 `feature` 连用，其余各行均对应精确清单文件名。

## 最常用的 10 条原则纠偏短句

当 Agent 跑偏、偷懒或堆砌复杂度时，直接把下面对应的短句发进对话即可拉回：

1. **禁止只看编译通过就交差**：`应用 principle-prove-it-works 原则，不要只报编译或单测通过，把真实请求、命令输出和 diff 贴出来。`
2. **抑制过度抽象和顺手乱改**：`应用 principle-laziness-protocol 原则，删掉多余中间层，只做解决当前问题的最小 diff。`
3. **写代码前先定数据结构**：`应用 principle-foundational-thinking 原则，先列出核心类型、数据结构与并发共享边界，再开始写实现。`
4. **两次同方向修复都失败时**：`应用 principle-attack-the-premise 原则，把前两次修法共用的隐含前提写出来并先写实验直接证伪它。`
5. **只修表层判空不治根因**：`应用 principle-fix-root-causes 原则，顺着调用链追到系统第一次产生错误状态的位置修复，不要加防御性兜底掩盖。`
6. **测试只锁内部实现或全 Mock**：`应用 principle-test-behavior-not-implementation 原则，改写面向外部可观测行为的真实测试，删掉替内部细节打桩的测试。`
7. **把校验集中到入口边界**：`应用 principle-boundary-discipline 原则，只在 CLI、HTTP 或配置边界解析外部输入，内部纯逻辑删掉重复判空。`
8. **旧 API 迁完立刻删干净**：`应用 principle-migrate-callers-then-delete-legacy-apis 原则，在同一批改动里迁完所有调用方并删掉旧接口和兼容垫片。`
9. **并发写入先拆分再考虑加锁**：`应用 principle-separate-before-serializing-shared-state 原则，优先给并行子代理分配独立目录或 worktree，消除共享写入。`
10. **同一错被纠正第二次时**：`应用 principle-encode-lessons-in-structure 原则，别再补文字规则，直接把这条约束写进类型检查、Lint 或测试门禁。`

## 什么时候直接跳过 `/poteto-mode`

- 改错别字、调整单行配置或明显的一处文案微调。
- 纯概念问答或只读两段函数了解含义，不涉及改动和下工程结论。
- Cursor 持久模式中要切换话题时，先发一句 `new task` 清空上一份 Playbook 上下文。

## 下一步读什么

- 在交互界面筛选全部 36 个 Skill 与 2 个 Agent：[打开 Skills Explorer](https://pstack.qiwihui.com/tools/skills-explorer.html)
- 生成适配各宿主的模型配置文件：[打开配置生成器](https://pstack.qiwihui.com/tools/config-generator.html)
- 完整工具目录与适用边界判断：[pstack 配套工具与适用边界](./pstack-tools.md)
- 查阅完整清单：[Playbooks 全量速查](../reference/01-playbooks-reference.md)、[Skills 全量速查](../reference/02-skills-reference.md)、[24 条工程原则速查](../reference/03-principles-reference.md)
