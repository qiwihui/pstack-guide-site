---
title: "36 個 Skill 與 2 個內建 Agent 全量速查表"
lang: "zh-Hant"
version: "pstack v0.15.51"
part: "第四部分 · 全量速查與技術參考"
chapter: "21"
canonical_html: "https://pstack.qiwihui.com/zh-tw/reference/02-skills-reference.html"
markdown_url: "https://pstack.qiwihui.com/zh-tw/reference/02-skills-reference.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/zh-tw/llms.txt"
---

# 36 個 Skill 與 2 個內建 Agent 全量速查表

本速查表基於本地 `pstack` 外掛原始碼（`v0.15.51`）整理，涵蓋全部 36 個非原則類 Skill（可按需呼叫的任務指令包）與 2 個內建 Agent（由主工作階段派發執行的子代理）。文中 24 條 `principle-*` 編碼原則屬於單條約束規則，由 `/poteto-mode` 在執行中按需引用，不計入這 36 個工具型 Skill。

## 呼叫模式與通用邊界

在使用下表前，先區分 `pstack` 中能力載入的三種觸發方式：

- **自然語言自動觸發**：在全部 36 個 Skill 中，只有 `/setup-pstack` 未設定 `disable-model-invocation: true`。當你在對話中提到設定模型或推理預算時，系統會自動載入它。其餘 35 個 Skill 均禁止模型擅自載入。
- **使用者顯式觸發**：在對話框輸入 `/<name>` 直接執行對應 Skill。若你在 Claude Code 中使用該外掛，命令統一帶有外掛前綴，即 `/pstack:<name>`，例如 `/pstack:poteto-mode`。
- **工作流內部路由**：當你啟動 `/poteto-mode`（`pstack` 的任務總入口）後，它會根據任務匹配對應的 Playbook（分步執行清單），並在步驟需要時自動呼叫其他 Skill（例如跨模組改介面前呼叫 `/architect`、交付文件前呼叫 `/unslop`）。在 Cursor 中，用 Enter 送出 `/poteto-mode` 僅在當前幾輪生效；使用 `Option+Enter`（Mac）或 `Alt+Enter`（Windows）將其設為 Custom Mode（持久模式）後，它會在整個工作階段中持續生效，直到你主動退出或輸入「new task」切換任務。

此外，部分 Skill 會指定獨立的模型角色或檔案路徑作用域。例如 `/typescript-best-practices` 帶有 `paths: ["**/*.ts", "**/*.tsx"]` 路徑限定；`arena`、`swarm`、`interrogate` 等多代理工作流會讀取 `/setup-pstack` 產生的模型設定檔（Cursor 中為 `~/.cursor/rules/pstack-models.mdc`，Antigravity 中為 `~/.gemini/config/rules/pstack-models.md`）。

## 36 個非原則類 Skill 速查表

### 入口、設定與協助（3 個）

| Skill | 呼叫方式 | 核心作用（白話說明） | 適用邊界與不適用場景 | 實戰章節 |
| --- | --- | --- | --- | --- |
| `/poteto-mode` | 手動輸入 `/poteto-mode`（單次或 Custom Mode 持久模式） | 任務總調度入口。把需求匹配到 22 個內建 Playbook 之一，建立待辦清單，按步呼叫相關 Skill、Principle（執行原則）和 `poteto-agent` 完成開發與真實執行驗證。 | 適合有明確驗證標準的工程任務；閒聊或簡單問答不要掛載。不要在提示詞裡硬寫一長串 Skill 呼叫順序，交由 Playbook 決定即可。 | [首個帶驗證的任務](../tutorials/01-first-verified-task.md)、[底層架構與按需路由](../explanation/02-architecture-and-safe-automation.md) |
| `/setup-pstack` | 自動觸發（匹配設定/預算相關表述）或手動 `/setup-pstack` | 偵測當前可用的模型清單，讓你選擇推理預算（`large`、`medium`、`small`），產生按角色分配模型的規則檔案，並按專案情況詢問是否產生執行時或形式化驗證 Skill。 | 修改後的設定僅對**新開工作階段**生效，當前對話不會即時切換。不會跳過模型可用性校驗去寫入未授權的模型識別碼。 | [首個帶驗證的任務](../tutorials/01-first-verified-task.md)、[成本控制與排障指南](../how-to/14-cost-boundaries-and-troubleshooting.md) |
| `/poteto-help` | 手動輸入 `/poteto-help` | 嚮導與選型問答。幫你排查模型設定、成本消耗、執行偏離等問題，並針對具體任務推薦對應的 Skill 或 Playbook，附帶可直接複製使用的提示詞範例。 | 僅用於提問和選型指導，不會直接動手改程式碼。若你的訊息本身是在下達研發任務（如「用 pstack 修這個 Bug」），應直接走 `/poteto-mode`。 | [寫好提示詞與中途糾偏](../how-to/01-frame-prompts-and-steer.md)、[成本控制與排障指南](../how-to/14-cost-boundaries-and-troubleshooting.md) |

