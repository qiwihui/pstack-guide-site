---
title: "核心架構、跨平台適配與安全自動化"
lang: "zh-Hant"
version: "pstack v0.15.51"
part: "第三部分 · 平行協作、交付與團隊落地"
chapter: "17"
canonical_html: "https://pstack.qiwihui.com/zh-tw/explanation/02-architecture-and-safe-automation.html"
markdown_url: "https://pstack.qiwihui.com/zh-tw/explanation/02-architecture-and-safe-automation.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/zh-tw/llms.txt"
---

# 核心架構、跨平台適配與安全自動化

理解 `pstack` 的底層設計，只需要抓住三條主線：路由器如何保護有限的上下文視窗、模型與宿主適配層如何在不同工具間保持一致行為，以及為什麼工程經驗必須放進程式碼庫才能支撐安全的無人值守自動化。

## `/poteto-mode` 輕量路由器與子代理隔離

本機 `pstack` v0.15.51 包含 60 個技能目錄（36 個功能型 Skill 與 24 條 `principle-*` 判斷原則）、22 份 Playbook 工作清單和 2 個內建 Agent。如果開局把上百份文件全部塞進對話，模型既會被無關細則分散注意力，又會擠佔原始碼與錯誤日誌的空間，導致早期細節被提前壓縮遺失。這正是 `guard-the-context-window` 原則要防住的退化。

因此，`/poteto-mode` 被設計成一個僅百餘行的輕量路由器：

- **預設不自動注入**：除 `/setup-pstack` 外，多數技能在標頭宣告了 `disable-model-invocation: true`，裝完外掛不會往日常對話裡塞規則，只在你顯式呼叫或 Playbook 走到對應節點時按需讀取。
- **單輪附著與常駐模式分離**：按 Enter 送出 `/poteto-mode` 只對目前訊息生效，隨對話推進逐漸淡出；用 Custom Mode（Mac 按 Option+Enter，Windows 按 Alt+Enter，或在技能入口選 Use as Mode）啟動才會持續留在每輪上下文中，切換任務時說一句 `new task` 即可重選清單。
- **四層職責邊界清晰**：路由器只帶 24 條原則的一句話觸發索引，只有踩到對應節點（例如同一假設連改兩次仍失敗時讀取 `attack-the-premise`）才載入原文，回覆中也只引用本次實際讀過的原則。

| 元件類型 | 數量與位置 | 核心職責 | 何時進入上下文 |
| --- | --- | --- | --- |
| Playbook（工作清單） | 22 份，`poteto-mode/playbooks/` | 規定執行順序與驗收門檻 | 匹配任務後只讀 1 份，寫入待辦 |
| Principle（判斷原則） | 24 條，`principle-*` 目錄 | 約束工程取捨與驗證標準 | 路由器只帶索引，命中才讀全文 |
| Skill（可複用工具） | 36 個獨立技能目錄 | 封裝查因、設計、審查等動作 | 顯式呼叫或清單步驟觸發時載入 |
| `poteto-agent` | 內建子代理，`agents/` | 在隔離執行緒處理耗時大負載任務 | 主對話派發調查、改寫或審查時啟動 |

主執行緒與 `poteto-agent` 構成雙層隔離。普通通用子代理看不到斜線指令載入的規範，容易偏離工程要求；`poteto-agent` 啟動時首行即接收讀取 `worker.md` 的指令，完整讀取 `poteto-mode` 的 `SKILL.md` 與宿主適配文件，並按需查閱葉節點原則。面對長日誌、多檔案掃描或平行評審，主執行緒只傳遞檔案路徑指標，由子代理消化後只帶回精簡結論與驗證結果；預設每次新任務起新子代理，僅在需保留未提交改動、獨立工作區或執行中行程時才複用。

## 角色化模型路由與多宿主平台適配

把所有步驟交給最高推理檔位會讓批次檢查變慢變貴，全用輕量模型又會在複雜排錯上失手。`/setup-pstack` 將職責拆為 9 個角色（組態標記 `# defaults: 3`），分三組映射：5 個核心研發與判斷角色（`feature, refactoring`、`bug-fix`、`perf-issue`、`hillclimb`、`judgment and prose`）、3 個多模型評審與跨廠裁判角色（`arena runners`、`interrogate reviewers`、`arena cross-judge pool`），以及 1 個機械執行與驗證角色（`swarm workers`）。

預算分 `large`（`xhigh`）、`medium`（`high`）與 `small`（`medium`）三檔，均以 `xhigh` 為上限並沿 `xhigh > high > medium > low` 階梯平移。跨廠裁判池按清單順序挑選與父對話不同廠商的模型（同一廠商不互相裁判）；設為 `inherit-parent` 或 `auto` 的角色跟隨父對話模型且不擔任裁判。

`pstack` 技能原文按 Cursor 介面編寫，跨宿主執行時透過適配層（Harness）翻譯工具名、模型欄位與專屬功能：

