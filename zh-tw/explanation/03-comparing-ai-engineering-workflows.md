---
title: "pstack 與主流 AI 工程工作流對比"
lang: "zh-Hant"
version: "pstack v0.15.51"
part: "第三部分 · 平行協作、交付與團隊落地"
chapter: "18"
canonical_html: "https://pstack.qiwihui.com/zh-tw/explanation/03-comparing-ai-engineering-workflows.html"
markdown_url: "https://pstack.qiwihui.com/zh-tw/explanation/03-comparing-ai-engineering-workflows.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/zh-tw/llms.txt"
---

# `pstack` 與主流 AI 工程工作流對比

很多團隊跨過「對話式寫程式碼」的階段後，都會開始尋找更穩定的工程流程。除了 `pstack`，社區目前使用較多的還有 Matt Pocock 的 `mattpocock/skills`（代表指令 `/grill-me`）、`obra/superpowers`、`garrytan/gstack`、`EveryInc/compound-engineering-plugin` 以及規範驅動的 `github/spec-kit` 和 `BMAD-METHOD`。

這幾套方案都在反對「提示詞一寫完就讓 AI 自由發揮」，但切入點、強制門檻和沉澱經驗的方式不同。理解它們的邊界，有助於決定何時單用 `pstack`，何時把不同流程的優勢混搭起來。

## 六套主流工作流定位總覽

| 方案（來源） | 核心入口與代表指令 | 最強環節 | 沉澱經驗的方式 | 最適合的團隊與情境 |
| --- | --- | --- | --- | --- |
| `pstack`（Lauren Tan） | `/poteto-mode` 單入口按需路由 Playbook、Skill 與原則 | 執行時實證、存量排錯調校、多模型審查（`/interrogate` `/arena`）、TLA+/Lean 4 | `/correct` 四級防錯：優先改程式碼結構、測試與校驗腳本，文字規則放最後 | 存量複雜程式碼庫、高可靠交付、需要統一涵蓋排錯/效能/重構/過夜執行的團隊 |
| `mattpocock/skills`（Matt Pocock） | `/grill-me` -> `/to-spec` -> `/to-tickets` -> `/tdd` -> `/code-review` | 編碼前按決策樹逐輪反問（附推薦答案），把需求與邊界問透 | `/grill-with-docs` 寫架構決策紀錄與術語表 | 需求模糊、介面邊界未定、希望先和 AI 把設計聊透再寫程式碼的情境 |
| `obra/superpowers`（Jesse Vincent） | `brainstorming` -> `writing-plans` -> `subagent-driven-development` -> TDD | 強制硬門檻：2 至 5 分鐘原子任務、每任務獨立子代理、強制紅綠 TDD | 模組化技能與兩階段審查（先查規範一致，再查程式碼品質） | 單元測試基礎完善、希望用強紀律防止 AI 跳過測試的研發團隊 |
| `garrytan/gstack`（Garry Tan / YC） | `/office-hours` `/plan-ceo-review` -> `/review` -> `/browse` `/qa` -> `/ship` | 產品/CEO 視角評審加內建常駐 Chromium 瀏覽器實點實測 QA 閉環 | 角色化 `SKILL.md` 加帶驗證證據的 PR/CHANGELOG 發布流 | Web/SaaS 創業團隊、強調前端真實互動驗收與快速發版 |
| `compound-engineering`（EveryInc） | `/ce-explain` -> `/ce-plan` -> `/ce-work` -> `review` -> `/ce-compound` | 任務結束後的複利閉環：自動彙整教訓供下一次計畫檢索 | `docs/solutions/`（帶 YAML 中繼資料的知識庫）加規則檔案 | 長期迭代同一業務儲存庫、希望團隊知識隨任務累積的工程團隊 |
| `github/spec-kit` 與 `BMAD-METHOD` | `/specify` -> Plan -> Tasks（Spec Kit）；多角色敏捷團隊（BMAD） | 規範驅動開發（SDD），強調先簽字確認正式規格文件再生成程式碼 | 版本化的 Markdown 規格文件或 YAML 敏捷藍圖 | 從 0 到 1 建新模組、跨多款工具協作（Spec Kit）或完整敏捷角色模擬（BMAD） |

## 逐項拆解：與 `pstack` 的核心差異

### 1. 對比 Matt Pocock 的 `/grill-me`（`mattpocock/skills`）

兩套體系都反對「需求沒對齊就埋頭寫程式碼」，但推進設計澄清的方法不同。

`/grill-me` 的核心機制是決策樹與決策前沿：它會梳理出互相依賴的決策點，只追問前置條件已經落定的問題，並且每條問題都附帶推薦答案，靠人機多輪訪談把隱藏假設清零，再走 `/to-spec` 和 `/to-tickets`。

`pstack` 雖然也在編碼前提供 `/in-your-own-words`、`/sharpen`、`/reframe` 和 RGDD，但更強調另一條邊界：凡是能靠實驗驗證的技術選型，不要在對話裡反覆猜測，直接寫最小原型用執行結果定奪，只把產品偏好留給人做決定，隨後把重點放在執行時取證、對抗審查與合併。

兩者非常適合配合使用：需求模糊時先跑一輪 `/grill-me` 把產品和介面邊界定清，再把定型契約交給 `/poteto-mode` 執行實作、驗證與審查。