### 需求打磨與溝通表達（6 個）

| Skill | 呼叫方式 | 核心作用（白話說明） | 適用邊界與不適用場景 | 實戰章節 |
| --- | --- | --- | --- | --- |
| `/in-your-own-words` | 手動輸入 `/in-your-own-words`，或由 `/interrogate` 自動呼叫 | 讓 AI 在動手前用自己的話複述你的目標與要解決的問題，幫你核對雙方理解是否一致。 | 只做理解對齊，不寫程式碼也不產方案。適合需求容易產生歧義時的前置確認。 | [寫好提示詞與中途糾偏](../how-to/01-frame-prompts-and-steer.md) |
| `/sharpen` | 手動輸入 `/sharpen` | 先診斷當前需求缺了什麼（資深專家會補充什麼、最原始的一手材料是什麼、用什麼工具、怎麼客觀驗證），再把提示詞重寫得更深入而非更龐大。 | 只回傳重寫後的提示詞，**不會直接執行任務**。產品偏好類選擇留給你自己定，實驗能測出的選項則要求後續 Agent 先做原型對比。 | [寫好提示詞與中途糾偏](../how-to/01-frame-prompts-and-steer.md) |
| `/reframe` | 手動輸入 `/reframe` | 根據你的程式碼和描述，提煉 8 至 12 個行業專業術語及鄰近領域的同類解法，核驗每條外部引用後，用更精準的術語重寫你的需求描述。 | 當你隱約知道想做什麼、但不確定業界標準叫法時使用。無法核實來源的連結與術語會被刪掉，不硬湊內容。 | [寫好提示詞與中途糾偏](../how-to/01-frame-prompts-and-steer.md) |
| `/bro` | 手動輸入 `/bro` | 把 AI 剛剛發出的上一條回覆，去掉行話和冗長修飾，用口語化的短句重新講一遍。 | 僅改寫上一條訊息的表達，不重新查程式碼或推翻原結論。 | [寫好提示詞與中途糾偏](../how-to/01-frame-prompts-and-steer.md)、[團隊規範與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md) |
| `/unslop` | 手動輸入 `/unslop`，或由 `/poteto-mode`、`/technical-writing` 等流程路由呼叫 | 按固定規則編號清單清理文字中的「AI 腔」，刪掉空泛副詞、套話、破折號、裝飾性 emoji、濫用比喻和多餘總結。 | 適用於文件、PR 描述、回覆正文和決策日誌；不負責更改技術內容本身。 | [團隊規範與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md) |
| `/technical-writing` | 手動輸入 `/technical-writing`，或由 `/poteto-mode` 在寫文件/PR/提交訊息時呼叫 | 按 Diátaxis 文件分類（教學、操作指南、參考、解釋）、Google 開發者風格、簡明技術英語（STE）和 `/unslop` 規範撰寫或審查技術文件。 | 不用於產品介面裡的終端使用者文案（UI 文案應遵循產品自身規範）；寫 PR 描述時要求一分鐘可讀完，長日誌改用連結附在外部。 | [團隊規範與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md) |

### 程式碼理解與上下文檢索（4 個）