| 適配維度 | Cursor（原生基準） | Claude Code | Antigravity |
| --- | --- | --- | --- |
| 指令格式 | 無前綴，如 `/poteto-mode` | 帶 `pstack:` 前綴，如 `/pstack:poteto-mode` | 無前綴，直接用 `/poteto-mode` |
| 模型規則檔案 | `~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md` | `~/.gemini/config/rules/pstack-models.md`（須含 `trigger: always_on`） |
| 模型指定方式 | 精確 slug 或 `inherit-parent`/`auto` | 按 Claude Code 適配映射 | 四檔列舉 `inherit`、`pro`、`flash`、`flash_lite`（禁傳 Cursor slug） |
| 子代理與隔離 | `Task`、`poteto-agent`、`environment: "cloud"` | 按 Claude Code 適配映射 | `invoke_subagent`、`self`/`research`/`poteto-agent`、`Workspace: "branch"` 或 `"share"` |
| 專屬功能處理 | 原生支援 `/loop`、Bugbot、Automations | 遇專屬步驟輸出一行跳過說明後繼續 | Automations 或無檢查的 Bugbot 寫 `Skipped in Antigravity:` 並繼續；PR 改用 `gh` |

這種顯式降級策略保證一套工程流程能在多類宿主穩定複用：有原生等價能力的直接映射（如 Antigravity 用 `gh pr create` 替代內建 PR 工具、用獨立角色提示詞執行多代理審查），純平台專屬步驟則透明跳過而不中斷主流程。

為了把這套流程無改動地擴展到更多 Agent 執行端，配套專案 [`pstack-all`](https://github.com/qiwihui/pstack-all) 原樣同步上游 `cursor/plugins/pstack`（60 個 Skill 與 2 個 Agent），透過獨立適配器建置 `claude-code`、`antigravity`、`codex`、`copilot` 與共享 `~/.agents/skills/`（`skills`）五套分發組件，並在支援 Hook 的端捆綁 `SessionStart` 自動路由腳本與 POSIX `awk` 模型表校驗。針對 Antigravity 對外掛 `agents/` 目錄按 4 倍配額計費的行為，其 Antigravity 產物移除了頂層 `agents/`，把代理提示詞遷至 `references/agents/` 並改由內建 `self` 與 `research` 路由執行。

## 程式碼庫作為持久記憶與安全自動化的四個階段

聊天視窗是易失的。新開工作階段、上下文壓縮或平行派生子代理後，口頭叮囑就會消失；新 Agent 只會照著打開的附近程式碼照抄。按 `encode-lessons-in-structure` 原則，需要長期生效的經驗必須沉澱進儲存庫的五類持久載體：架構與靜態檢查、專案本機驗證 Skill、修訂後的規則與工作流、按 `build-the-lever` 原則封裝的可複用控制腳本，以及可審計的 `decisions.tsv` 決策軌跡。

在儲存庫具備自檢能力之前直接開過夜迴圈，只會成倍放大返工。邁向安全的無人值守自動化必須依序跨過四個階段：

1. **直接驗證**：先按真實路徑親手或盯著 Agent 跑通一次，摸清真實輸出和異常訊號，絕不用「編譯通過」或純 Mock 代替。
2. **可重現工作流**：把人類用來判斷對錯的訊號封裝成 Agent 可呼叫的驗證 Skill 或控制 CLI（`build-the-lever`），讓每步都能自證通過。
3. **程式碼庫成為共享記憶**：把重複踩雷鎖進型別、Lint 與模組邊界，清理會誤導子代理的舊寫法，使跨工作階段交接不依賴聊天歷史。具體操作見[團隊規範固化與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md)。
4. **安全無人值守自動化**：在前三階段站穩後，才啟用帶可判定完成條件的過夜迴圈與批次佇列，並按 `make-operations-idempotent` 要求讓腳本與狀態寫入具備冪等性（先讀現態補差值、原子替換關鍵檔案、自動清理過期鎖定），確保崩潰重跑也能收斂到正確狀態。具體執行步驟見[無人值守長程執行、暫停與跨工作階段交接](../how-to/12-overnight-and-handover.md)。

## 下一步讀什麼

- 回顧為何驗證必須先於平行擴展：[為什麼驗證必須先於平行擴展](./01-why-verification-precedes-scale.md)
- 查看無人值守執行、暫停與審計的具體提示詞：[無人值守長程執行、暫停與跨工作階段交接](../how-to/12-overnight-and-handover.md)
- 學習如何把反覆踩雷固化進儲存庫與自訂 Skill：[團隊規範固化與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md)
- 了解何時不用 `/poteto-mode`、成本控制與排錯方案：[成本邊界、升級與疑難排解 FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md)
- 橫向對比 `/grill-me`、Superpowers、gstack 等主流工程工作流並做選型混搭：[pstack 與主流 AI 工程工作流對比](./03-comparing-ai-engineering-workflows.md)
