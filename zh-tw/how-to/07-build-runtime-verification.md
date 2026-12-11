---
title: "為專案建立可重複執行的執行期驗證 Skill"
lang: "zh-Hant"
version: "pstack v0.15.51"
part: "第二部分 · 日常開發與驗證閉環"
chapter: "10"
canonical_html: "https://pstack.qiwihui.com/zh-tw/how-to/07-build-runtime-verification.html"
markdown_url: "https://pstack.qiwihui.com/zh-tw/how-to/07-build-runtime-verification.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/zh-tw/llms.txt"
---

# 為專案建立可重複執行的執行期驗證 Skill

每次開啟新的 AI 對話，Agent 都像第一次接手這個儲存庫：不知道怎麼啟動本機服務、不知道測試帳號從哪來、也不清楚怎樣模擬真實使用者點擊或執行命令。結果它往往只跑單元測試就交差，或者在本機留下一堆佔著連接埠的孤兒行程。

`pstack` 提供了兩個配套技能：`/create-verification-skill` 幫你在儲存庫裡建立一套專案專屬的驅動與取證手冊（產生以 `/verify-*` 命名的本機 Skill），`/maintain-verification-skill` 則在業務程式碼演進後定期核對原始碼並實機重跑，防止驗證文件與實際行為脫節。

## 用 `/create-verification-skill` 產生專案驗證手冊

在需要讓 Agent 反覆驗證 Web 頁面、HTTP API 或命令列工具（CLI）的儲存庫中，直接呼叫 `/create-verification-skill`。這裡說的「驅動工具（harness）」，是指 Playwright、curl 或虛擬終端機（PTY）這類能替人自動操作應用程式的腳本工具。

```text
/create-verification-skill 為當前儲存庫的工單管理後台產生本機驗證 Skill。主要介面是 Web 管理端（同時包含一組 CLI 匯入命令），需要能從空資料目錄啟動本機服務、驗證建立工單與狀態流轉，並儲存截圖與終端機日誌作為證明。
```

**送出後你會看到什麼**：

1. **先讀儲存庫再追問**：Agent 會先翻看啟動腳本、測試設定與文件，摸清五個問題：使用者實際操作什麼介面（Surface）、本機怎麼啟動（Run）、用什麼工具驅動（Drive）、能擷取哪些證據（Observe）、能否多執行個體平行隔離（Isolate）。能從程式碼裡找到的它不會問你，只有找不到本機帳號或外部金鑰時才開口。如果當前程式碼本來就起不來，它會先修通啟動問題或如實報錯，不會對著壞程式碼亂寫步驟。
2. **產生面向「下一位陌生 Agent」的 Skill**：產生檔案位於 `.cursor/skills/verify-<app>/SKILL.md`（在 Antigravity 環境中對應 `.agents/skills/verify-<app>/SKILL.md`），包含六個固定章節：
   - **Launch**：從空資料目錄到完全可用狀態的啟動命令，含資料庫遷移、種子資料與真正的就緒訊號；短生命週期 CLI 工具則先建置一次，再為每次驅動開獨立終端機會話。
   - **Doctor**：一條唯讀健康檢查命令，快速判斷執行個體行程、建置版本、連接埠歸屬與登入態是否正常。
   - **Drive**：基於真實按鈕名稱、ARIA 角色、路由路徑或命令提示字元的操作步驟，不用脆弱的螢幕座標。
   - **Evidence**：規定必須走真實使用者路徑、同時採集操作動作與結果狀態（含檔案寫入或寫入資料庫等副作用）以及證明存放目錄。
   - **Cleanup**：只關閉自己啟動的行程並清理暫存資料，嚴禁依行程名稱誤殺，同時保證清理後證明檔案依然保留。
   - **Helpers**：輔助腳本須賦予可執行權限，並在內文中寫明呼叫方法。
3. **初始化功能地圖（Feature Map）**：在 `features/` 下建立 `README.md` 索引與首批 3 到 5 個核心功能檔案，每個檔案固定含四節：`Sub-features`、`How to get to it (user POV)`、`Driving it with <harness>` 與 `Gotchas`。缺少種子資料導致流程走不通時，必須如實記為失敗並在 `Gotchas` 寫明原因，不能刪改校驗條件湊通過。
4. **交付前全流程實跑一次**：Agent 親自跑完「啟動、Doctor 檢查、驅動至少一個功能、儲存證據、清理現場」，並確認清理後證明檔案仍在；如果實跑失敗，不要使用這份草稿。

## 日常開發中直接呼叫 `/verify-*`

驗證手冊產生並試跑通過後，後續開發新功能或修 Bug 時，你可以在 `/poteto-mode` 任務裡引用它，也可以直接點名執行產生的命令（例如專案名為 `order-portal` 時，命令就是 `/verify-order-portal`）：

```text
/verify-order-portal 依功能地圖驗證「工單分配」與「狀態流轉」，儲存操作前後截圖與資料庫變更記錄。
```

**送出後你會看到什麼**：

1. Agent 自動依手冊執行 `Doctor` 自檢，再對照 `features/` 中記錄的使用者入口與驅動命令跑通對應情境。
2. 如果頁面按鈕、介面欄位或 CLI 參數與功能地圖不一致，它會停下來給出具體偏差或失敗證據，而不是自己猜一個新路徑敷衍過去。