| Skill | 呼叫方式 | 核心作用（白話說明） | 適用邊界與不適用場景 | 實戰章節 |
| --- | --- | --- | --- | --- |
| `/how` | 手動輸入 `/how`，或由 `/teach` 呼叫 | 派發唯讀子代理（`readonly: true`）探索程式碼庫，從架構視角講清楚「某模組現在怎麼運作」或「新程式碼該放在哪一層」。 | 唯讀不改程式碼，重點回答運作機制與歸屬分層；若想知道「當初為什麼這麼設計」，改用 `/why`。 | [看懂陌生程式碼](../how-to/02-understand-unfamiliar-code.md) |
| `/why` | 手動輸入 `/why`，或由 `/teach`、`/no-comments`、`comment-sicko` 呼叫 | 從提交紀錄、PR 討論和歷史變更（而非僅看當前原始碼）中查明某段程式碼、某個閾值或設計決策背後的原因，並給出明確引用與推斷標註。 | 遇到紀錄缺失時會直接說明「紀錄未回答」，不編造原因；不負責講解當前程式碼逐行如何運作。 | [看懂陌生程式碼](../how-to/02-understand-unfamiliar-code.md)、[審查他人 PR 與處理討論串](../how-to/10-review-others-prs-and-threads.md) |
| `/teach` | 手動輸入 `/teach` | 平行調度 `/how` 和 `/why`，再用逐層遞增的短段落、白話例子和分步圖示（如 Mermaid 流程圖或架構草圖）把一個模組或改動講透。 | 目標是讓你理解而非直接改程式碼；回答中會保留 `/why` 對歷史結論確定性的嚴謹措辭，不把猜測說成事實。 | [看懂陌生程式碼](../how-to/02-understand-unfamiliar-code.md)、[審查他人 PR 與處理討論串](../how-to/10-review-others-prs-and-threads.md) |
| `/recall` | 手動輸入 `/recall` | 跨歷史工作階段（按檔案修改時間檢索，預設近 7 天）和共享紀錄（Git、Issue、PR、工單、錯誤追蹤）重建你在某個主題上的工作上下文，輸出簡明現況簡報。 | 適合切換對話串後找回進度或接手積壓問題；若只是恢復某一個具體分支或單次工作階段用 `session-pickup` 清單，若只想看當前對話最後一條訊息之後的進展用 `/ketchup`。 | [看懂陌生程式碼](../how-to/02-understand-unfamiliar-code.md)、[長時無人值守與斷點接管](../how-to/12-overnight-and-handover.md) |

### 架構設計、編碼與程式碼審查（7 個）

| Skill | 呼叫方式 | 核心作用（白話說明） | 適用邊界與不適用場景 | 實戰章節 |
| --- | --- | --- | --- | --- |
| `/architect` | 手動輸入 `/architect`，或由 `/poteto-mode`、`/no-comments`、`/figure-it-out` 呼叫 | 寫程式碼前先梳理受影響的系統，對比兩種結構方案（型別定義、函式簽章、模組邊界），選出狀態歸屬單一、呼叫方負擔最小的方案並全程跟進落地。 | 適合跨函式邊界或複雜狀態改動；若單次嘗試分歧很大或屬於重大爭議設計，會自動建議改走 `/arena`。簡單單函式修改無需呼叫。 | [契約設計與原型試探](../how-to/03-design-contracts-and-prototypes.md)、[開發新功能與重構](../how-to/05-build-features-and-refactor.md) |
| `/tdd` | 手動輸入 `/tdd`，或由 `bug-fix` 清單路由呼叫 | 先寫一個能穩定重現當前 Bug 的最小失敗測試並執行確認失敗，再寫最小修復程式碼讓測試通過，用執行結果證明修復有效。 | 僅在專案已有低成本本地測試路徑時使用。若寫單元測試需要大範圍 Mock、搭建重型環境或測試本身極脆弱，應跳過它，改用真實介面/腳本重現驗證。 | [排查與修復 Bug](../how-to/04-investigate-and-fix-bugs.md) |
| `/typescript-best-practices` | 手動輸入 `/typescript-best-practices`，或設定路徑匹配 `**/*.ts` 與 `**/*.tsx` | 執行 TypeScript 16 條工程規範：用可辨識聯合型別與建構約束消除非法狀態、禁止無校驗的 `as` 強制轉型與 `any`、在系統邊界用 Schema 解析外部資料、用 `never` 做分支窮盡檢查。 | 僅面向 `.ts` 和 `.tsx` 程式碼閱讀與編輯；鼓勵在本地執行真實元件或框架原語，不濫用 Mock 或在交付程式碼裡留 `console.log`。完整 16 條對照見 [專項速查與術語表](04-specialized-reference-and-glossary.md)。 | [開發新功能與重構](../how-to/05-build-features-and-refactor.md)、[平行開發與程式碼審查](../how-to/09-parallel-work-and-code-review.md) |
| `/no-comments` | 手動輸入 `/no-comments`，或由 `/poteto-mode` 在提審前呼叫 | 派發 `comment-sicko` 清理變更範圍內的多餘註解和壞程式碼掩飾註解，然後由主代理基於它的報告逐項修復根因、執行 `/architect`（若需重構）並把關鍵約束固化進型別或測試。 | 只在提交審查前針對指定檔案或相對 `main` 的改動執行；若 `comment-sicko` 誤刪白名單註解或越界改程式碼，主代理會回滾重跑，二次失敗則中止任務。 | [平行開發與程式碼審查](../how-to/09-parallel-work-and-code-review.md) |
| `/blast-radius` | 手動輸入 `/blast-radius` | 分析一個小改動在程式碼搜尋（grep）之外可能破壞的下游行為，找出確保本次改動安全的「唯一關鍵事實」，並寫出實際執行外部函式庫或目標程式碼的腳本來證明它。 | 只寫文字分析不算完成，必須用真實腳本或重現結果來證明或標明 `unproven`；大範圍重構建議配合 `/arena` 多模型交叉排查。 | [平行開發與程式碼審查](../how-to/09-parallel-work-and-code-review.md)、[審查他人 PR 與處理討論串](../how-to/10-review-others-prs-and-threads.md) |
| `/interrogate` | 手動輸入 `/interrogate`，或由 `/poteto-mode` 針對爭議設計呼叫 | 派發多個不同模型的對抗審查者（預設 3 個），各自在獨立 Worktree（Git 隔離工作樹）裡嘗試攻破你的改動或方案，只保留**有真實執行命令和錯誤輸出**的缺陷報告。 | 純風格吐槽、命名建議或未實際執行的猜測會被直接剔除；只負責報告被證實的問題，**不會替你修改程式碼**。 | [平行開發與程式碼審查](../how-to/09-parallel-work-and-code-review.md)、[審查他人 PR 與處理討論串](../how-to/10-review-others-prs-and-threads.md) |
| `/benchmark-checklist` | 手動輸入 `/benchmark-checklist`，或由 `perf-issue`、`hillclimb` 清單呼叫 | 對效能測試數字進行七項核查（是否找到瓶頸上限、設定是否對齊生產、是否突破硬體物理極限、是否統計錯誤請求、是否交替執行 5 次以上、端對端佔比、工作是否真被執行）。 | 任何效能提升結論或工具選型前必過此表；缺少瓶頸定位、設定未調校或未確認錯誤率的基準測試，結論只能標為 `inconclusive`（無定論）。 | [效能定位與持續調校](../how-to/06-profile-and-optimize-perf.md) |

