---
title: "pstack 配套工具、生态项目与适用边界（v0.15.51）"
lang: "zh-Hans"
version: "pstack v0.15.51"
part: "生态指南与速查"
canonical_html: "https://pstack.qiwihui.com/guides/pstack-tools.html"
markdown_url: "https://pstack.qiwihui.com/guides/pstack-tools.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/llms-zh.txt"
---

# pstack 配套工具、生态项目与适用边界（v0.15.51）

`pstack` 本身围绕单一路由器 `/poteto-mode` 提供 22 个 Playbook、36 个 Skill、2 个内置 Agent 与 24 条工程原则。围绕这套核心工作流，官方仓库、多端分发工具与本站交互页面构成了一套可直接落地的配套生态，用来解决跨宿主安装、按任务选技能、生成模型配置以及判断是否值得启用这四个实际问题。

## 官方核心与随行插件

| 项目或工具 | 来源与属性 | 核心作用 | 适用场景 |
| --- | --- | --- | --- |
| [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack) | 官方上游插件（Cursor / Claude Code） | 提供全部 22 个 Playbook、36 个 Skill、2 个 Agent 与 24 条原则 | 在 Cursor（`/add-plugin pstack`）或 Claude Code（`/plugin install pstack@cursor-plugins`）直接使用标准版 |
| `cursor-team-kit` | Cursor 官方配套插件 | 提供 `/deslop`、终端控制工具 `control-cli` 与浏览器控制工具 `control-ui` | 需要配合提交前去味清理，或在真实界面、终端面执行端到端验收时按需加装 |

## 多端分发与跨宿主安装工具

| 项目或工具 | 来源与属性 | 核心作用 | 适用场景 |
| --- | --- | --- | --- |
| [`qiwihui/pstack-all`](https://github.com/qiwihui/pstack-all) | 开源多端同步与安装 CLI（`npx pstack-all`，Node >= 20） | 原样镜像上游 60 个 Skill 与 2 个 Agent，生成适配树与 `SessionStart` 自动路由 Hook | 需要把 `pstack` 部署到 **Antigravity**（移除顶层 `agents/` 规避 4 倍配额计费）、**Codex**、**GitHub Copilot**、**Claude Code** 或共享 **`~/.agents/skills/`**（Gemini CLI、DeepSeek Harness、Prime Agent） |

## 本站在线工具与速查资源

以下纯前端交互工具与静态参考均从本地 `pstack` `v0.15.51` 源码文档提取生成，无需登录，可直接复制命令或导出配置文件：

- **交互式技能浏览器与任务推荐器**：[打开 Skills Explorer 与 Skill Finder](https://pstack.qiwihui.com/tools/skills-explorer.html)，按开发场景推荐对应的 Skill 与 Playbook，支持类别过滤、关键词搜索，以及一键切换 Cursor、Claude Code、Antigravity、Codex、GitHub Copilot 与共享目录前缀。
- **在线模型与预算配置生成器**：[打开 `pstack-models` 配置生成器](https://pstack.qiwihui.com/tools/config-generator.html)，选择宿主平台、推理预算（`large` / `medium` / `small`）、评审面板人数（2 席或 3 席）与 `SessionStart` Hook 开关，生成带头信息的配置文件、准确路径与安装命令。
- **单页可打印速查卡**：[查看 pstack 单页速查卡](./pstack-cheat-sheet.md)，一屏汇总常用命令、22 个 Playbook 触发阶段、高频纠偏短句与六端前缀写法，支持切换前缀并导出 PDF。
- **9 语种工程实践手册**：[返回首页目录](../README.md) 或按模块查阅 [Playbooks 速查](../reference/01-playbooks-reference.md)、[Skills 速查](../reference/02-skills-reference.md) 与 [24 条原则速查](../reference/03-principles-reference.md)。

## 按需求快速匹配工具

| 你现在卡在哪里 | 优先打开的入口 | 你能拿到的结果 |
| --- | --- | --- |
| 刚装好 `pstack`，面对 36 个 Skill 不知道用哪个 | [Skills Explorer 与 Skill Finder](https://pstack.qiwihui.com/tools/skills-explorer.html) | 点选常见开发场景直接拿推荐命令与现成提示词 |
| 不想手写 `pstack-models.mdc` 或 Antigravity `trigger: always_on` 头信息 | [`pstack-models` 配置生成器](https://pstack.qiwihui.com/tools/config-generator.html) | 一键生成合规配置文件并标明存放路径与并发面板规模 |
| 需要在 Codex、GitHub Copilot、Antigravity 或 Gemini CLI 中使用 | [`qiwihui/pstack-all`](https://github.com/qiwihui/pstack-all) | 通过 `npx pstack-all` 分发对应适配产物并附带 `SessionStart` Hook |
| 想把常用命令和纠偏短句放手边随时翻查或打印 | [pstack 单页速查卡](./pstack-cheat-sheet.md) | 按宿主切换前缀并保存单页 PDF |
| 想对比 `/grill-me`、Superpowers、`gstack` 或 Spec Kit | [pstack 与主流 AI 工程工作流对比](../explanation/03-comparing-ai-engineering-workflows.md) | 看清各自最强阶段与组合使用方式 |

## `pstack` 值得用吗（适用边界决策表）

`/poteto-mode` 会按步骤调度子代理、编写验证脚本并执行真实运行面核对，因此单次任务的 Token 开销与等待时间高于普通对话。先对照下表判断当前任务是否适合开启全套流程：

| 场景特征 | 是否值得用 `pstack` | 原因与建议做法 |
| --- | --- | --- |
| 跨多文件的新功能、接口重构或陌生仓库接手 | 非常值得 | `/architect` 与 `foundational-thinking` 在写逻辑前锁定数据结构，防止返工 |
| 线上隐蔽 Bug、偶发竞态或性能回退 | 非常值得 | 强制先复现与采样，再用 `/tdd`、`/statechart` 或 `hillclimb` 拿实测结果交差 |
| PR 合入前自审或多人协同代码库规范沉淀 | 非常值得 | `/interrogate` 只保留可复现缺陷，`/correct` 把踩坑固化进类型、Lint 与测试 |
| 单行错别字、调整文案或一次性探索问答 | 不建议开启 | 直接用普通对话完成更快，不值得为明显改动支付子代理调度成本 |
| 新建项目的早期模糊产品需求（功能还没拍板） | 先用 `/grill-me` 再进 `pstack` | 先通过提问对齐需求边界，再把确定规格交给 `/poteto-mode` 落地验证 |
| 极度预算受限、只求一轮速成的原型片段 | 可跳过或降档预算 | 用普通对话或重跑 `/setup-pstack` 选 `small` 并把评审面板缩减为 2 席 |

## 下一步读什么

- 完成首次安装与带真实 `curl` 验证的任务：[快速上手：安装、配置与首个带验证的任务](../tutorials/01-first-verified-task.md)
- 查看 6 类宿主的安装、命令前缀与升级表格：[专项速查、跨宿主安装与全书术语表](../reference/04-specialized-reference-and-glossary.md)
- 控制推理预算与排查配置失效问题：[成本边界、升级与故障排查 FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md)