### 2. 對比 `obra/superpowers`

兩套體系都強呼叫隔離上下文的子代理防污染、用 `git worktree` 隔離分支、先定計畫再寫程式碼，但對 TDD 的剛性與流程粒度看法不同。

`superpowers` 把紅綠 TDD 設成硬門檻（先寫業務程式碼再補測試會被規則要求刪掉重來），並固定拆解成 2 至 5 分鐘完成的原子子任務，每個任務配獨立實施子代理和「規範一致 + 程式碼品質」兩階段審查。

`pstack` 的 `/tdd` 主張「寧可不加測試，也不加壞測試」：只要存在低成本本機測試路徑就先寫失敗測試；但在需要重型鷹架或脆弱 Mock 的情境（如真實介面、非同步鏈路），允許跳過單元測試，改用 `/create-verification-skill` 跑真實執行檢查備援，同時補充了效能取樣與 TLA+/Lean 4 形式化建模能力。

### 3. 對比 `garrytan/gstack`

兩者都拒絕「編譯通過就算完」，要求以可重複執行的真實執行結果作為交付前提。

`gstack` 的特點是把創業團隊角色（`/office-hours`、`/plan-ceo-review`、`/plan-eng-review`、`/review`、`/qa`、`/ship`）與一個內建常駐 Chromium 背景行程（`/browse`）打包成開箱即用的 Web 交付流水線，前後端全端產品團隊上手最快。

`pstack` 不綁定瀏覽器執行環境，定位更偏通用工程底座：既能配合專案自己的瀏覽器驗收腳本，也原生涵蓋後端效能剖析（`trace-forensics`、`hillclimb`）、狀態機形式化證明與長時過夜無人值守流程。

### 4. 對比 `EveryInc/compound-engineering-plugin`

兩套流程都認為「不能指望 AI 靠聊天記憶改掉老毛病」，任務完成後必須把教訓寫回儲存庫。

`compound-engineering` 把 `/ce-compound` 做成顯式收尾階段，將踩雷經驗、成功做法和設計取捨沉澱成帶 YAML 中繼資料的 `docs/solutions/` 知識文件，供下一次 `/ce-plan` 自動檢索複用。

`pstack` 的 `/correct` 則按四級防錯階梯推進：優先調整程式碼結構與型別約束讓錯誤寫不出來，其次補自動化測試與靜態檢查攔在合併前，把「寫入規則文件讓 AI 閱讀」排在最後一位。前者偏重團隊經驗知識庫，後者偏重程式碼級硬攔截。

### 5. 對比 `github/spec-kit` 與 `BMAD-METHOD`

兩者同屬規範驅動派，用顯式階段產物取代即興對話。`github/spec-kit` 透過 `specify` CLI 串聯輕量 Markdown 規格流水線，並相容 40 多款編碼工具；`BMAD-METHOD` 則透過架構師、產品經理、測試等敏捷人設與 YAML 藍圖協同產出設計。

這類框架非常適合從 0 到 1 建構全新模組並長期留存正式規格文件。但在存量系統裡排查線上缺陷、定位慢查詢、做行為保真重構或處理 PR 討論串時，每次都走一遍完整規格流會偏重；`pstack` 透過單入口按需載入 22 套 Playbook，在存量維護與高頻日常任務裡切換更輕量。

## 如何選型與混搭

如果按團隊目前主力情境做單選，可以參考下面的取捨：

- **存量複雜系統日常維護、效能調校與嚴格程式碼審查**：主用 `pstack`。
- **0 到 1 的 Web/SaaS 產品迭代且強依賴瀏覽器驗收**：可直接用 `gstack`。
- **單元測試基礎完善、需要強制紅綠 TDD 紀律防 AI 偷懶**：優先看 `obra/superpowers`。
- **重視正式規格留檔、團隊使用多種不同 IDE 與 CLI**：參考 `github/spec-kit` 或 `BMAD-METHOD`。
- **希望把每次排錯與設計經驗沉澱成可檢索團隊知識庫**：參考 `compound-engineering`。

實際導入中不必非此即彼，一套成本較低的混搭組合是：

1. **前期需求對齊**：任務模糊時先用 `/grill-me`（或 `gstack` 的 `/office-hours`）透過多輪問答定清產品邊界。
2. **編碼、驗證與審查**：把收斂後的邊界交給 `/poteto-mode` 執行原型對比、實作、執行時驗證與 `/interrogate` 審查。
3. **長期防錯沉澱**：能寫進型別、測試和腳本的，用 `pstack` 的 `/correct` 做硬攔截；偏業務上下文與排錯思路的，按 `compound-engineering` 的做法歸檔到儲存庫文件目錄。

## 下一步讀什麼

- 回顧單入口路由與安全自動化四階段設計：[架構原理與安全自動化的四個階段](02-architecture-and-safe-automation.md)
- 在編碼前鎖定契約與原型對比：[編碼前設計契約、提問與最小原型](../how-to/03-design-contracts-and-prototypes.md)
- 將高頻踩雷轉化為程式碼級防錯約束：[團隊防錯固化與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md)
- 查看 `pstack` 的適用邊界與成本控制：[何時不用 pstack、成本控制與排錯 FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md)