### 平行協作、長程託管與工具搭建（5 個）

| Skill | 呼叫方式 | 核心作用（白話說明） | 適用邊界與不適用場景 | 實戰章節 |
| --- | --- | --- | --- | --- |
| `/arena` | 手動輸入 `/arena`，或由 `/poteto-mode`、`/architect` 呼叫 | 六階段競優流程（定標準、平行多模型、跨廠商裁判評分、選底座、手工嫁接優點、最終驗證）。讓多個子代理在各自隔離目錄同時實作同一需求，取長補短合併出最佳方案。 | 跨廠商裁判必須避開主對話所用模型家族。適合探索關鍵結構方案；如果各候選方案徹底發散，說明題目沒定義清楚，應重定標準再跑而非硬拼。 | [平行開發與程式碼審查](../how-to/09-parallel-work-and-code-review.md) |
| `/swarm` | 手動輸入 `/swarm`，或由 `/poteto-mode` 扇出任務時呼叫 | 把大任務拆成互不衝突的分片，或讓多個 Worker 按同題競速（支援 `first pass`、`rank all`、`best-of` 規則），預設在雲端隔離環境平行執行並彙整為單份報告。 | 適合批量獨立檢查、多分支對比驗證；不負責把多個版本揉合成一個程式碼檔案（合優用 `/arena`）。只有需存取本地裝置資源時才切回 `local` 環境。 | [平行開發與程式碼審查](../how-to/09-parallel-work-and-code-review.md) |
| `/figure-it-out` | 手動輸入 `/figure-it-out`，或由 `/poteto-mode` 在無合適現成 Playbook 時路由呼叫 | 為跨模組大遷移或無人值守長程任務現場設計一套可審計流程：先明確可證偽的完成條件、風險等級與實驗驗證夾具，再逐單元做實驗驗證，並用 `/show-me-your-work` 紀錄決策軌跡。 | 適合耗時較長、需要事後向人交代清楚的複雜改造；簡單常規任務直接由標準 Playbook 處理，不要過度設計。 | [長時無人值守與斷點接管](../how-to/12-overnight-and-handover.md) |
| `/show-me-your-work` | 手動輸入 `/show-me-your-work`，或由 `/poteto-mode`、`/figure-it-out` 呼叫 | 維護一份只追加不修改的 TSV 決策日誌（預設放在本地 `decisions.tsv`），紀錄每個關鍵決策的時間、階段、原因、證據路徑和結果，並在交差前對比對話紀錄自查及引入異廠商模型審計。 | 跳過瑣碎操作，只記決策分叉、單元驗收、回滾與阻塞點；常規小任務無需開啟，避免額外維護成本。 | [長時無人值守與斷點接管](../how-to/12-overnight-and-handover.md) |
| `/make-bot-ui` | 手動輸入 `/make-bot-ui` | 搭建一套點擊頁面按鈕即可透過 Webhook 喚醒 Grok Bot 的本地網頁主控台，包含建立 Webhook Routine、透過金鑰請求卡安全收集 Sender Key、伺服器端轉發以及可選的 Tailscale 內網穿透設定。 | 傳送金鑰嚴禁出現在前端頁面、聊天文字或 Skill 文件中，必須儲存在伺服器端設定目錄；本地服務需監聽 `0.0.0.0:<port>` 才能被 Tailscale 節點存取。參數清單見 [專項速查與術語表](04-specialized-reference-and-glossary.md)。 | [團隊規範與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md) |

