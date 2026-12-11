---
title: "成本邊界、升級與疑難排解 FAQ"
lang: "zh-Hant"
version: "pstack v0.15.51"
part: "第三部分 · 平行協作、交付與團隊落地"
chapter: "19"
canonical_html: "https://pstack.qiwihui.com/zh-tw/how-to/14-cost-boundaries-and-troubleshooting.html"
markdown_url: "https://pstack.qiwihui.com/zh-tw/how-to/14-cost-boundaries-and-troubleshooting.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/zh-tw/llms.txt"
---

# 成本邊界、升級與疑難排解 FAQ

`pstack` 用子代理、獨立驗證和多模型面板換取確定性，代價是更高的 Token 消耗和等待時間。把每處單行修改都套進全套工作流，既浪費額度又拖慢節奏。

本文給出四項直接可落地的操作邊界：何時不用 `/poteto-mode` 以及怎樣退出、如何按預算和面板長度壓低 Token 成本、如何用 `/poteto-help` 零消耗選型並對照 FAQ 排錯，以及升級到 `v0.15.51` 時的規則遷移注意點。

## 何時不用 `/poteto-mode` 與退出準則

把 `/poteto-mode` 留給真正需要嚴格驗證、多步拆解或改動後果難撤回的任務。以下情境直接用普通對話即可，不必啟用模式：

- **一眼看穿的小改**：改錯字、單行組態調整、明確的一處重新命名或簡單格式化。
- **純探索性問答**：隨手問一個語法細節、概念解釋或臨時讀幾行檔案，不涉及改程式碼或下工程結論。

如果你透過 Custom Mode（Mac 按 Option+Enter，Windows 按 Alt+Enter，或在技能選單選 Use as Mode）開啟了常駐 `/poteto-mode`，臨時要做小改或換話題時有三種退出方式：

1. 直接在介面退出 Custom Mode，回到普通對話。
2. 留在同一工作階段但切換目標時，送出 `new task` 觸發重新匹配，或直接寫明「這一輪不需要按模式執行」。
3. 日常只需單次嚴謹執行時，改用普通 Enter 送出 `/poteto-mode`，它只附著在目前訊息，後續隨對話自然淡出。

## 控制 Token 與模型成本

`pstack` 的額外 Token 主要花在子代理和多模型評審面板上。需要控成本時，按下面四個開關逐一收緊：

1. **調降預算檔位或拆分主從模型**：重跑 `/setup-pstack`，將預算從預設的 `large`（`xhigh`）切到 `medium`（`high`）或 `small`（`medium`）。也可以讓主對話保持強模型，把高頻編碼或批次處理角色換成更輕快的模型。
2. **縮短評審面板清單**：`arena runners` 和 `interrogate reviewers` 的清單裡每寫一項就會多派一個子代理（包括 `auto` 或 `inherit-parent` 別名項）。把三人面板減為兩人，成本立刻降三分之一。
3. **用 `auto` 或 `inherit-parent` 跟隨主對話**：將非核心角色設為 `auto` 或 `inherit-parent`，子代理就會省略獨立模型欄位、直接複用父對話模型，避免在低配工作階段裡意外拉起昂貴模型。
4. **把常規驗證和 `/swarm` 交給快檔模型**：將 `swarm workers` 角色設為更快的模型檔位（在 Antigravity 下可將機械核查或批次處理角色設為 `flash` 或 `flash_lite`），把強推理留給根因定位和架構決策。

```text
/setup-pstack 把預設預算調整為 medium，並將 interrogate reviewers 精簡為兩個模型，保留我已自訂的編碼角色組態。
```

## 用 `/poteto-help` 零消耗選型與排錯

拿不準該選哪個 Skill，或想知道某條流程怎麼配時，先問 `/poteto-help`。它只回答問題、給出一條可直接複製的提示詞並附文件連結，**不會啟動實際任務**，避免在沒想好前白燒一輪工作流 Token。

```text
/poteto-help 我只想審查同事的一個小 PR 並核驗他的效能數字，應該用哪兩個指令？請只給建議和提示詞，先不要動手。
```

遇到執行跑偏或環境報錯時，按以下 FAQ 直接處置：