## 設計對人和 AI 都友好的內部 CLI 與維運腳本（`build-the-lever`）

把驗證 Skill 提交進儲存庫只是第一步，接下來要依 `build-the-lever` 原則造好槓桿。每當你發現不同會話裡的 Agent 反覆編寫一次性腳本去點介面、造測試資料或查資料庫狀態時，不要繼續放任它們浪費 Token，直接抽一個小型控制 CLI 提交到儲存庫，讓 `/verify-*` 呼叫它。

一個對人和 AI 都好用的內部控制 CLI 具備六個特徵：

- **少量可組合的子命令**：每個命令做一件完整實事，而不是拆成幾十個薄包裝。
- **破壞性動作帶 `--dry-run`**：清空資料、批次還原或發通知前，能先演練確認影響範圍。
- **漸進揭露子命令能力**：依高頻情境分層展開選項，而不是一口氣傾倒幾十個參數。
- **可執行的錯誤提示**：報錯直接告訴呼叫方下一步該改哪個參數或先執行哪條命令。
- **詳盡的 `--help` 說明**：包含參數含義、必填前置條件與最小呼叫範例。
- **機器可讀 JSON 輸出**：提供 `--json` 選項，讓 Agent 直接解析狀態欄位而不用寫脆弱正規表達式。

順手把本機開發環境也做成可重複啟動：內建種子資料、固定測試帳號與一條總啟動命令，讓每次重設都能回到一模一樣的乾淨現場。你可以這樣讓 Agent 建立這把槓桿：

```text
/poteto-mode 多個會話都在重複寫腳本初始化工單測試資料並查詢流轉狀態。依 build-the-lever 原則在儲存庫裡抽一個小型控制 CLI（含 seed、reset、inspect 子命令），支援 --help、--json、對 reset 提供 --dry-run，並接入 /verify-order-portal 實跑驗證。
```

## 用 `/maintain-verification-skill` 保持功能地圖同步

業務程式碼一改，功能地圖與驅動腳本就容易過時（即「文件偏移」）。建議每天至少跑一次（最好掛進排程自動化）或在較大迭代後執行 `/maintain-verification-skill`，讓 Agent 做一次原始碼對齊與全量實機驗收。

```text
/maintain-verification-skill 稽核當前儲存庫的驗證 Skill，核對最近新增的批次匯出介面與權限校驗提示，更新過時的功能地圖並全量實機跑通一次。
```

**送出後你會看到什麼**：

1. **嚴守編輯邊界，不碰業務程式碼**：只允許修改驗證 Skill 自己的目錄（`SKILL.md`、`features/` 與配套腳本）。文件錯修文件，腳本舊修腳本；若確認是應用程式本身回歸，只會記錄為產品缺陷向你回報，絕不順手改業務程式碼或改弱文件掩蓋 Bug。
2. **先平行查原始碼，再全量實跑**：Agent 核對 `features/README.md` 索引後，為每個功能檔案平行派發唯讀子代理對照原始碼檢查，主控彙總後再對**所有功能**逐一實跑驗證，確保證據留存且不留殘餘行程。
3. **只給出三種明確結論**：`clean`（全覆蓋且無需改動，不提 PR）、`changed`（僅含經實機複驗的文件或腳本修正，合在同一個 PR 提交）或 `blocked`（回報缺權限、環境變數或外部依賴等卡點，不提 PR）。

## 常見跑偏情況與現場糾正

| 你看到的現象 | 說明哪裡出了問題 | 直接回覆這句話 |
| --- | --- | --- |
| 產生完文件就結束，沒貼實跑證明 | 交付成了未經驗證的草稿 | `依 create-verification-skill 第 4 步，完整執行一次 Launch、Doctor、驅動、採集證據與 Cleanup，並確認清理後證明檔案仍在。` |
| 維護時順手去改應用程式原始碼，或刪掉失敗步驟 | 越過了只改驗證目錄的邊界 | `維護階段禁止修改業務程式碼，也不得弱化驗收路徑。如屬產品回歸請單獨記錄為 product gap，僅在 verify 目錄內修正文件或腳本。` |
| 兩個執行個體不能共存卻強行並跑，打亂了本機狀態 | 未在隔離檢查中阻斷共享執行個體驅動 | `應用程式不支援多執行個體平行運作，請在 SKILL.md 的 Doctor 與隔離說明中明確拒絕重複使用當前執行中的共享執行個體。` |

## 下一步讀什麼

- 把剛建好的 `/verify-*` 直接接入日常排障重現，回到[用 `/poteto-mode` 排查與修復 Bug](04-investigate-and-fix-bugs.md)。
- 面對單元測試與實機操作都很難碰到的並發競態與狀態機死角，繼續看[用形式化驗證與狀態圖兜底並發與狀態機](08-formal-verification-and-statecharts.md)。
- 想把團隊規範與更多自訂 Skill 一併制度化，閱讀[沉澱團隊規範、TypeScript 約束與自訂 Skill](13-team-standards-and-custom-skills.md)。
- 想從底層理解為什麼驗證基礎設施必須先於多 Agent 擴張，查看[為什麼驗證閉環必須先於規模擴張](../explanation/01-why-verification-precedes-scale.md)。