### 工作階段進度同步（2 個）

| Skill | 呼叫方式 | 核心作用（白話說明） | 適用邊界與不適用場景 | 實戰章節 |
| --- | --- | --- | --- | --- |
| `/ketchup` | 手動輸入 `/ketchup` | 用 `/bro` 的白話風格總結**當前對話從你上一條訊息之後**發生的所有實質變化，先給配圖/流程圖，再按條目列出等待你拍板或操作的事項，並給出建議選項與風險。 | 嚴格唯讀，不改程式碼不啟任務；總結字數盡量壓在 100 詞（英文計算基準）以內，但絕不為了湊短而省略待你決策的事項。若需跨多個歷史工作階段找回上下文，用 `/recall`。 | [長時無人值守與斷點接管](../how-to/12-overnight-and-handover.md) |
| `/ketchup-video` | 手動輸入 `/ketchup-video` | 在 `/ketchup` 的基礎上，把「發生了什麼」渲染成一段帶底部字幕的無聲橫向投影片影片（最多 10 頁，按新增字數控制停留秒數），把待你拍板的事項放在影片下方文字區。 | 僅允許在儲存庫外渲染影片檔案，其餘過程保持唯讀；每頁投影片只講一件事，禁止塞入文字清單或未真實擷取的假介面截圖。 | [長時無人值守與斷點接管](../how-to/12-overnight-and-handover.md) |

### 執行時驗證與形式化驗證（5 個）

| Skill | 呼叫方式 | 核心作用（白話說明） | 適用邊界與不適用場景 | 實戰章節 |
| --- | --- | --- | --- | --- |
| `/create-verification-skill` | 手動輸入 `/create-verification-skill`，或由 `/setup-pstack` 引導建立 | 先調研你的專案啟動方式、使用者互動介面（Web、CLI、TUI、API 等）和可擷取證據，再產生專案本地的 `/verify-<app>` Skill 與功能地圖，並親自跑通一遍才交付。 | 面向後續接手的 Agent 編寫，禁止保留預留位置，且清理環境時不得誤刪驗證截圖或日誌；若儲存庫當前連建置啟動都失敗，需先修通或報錯。 | [建立執行時驗證 Skill](../how-to/07-build-runtime-verification.md) |
| `/maintain-verification-skill` | 手動輸入 `/maintain-verification-skill` | 定期巡檢已有的 `/verify-<app>` 技能和功能地圖：平行核對原始碼實作、用單個工作階段實測每個功能點，只編輯驗證技能目錄自身，輸出 `clean`、`changed` 或 `blocked` 結果。 | 絕不順手修改業務產品程式碼；如果發現產品本身壞了，只紀錄為產品回歸問題，禁止在文件裡改寫預期去遷就 Bug。 | [建立執行時驗證 Skill](../how-to/07-build-runtime-verification.md) |
| `/create-formal-verification-skill` | 手動輸入 `/create-formal-verification-skill`，或由 `/setup-pstack` 引導建立 | 針對測試難以涵蓋的並發競態、狀態機或關鍵不變量，選用最低成本的形式化驗證工具（如 TLA+ 模型檢測或程式碼級校驗器）建立驗證模型並產生專案本地校驗 Skill，同時故意製造破壞驗證它確實能抓出 Bug。 | 不替你修改業務程式碼（除非你明確要求）；產生時必須紀錄所涵蓋的原始碼檔案與最後同步的 Git Commit，如果是 TLA+ 模型則規定透過 `/statechart` 解讀結果。 | [形式化驗證與狀態圖](../how-to/08-formal-verification-and-statecharts.md) |
| `/maintain-formal-verification-skill` | 手動輸入 `/maintain-formal-verification-skill` | 當受保護的業務程式碼合併新提交或重構後，對照最後同步的 Commit 逐條審查變更，更新形式化模型或約束，重新執行並明確區分「驗證模型過期（drift）」還是「程式碼真有 Bug」。 | 僅修改驗證模型、測試夾具和驗證 Skill 本身，不改產品程式碼，也不得為了跑通而削弱原有不變量屬性。 | [形式化驗證與狀態圖](../how-to/08-formal-verification-and-statecharts.md) |
| `/statechart` | 手動輸入 `/statechart`，或由形式化驗證 Skill 在跑 TLA+ / Lean 4 時呼叫 | 支援兩種模式：用 TLC 檢查 `TLA+` 模型並產生彩色 Mermaid 狀態圖（預設上限 500 狀態、20 條箭頭，超限僅畫違例路徑）；或直接編譯 `Lean 4`（`v4.34.1`）定理檔案產生引理依賴圖 `lemmas.mmd`（上限 60 節點）、證明樹 `proof.mmd`（上限 40 塊）與審計報告 `report.md`。 | `--view` 嚴禁隱藏 `sorry`、失敗步驟、自訂公理或未檢原生程式碼，也不能竄改可信分級；Lean 模式退出碼 `0` 表示封閉證明，`1` 表示含審計問題，`2` 表示參數或可靠性校驗失敗。詳細參數見 [專項速查與術語表](04-specialized-reference-and-glossary.md)。 | [形式化驗證與狀態圖](../how-to/08-formal-verification-and-statecharts.md) |