| 看到的現象 | 原因 | 處置方式 |
| --- | --- | --- |
| 聊了幾輪後 `/poteto-mode` 失效了 | 啟動時按的是普通 Enter，只生效一輪 | 用 Option+Enter（Mac）或 Alt+Enter（Win）開 Custom Mode，或每項新任務顯式帶 `/poteto-mode`。 |
| 隨口問的問題被當成上一任務的下一步 | 仍在同一清單上下文中 | 明確說 `new task`，或宣告本輪不需要套用模式。 |
| 改完 `/setup-pstack` 模型組態沒生效 | 規則檔案僅對新工作階段載入 | 關閉目前視窗，新開一個工作階段再執行。 |
| Token 開銷遠高於預期 | 預算檔位偏高或評審面板過長 | 重跑 `/setup-pstack` 選 `medium`/`small`，縮短面板清單，簡單改法不用 `/poteto-mode`。 |
| Skill 沒有自動觸發 | 除 `/setup-pstack` 外預設均設 `disable-model-invocation: true` | 手動輸入 `/<skill>`，或在 `/poteto-mode` 下由對應 Playbook 觸發。 |
| 在 Claude Code 中輸入 `/poteto-mode` 找不到指令 | Claude Code 為外掛指令統一加了命名空間前綴 | 改用 `/pstack:poteto-mode`、`/pstack:setup-pstack` 等帶 `pstack:` 前綴的寫法。 |
| 在 Antigravity 中模型規則沒被讀取 | Antigravity 不讀 `.mdc`，且缺少 `trigger: always_on` 會被靜默忽略 | 確認檔案在 `~/.gemini/config/rules/pstack-models.md` 且 YAML 標頭包含 `trigger: always_on`。 |
| 平行子代理互相覆寫了改動 | 多個寫入代理共用同一個工作區 | 要求每個代理使用獨立 Git worktree，或交由隔離分支/雲端工作區執行。 |
| 遇到 worktree 鎖定檔案或目錄衝突報錯 | 上次異常中斷遺留了過期鎖定或陳舊 worktree | 先跑 `git worktree list` 核對無活躍行程，再按 `worktree-cleanup` 清理並執行 `git worktree prune`。 |
| 過夜任務忙活很久卻沒有交付物 | `/loop` 只給了時長，沒有可判定真假的完成條件 | 改為可執行指令判定的驗收斷言（如測試全綠且舊呼叫清零）。 |
| 回覆只拿「建置通過」宣稱修好 | 違背 `prove-it-works` 原則 | 直接回覆：「按 prove-it-works 原則，貼出真實指令、流程或資料回讀輸出。」 |
| 子代理逾時或觸發配額耗盡 | 單次切片過大或高檔位模型額度觸頂 | 拆小 `/swarm` 切片，重跑 `/setup-pstack` 降檔，或檢查目前工作階段剩餘額度後重啟單步任務。 |
| Antigravity 配額按 4 倍消耗 | 外掛頂層 `agents/` 觸發 4 倍自訂代理配額計費 | 改用 [`pstack-all`](https://github.com/qiwihui/pstack-all)（`npx pstack-all --only agy --yes`）安裝，該打包移除頂層 `agents/` 並改由內建 `self` 與 `research` 路由。 |
| 想關閉 `pstack-all` 的自動路由 Hook | 支援 Hook 的端預設在工作階段啟動時注入 `SessionStart` 路由提示 | 在對應模型表加入 `session hook: off`，或設定環境變數 `PSTACK_SESSION_HOOK=off`（仍保留已校驗的角色覆蓋）。 |

## 升級與遷移注意點

升級外掛後，按下面四步確認環境與規則檔案同步到最新規範：

1. **核對目前版本**：查看外掛目錄下的 `plugin.json`（Antigravity 為 `.antigravity-plugin/plugin.json`），確認已更新到 `v0.15.51`。Claude Code 中第三方市場預設關閉自動更新，可在 `/plugin` 的市場頁開啟或手動更新；透過 [`pstack-all`](https://github.com/qiwihui/pstack-all) 安裝的多端環境可直接重跑 `npx pstack-all --yes`（或加 `--only <ids>`）同步升級。
2. **重跑 `/setup-pstack` 完成舊規則遷移**：舊組態中的 `# budget: unlimited` 會在重跑時自動遷為 `large`（目前所有角色均以 `xhigh` 為上限）；早於 `# defaults: 3` 的舊預設項與已退役角色行也會被自動清理，同時保留你手工改動過的角色選擇。
3. **核對各宿主規則路徑**：Cursor 寫入 `~/.cursor/rules/pstack-models.mdc`（含 `alwaysApply: true`）；Claude Code 寫入 `~/.claude/rules/pstack-models.md`（`pstack-all` 亦支援 `.claude/pstack-models.md`）；Antigravity 寫入 `~/.gemini/config/rules/pstack-models.md`（含 `trigger: always_on` 且只用 `inherit`/`pro`/`flash`/`flash_lite`，`pstack-all` 優先讀取 `~/.gemini/config/pstack-models.md`）；Codex 與 GitHub Copilot 分別讀取 `${CODEX_HOME:-~/.codex}/pstack-models.md` 與 `${COPILOT_HOME:-~/.copilot}/pstack-models.md`。
4. **新開工作階段驗證生效**：規則重寫完成後新開工作階段，先發一則 `/poteto-help` 檢查模型組態狀態再啟動正式任務。

## 下一步讀什麼

- 回到提示詞建構與執行中糾偏技巧：[寫好第一條指令與中途糾偏](./01-frame-prompts-and-steer.md)
- 深入了解按需路由、模型分檔與跨宿主適配原理：[核心架構、跨平台適配與安全自動化](../explanation/02-architecture-and-safe-automation.md)
- 對比 `/grill-me`、Superpowers、gstack 等主流 AI 工程工作流的邊界與混搭方式：[pstack 與主流 AI 工程工作流對比](../explanation/03-comparing-ai-engineering-workflows.md)
- 查閱術語表與專項參考清單：[專項參考與術語表](../reference/04-specialized-reference-and-glossary.md)