### 經驗沉澱與團隊規範固化（4 個）

| Skill | 呼叫方式 | 核心作用（白話說明） | 適用邊界與不適用場景 | 實戰章節 |
| --- | --- | --- | --- | --- |
| `/correct` | 手動輸入 `/correct` | 梳理近期提交、回滾紀錄和審查意見，歸納 Agent 反覆犯錯的同類問題（出現 2 次以上才算一類），按「架構消除 > 型別限制 > 報錯即指明修法的 Lint/CI 檢查 > 行為測試 > 規則文件」的優先級落地防錯機制。 | 每條新加的攔截檢查都要用歷史真實錯誤證明它能攔截失敗；純靠寫自然語言規則而不配檢查手段是最後保底方案。 | [團隊規範與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md) |
| `/no-prose` | 手動輸入 `/no-prose`（`disable-model-invocation: true`） | 盤點作用域內面向代理的非結構化 Markdown（`AGENTS.md`、`CLAUDE.md`、`.cursor/rules/**`、`.cursor/skills/**` 與架構文件），按 `principle-encode-lessons-in-structure` 先把可校驗規則轉為程式碼/型別/Lint/測試並刪死文件，再對剩餘文字按 `eval` 跑三臂盲測消融並淘汰未達門檻內容。 | 零剩餘或僅剩簡短維運與策略護欄時直接收尾，不做冗餘消融；絕不憑猜測刪除執行或安全護欄；重複失敗模式須編碼成檢查而非補寫散文。 | [團隊規範與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md) |
| `/reflect` | 手動輸入 `/reflect` | 通讀當前完整工作階段紀錄，提取半年後依然成立的經驗教訓（如使用者糾偏、隱藏命令習慣、遺漏的實機核驗），分別路由到「接受/拒絕/待辦檢查項」清單，經你核准後修改對應 Skill。 | 嚴禁直接修改外掛快取目錄（`plugins/cache/`）裡的唯讀原始碼，只能複製到專案或個人 Skill 目錄修改；也不會私自提交 PR。 | [團隊規範與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md) |
| `/automate-me` | 手動輸入 `/automate-me` | 掃描當前工作區的近期歷史工作階段，結合結構化多選問答提煉你的個人協作偏好，透過宿主內建 `/create-skill` 與 `/unslop` 產生或更新專屬的個人 `-mode` Skill。 | 只在當前工作區歷史紀錄裡挖掘，絕不跨專案讀取私密聊天紀錄；適合沉澱跨任務通用的工作風格，如果是單一窄流程（如怎麼寫提交訊息），直接用普通 Skill 即可。 | [團隊規範與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md) |

## 2 個內建 Agent 速查表

`pstack` 在外掛 `agents/` 目錄中定義了兩個專職子代理（`subagent: true`、`mainAgent: false`），用於被上層 Skill 調度執行具體任務：

| Agent | 調度方式與預設模型 | 職責與執行約束 | 邊界與禁止事項 | 實戰章節 |
| --- | --- | --- | --- | --- |
| `poteto-agent` | 由 `/poteto-mode` 在執行 Playbook 步驟時以 `subagent_type: "poteto-agent"` 派發；`model: inherit`（受 `/setup-pstack` 產生的按角色模型設定覆寫） | 承擔 `/poteto-mode` 下的程式碼編寫、排查與驗證委派任務。開工前必須先完整讀取 `poteto-mode/SKILL.md`（含內聯 Principles 索引）和對應的宿主適配說明（如 Antigravity 下的 `docs/harness/antigravity.md`），並在應用某條原則時打開對應的 `principle-*` 葉子檔案。 | 不能作為 `/poteto-mode` 本身的主控調度器（待辦清單和子代理調度權歸主工作階段）。預設每次新任務或修復輪次派發全新實例，只有本地未提交改動或執行中行程搬遷成本過高時才複用舊實例；僅當角色設定為 `auto` 或 `inherit-parent` 時，才改用 `generalPurpose` 且省略 `model`。 | [底層架構與按需路由](../explanation/02-architecture-and-safe-automation.md) |
| `comment-sicko` | 由 `/no-comments` 以 `subagent_type: "comment-sicko"` 派發；`model: inherit` | 專職清理冗餘註解與排查繞過型程式碼的審查子代理，開場固定輸出 `Yes... Ha ha ha... Yes!`。讀取指定作用域或相對 `main` 的改動，刪除敘事註解、分隔橫幅、註解掉的廢程式碼、長篇繞過辯解以及包庇錯誤邏輯的 lint/TypeScript 抑制註解；僅保留 5 類白名單註解（版權許可、經 `/why` 或原始碼追蹤確認的外部依賴/協議限制、確有缺陷或純風格的 `prettier-ignore`/lint 抑制、公開 API 文件註解、Issue/RFC 連結）。 | **只刪註解和標記需要重構的問題符號（`MUST KILL`），絕不修改任何業務應用程式碼**。對於懷疑合理的 `IMPORTANT` 或 `do not remove` 註解，必須先查附近原始碼或呼叫 `/why` 核實，最終僅輸出改動檔案清單、刪除數量、`MUST KILL` 清單和跳過項。 | [平行開發與程式碼審查](../how-to/09-parallel-work-and-code-review.md) |

## 易混能力對照與宿主命令邊界

### 功能相近的 Skill 怎麼選

| 容易混淆的組合 | 核心區別 | 選擇建議 |
| --- | --- | --- |
| `/how` vs `/why` vs `/teach` | `/how` 講程式碼現在怎麼跑；`/why` 查歷史提交和 PR 看當初為什麼這麼定；`/teach` 同時呼叫前兩者，再按教學節奏拆圖講透。 | 只看結構用 `/how`，追溯前因後果用 `/why`，自己要徹底學懂並準備接手改動用 `/teach`。 |
| `/arena` vs `/swarm` | `/arena` 讓多模型寫同一題，最後互相評比並人工融合成一個最佳版本；`/swarm` 把大任務切分片或賽馬，彙整出一份結果報告。 | 設計關鍵方案或介面定型用 `/arena`；批量檢查多檔案、跑多路測試或比對候選指標用 `/swarm`。 |
| `/interrogate` vs `/blast-radius` | `/interrogate` 找多模型攻破當前改動本身的邏輯漏洞；`/blast-radius` 順著呼叫鏈和執行時依賴往下查它會不會把別處弄壞，並用腳本證明關鍵安全前提。 | 質疑 PR 實作靠不靠譜用 `/interrogate`；擔心小改動波及隱藏上游或第三方函式庫行為用 `/blast-radius`。 |
| `/recall` vs `/ketchup` vs `session-pickup` | `/recall` 跨最近多條工作階段與工單重建某主題的全域上下文；`/ketchup` 只總結當前對話自你上一條訊息以來的進展和待拍板事項；`session-pickup` 是接管某一個特定分支或舊工作階段的 Playbook。 | 隔幾天繼續某專案用 `/recall`，長工作階段中途看總結和待辦確認用 `/ketchup`，明確接手某個具體分支用 `/poteto-mode` 觸發 `session-pickup`。 |
| `/figure-it-out` vs `autonomous-run` | `/figure-it-out` 適用於沒有現成範本的大工程，核心是先為你設計出帶審計軌跡的階段方案；`autonomous-run` 是 `/poteto-mode` 內部 Playbook，負責照著已有終止條件無人值守推進單個任務。 | 任務形狀未知、需要邊做邊沉澱可審計流程用 `/figure-it-out`；目標和驗收命令已經明確、只想讓它自己跑到綠燈用 `autonomous-run`。 |
| `/correct` vs `/no-prose` | `/correct` 從近期提交和審查裡反覆出現的代理錯誤出發，由下而上編碼儲存庫防線；`/no-prose` 由上而下審計現有文件、規則和 Skill，先將可校驗規則編碼，再用三臂盲測消融刪掉無效散文。 | 代理反覆踩同一類業務坑用 `/correct`；感覺 `AGENTS.md`、規則或 Skill 越寫越長且不確定哪些真有效用 `/no-prose`。 |

### 常見但並非 `pstack` 自帶的斜線命令

在外掛文件或工作流步驟中偶爾會遇到以下命令，它們屬於宿主環境或其他外掛，不屬於 `pstack` 的 36 個 Skill：

- `/add-plugin`、`/plugin`：宿主（Cursor 或 Claude Code）的外掛安裝與市場管理命令，用於安裝 `pstack`。
- `/loop`、`/create-skill`：宿主內建功能（分別用於定時迴圈執行檢查與建立 Skill 檔案），其中 `/automate-me` 會呼叫 `/create-skill` 寫入磁碟。
- `/deslop`：屬於 `cursor-team-kit` 外掛的清理命令（同一外掛還提供 `control-ui`、`control-cli` 工具），`/poteto-mode` 僅在提交前步驟裡提示配合使用。
- `/orchestrate`：部分團隊環境裡可能安裝了其他外掛提供的同名命令，`pstack` 自身不包含該 Skill。
- `/verify-*`：不是預設全域命令，而是你在一個儲存庫裡執行 `/create-verification-skill` 後自動產生的專案本地驗證 Skill（例如針對具體應用的啟動與互動腳本）。
- `/pstack:*`：Claude Code 平台中安裝 `pstack` 外掛後，所有命令自動掛載的命名空間前綴寫法（例如 `/pstack:poteto-mode`）。

### Cursor 專屬能力與 Antigravity 適配跳過行為

以下三項能力在官方外掛說明中出現，但屬於 Cursor 平台專屬機制，不註冊為 `pstack` 的通用 `skills/` 目錄項。在 Antigravity 中按 `docs/harness/antigravity.md` 規則做等效映射或顯式跳過（輸出 `Skipped in Antigravity: <step>. <reason>.` 後繼續後續步驟）：

| Cursor 專屬能力 | 在 Cursor 中的作用 | Antigravity 等效方式或跳過行為 |
| --- | --- | --- |
| `in-cloud` 雲端代理與 `environment: "cloud"` | 為每個平行子代理分配獨立雲端虛擬機器和分支，避免爭奪本地工作樹、連接埠與建置產物。 | 映射為 `invoke_subagent` 的 `Workspace: "branch"`（隔離 Git worktree）或 `Workspace: "share"`；在不支援分支工作區的遠端雲端 VM 上使用 `Workspace: "inherit"` 並手動建 worktree；依賴 Cursor 雲端主控台的步驟按跳過規則紀錄並繼續。 |
| Cursor Projects 協調器 | 提供一個持久對話串的協調代理（本身不寫程式碼），統一管理多條雲端平行子代理並彙聚歷史工作階段上下文。 | 由當前主工作階段充當協調者，透過 `invoke_subagent`、`send_message` 或 `/swarm` 調度平行子代理；跨工作階段恢復用 `/recall` 或 `session-pickup` 替代。 |
| `benny` 自動化包（`automations/benny`）與 Cursor Automations | 基於 Cursor Automations 的休眠自動化包（不註冊為斜線 Skill），用於 Slack 問題單分診、自動重現與草稿修復；同時提供 `update_state` Webhook 例程與 `SendToUser` 金鑰請求卡。 | Antigravity 不內建 Cursor Automations、`update_state` 例程與 `secret-request` 卡片。遇到這類步驟時輸出單行跳過聲明（必要時留出 URL 或金鑰預留位置），本地定時監控則改用宿主定時排程能力。 |

## 下一步讀什麼

- 核對全部 22 個 Playbook 的觸發語與階段門檻：[Playbooks 全量速查表](01-playbooks-reference.md)。
- 按現象尋找可直接複製的原則糾偏短句：[24 條工程原則速查表](03-principles-reference.md)。
- 查閱 TypeScript 16 條規則、`/statechart` 參數、`/make-bot-ui` 接線與跨宿主安裝表：[專項速查、跨宿主安裝與全書術語表](04-specialized-reference-and-glossary.md)。
