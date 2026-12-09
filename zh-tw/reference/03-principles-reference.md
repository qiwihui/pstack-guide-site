---
title: "24 條工程原則速查表"
lang: "zh-Hant"
version: "pstack v0.15.51"
part: "第四部分 · 全量速查與技術參考"
chapter: "22"
canonical_html: "https://pstack.qiwihui.com/zh-tw/reference/03-principles-reference.html"
markdown_url: "https://pstack.qiwihui.com/zh-tw/reference/03-principles-reference.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/zh-tw/llms.txt"
---

# 24 條工程原則速查表

在 `pstack`（`v0.15.51`）中，工程原則（Principle）不是從頭走到尾的操作清單（那是 Playbook），也不是具體工具或腳本（那是 Skill），而是 `/poteto-mode` 在任務推進到特定轉折點時按需載入（lazy loading）的決策準繩。觸發對應條件時，Agent 必須先完整讀取該原則的 `SKILL.md` 檔案，再依約束做出工程取捨，並在回覆中點名哪條原則改變了哪項具體決策。

全部 24 條原則依工程職責分為 5 組：Core（10 條）、Architecture（6 條）、Verification（5 條）、Delegation（2 條）、Meta（1 條）。下表為每一條原則都配好了可直接複製傳送的一句話糾偏指令和關聯實戰章節。

## 如何使用本速查表

- **看懂 Agent 的動作**：當 Agent 在寫功能前先刪舊程式碼、修兩次失敗後停下來反證前提、或者多寫一個驗證腳本時，可以按分組查到它正在遵守的原則與硬性約束。
- **在對話中直接糾偏**：發現 Agent 繞過步驟或出現偷懶訊號時，不需要重寫大段提示詞，直接複製對應行的「一句話糾偏指令」發給它即可。
- **首次閱讀提示**：表格中的原則識別字均為本機 `pstack` 外掛程式內的完整技能目錄名稱；首次出現的工程術語均附帶白話解釋。

## 核心設計原則（Core，10 條）

| 原則識別字 | 中文名稱 | 觸發條件（何時生效） | 執行動作與硬性約束 | 違背時的典型訊號 | 一句話糾偏指令 | 實戰章節 |
| --- | --- | --- | --- | --- | --- | --- |
| `principle-laziness-protocol` | 懶惰協議 | 重構程式碼、評估改動量（diff），或動念頭增加抽象層、包裝類別、訊號透傳時 | 把散落在多處的同一判斷收攏到單一事實來源，對外只傳簡單標誌；優先刪程式碼而不是加程式碼，用最少改動行數解決當前問題 | 為了「結構優雅」平白多包兩層轉發函式，或把同一份條件判斷複製在三處 | `應用 principle-laziness-protocol 原則，收攏重複判斷並刪掉多餘包裝層，用最少改動行數解決問題。` | [開發新功能與重構](../how-to/05-build-features-and-refactor.md) |
| `principle-foundational-thinking` | 基礎結構優先 | 寫業務邏輯之前、挑選核心型別與資料結構、排鷹架與功能開發順序、評估多方共享狀態時 | 先定清楚資料形狀（data shape）並追蹤高頻讀寫路徑，優先複用資料結構而非硬湊程式碼行複用；先建鷹架（如 CI、測試底座、共享型別）再填功能，保持小步單一提交；並發讀寫若無法保證「互不影響」就先隔離 | 型別還沒定就開始堆業務分支；功能寫了一半才補測試與型別底座 | `應用 principle-foundational-thinking 原則，先敲定核心資料結構與測試底座，再按小步提交寫業務邏輯。` | [契約設計與原型試探](../how-to/03-design-contracts-and-prototypes.md)、[開發新功能與重構](../how-to/05-build-features-and-refactor.md) |
| `principle-redesign-from-first-principles` | 第一性原理重設計 | 需要把一個新需求接入既有設計時 | 先通讀所有受影響檔案，再問「如果第一天就有這個需求，這套系統原本該怎麼寫」；拒絕外掛式打補丁，把新假設同步傳播到型別、文件、範例與設計說明中，整體重設計後再分步落地 | 往老函式裡硬塞一個新參數開關，或者改了程式碼卻把舊文件和範例留在原地 | `應用 principle-redesign-from-first-principles 原則，不要外掛開關打補丁，先通讀受影響檔案從頭對齊設計與文件再分步改。` | [契約設計與原型試探](../how-to/03-design-contracts-and-prototypes.md) |
| `principle-attack-the-premise` | 質疑前提 | 基於同一個前提（premise）的修復在同一個驗證門檻連續失敗 2 次及以上時 | 禁止繼續寫第 3 個同向補丁；先把前幾次共同依賴的那句前提寫出來，設計一個能直接證偽它的觀察實驗並觀察失敗分布規律；若證據推翻前提，改掉把系統推入故障源頭的機制 | 同一條測試連改三次參數依然報錯，卻還在微調閾值或加保底防呆 | `應用 principle-attack-the-premise 原則，停下同向修補，寫出前兩次修復共同依賴的前提並用實驗證偽它。` | [排查與修復 Bug](../how-to/04-investigate-and-fix-bugs.md)、[寫好提示詞與中途糾偏](../how-to/01-frame-prompts-and-steer.md) |
| `principle-subtract-before-you-add` | 先減後加 | 安排新增功能、重構或重寫的施工順序時 | 先刪後建、先砍到最小可用再打磨質感；清理死碼、多餘驗證器、毫無新意的虛設常式（stub）引用，以及範本過多、指令重複的 Prompt；只為真實觀測到的用法設計，不寫假想邊界防禦 | 舊廢棄邏輯還沒清理乾淨，就在上面繼續疊新模組和冗餘驗證 | `應用 principle-subtract-before-you-add 原則，先刪掉廢棄程式碼和冗餘抽象，再在乾淨基線上決定是否新增。` | [開發新功能與重構](../how-to/05-build-features-and-refactor.md) |
| `principle-minimize-reader-load` | 降低閱讀心智負擔 | 評審程式碼，或梳理一段讓人越看越繞的程式碼時 | 計算「從問題到答案」要跳幾層呼叫，以及讀者腦中得記住多少隱式可變狀態；內聯只有單一呼叫方的轉發包裝與單實作配接器；把狀態作用域往回收（回傳值 > 區域變數 > 物件欄位 > 模組狀態 > 全域狀態）；不變量只在邊界驗證一次；用「30 秒測試」檢驗新人能否說清「值從哪來、誰能改它」 | 追一個欄位來源要連跳 5 個只做透傳的檔案，或每個下游消費方都在重複判空 | `應用 principle-minimize-reader-load 原則，內聯單呼叫轉發包裝並收窄狀態作用域，讓新人 30 秒內看清值從哪來、誰能改。` | [開發新功能與重構](../how-to/05-build-features-and-refactor.md)、[評審他人 PR 與處理執行緒](../how-to/10-review-others-prs-and-threads.md) |
| `principle-outcome-oriented-execution` | 結果導向執行 | 執行有明確階段邊界的計畫內重寫或大型遷移時 | 優先保證最終目標架構的正確性，不為了每一步中間態都「平滑相容」而手寫大批一次性過渡膠水程式碼；在計畫邊界內聲明可接受的臨時中斷範圍，遷移期間對當前改動區域跑高訊號檢查，收尾時跑全量靜態與執行驗證 | 內部重寫過程中為了過渡安全保留兩套平行介面，最後相容層變成長期債務 | `應用 principle-outcome-oriented-execution 原則，聲明計畫內的臨時中斷邊界，去掉一次性過渡膠水，直接面向目標架構落地並全量驗收。` | [開發新功能與重構](../how-to/05-build-features-and-refactor.md)、[PR 提交、看護與堆疊式合併](../how-to/11-pr-shipping-and-babysit.md) |
| `principle-experience-first` | 體驗優先 | 產品互動、UX 或功能取捨發生衝突時 | 寧可交付 3 個打磨順滑的核心功能，也不要 10 個半成品；每多一個選項或按鈕都必須說清理由；設計定案前先用低成本原型試手感，把過渡回饋、對齊與報錯狀態做細；同時把終端使用者、呼叫內部 API 的同事和後續維護者都當成「使用者」 | 只顧後端實作省事，給呼叫方或頁面留下晦澀參數與生硬報錯 | `應用 principle-experience-first 原則，先砍掉半成品選項，把核心互動、報錯回饋和呼叫體驗打磨順滑再擴展。` | [契約設計與原型試探](../how-to/03-design-contracts-and-prototypes.md) |
| `principle-exhaust-the-design-space` | 窮盡設計空間 | 遇到儲存庫裡沒有先例的新互動，或依賴真實體感的架構與產品決策時 | 平行搭建 2 到 3 個互相競爭的原型方案，放在一起直觀對比優劣後再定案，而不是只選第一反應寫死方案 | 沒做對比直接選定唯一方案，寫到一半發現互動手感不對推倒重來 | `應用 principle-exhaust-the-design-space 原則，別直接寫死第一個想法，先在暫存目錄搭 2 到 3 個可對比原型測完再選型。` | [契約設計與原型試探](../how-to/03-design-contracts-and-prototypes.md)、[平行開發與程式碼審查](../how-to/09-parallel-work-and-code-review.md) |
| `principle-build-the-lever` | 打造槓桿工具 | 面對任何非瑣碎任務（不限於批次改寫，也涵蓋複雜單次遷移、分析或檢查）時 | 除了極少數一眼看穿的小修改，先手工做通第 1 個樣本，再寫一個可安全重跑的小腳本、codemod（程式碼自動改寫腳本）、產生器或子代理唯讀 Skill，並在首樣本上複跑驗證；提交可複跑的工具檔案給審閱者，只做最小工具、不造重型框架 | 幾十處同類修改靠手動逐個複製貼上，或者交差時沒有任何可複跑核對腳本 | `應用 principle-build-the-lever 原則，先手工驗證第 1 個樣本，再寫一個可安全重跑的小腳本完成剩餘處理並附上驗證輸出。` | [開發新功能與重構](../how-to/05-build-features-and-refactor.md)、[團隊規範與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md) |

## 架構與資料邊界原則（Architecture，6 條）

| 原則識別字 | 中文名稱 | 觸發條件（何時生效） | 執行動作與硬性約束 | 違背時的典型訊號 | 一句話糾偏指令 | 實戰章節 |
| --- | --- | --- | --- | --- | --- | --- |
| `principle-model-the-domain` | 領域建模 | 編寫有狀態流轉邏輯、分支語句密密麻麻，或跨檔案重複假設同一資料結構時 | 用合適的資料結構編碼業務規則，讓非法狀態根本建構不出來：用狀態機替換散落的布林標誌，用可辨識聯集（discriminated union，帶標籤的聯集型別）或註冊表代替跨檔案 `if/else` 鏈，用 Reducer 代替隨意修改，依存取模式選索引或佇列；簡單局部邏輯則保持樸素，不為抽象而抽象 | 每次加新功能都要在 `if/else` 鏈末尾再拼一個分支，或新增一個必須和舊布林值手動同步的狀態欄位 | `應用 principle-model-the-domain 原則，把散落的布林標誌和跨檔案分支收進狀態機或可辨識聯集型別，讓非法狀態無法建構。` | [契約設計與原型試探](../how-to/03-design-contracts-and-prototypes.md)、[開發新功能與重構](../how-to/05-build-features-and-refactor.md) |
| `principle-boundary-discipline` | 邊界守門 | 編寫參數驗證、錯誤處理或與 Web/CLI 框架對接的配接層時 | 只在系統邊界（CLI 參數、設定檔、外部 API、網路封包）做解析、型別限縮和錯誤處理；進入邊界之後完全信任內部型別，不重複寫防禦性判空；把核心業務邏輯抽成不依賴框架的純函式，外殼只留薄薄一層膠水呼叫 | 核心計算函式裡夾雜 HTTP 請求物件解析，或者內部函式入口仍在反覆判斷同一欄位是否為空 | `應用 principle-boundary-discipline 原則，把解析和錯誤處理收攏到系統入口邊界，抽離純業務邏輯並刪掉內部重複判空。` | [開發新功能與重構](../how-to/05-build-features-and-refactor.md)、[專項速查與術語表](04-specialized-reference-and-glossary.md) |
| `principle-type-system-discipline` | 型別系統約束 | 在靜態型別語言中設計型別定義、函式簽章或解析外部資料時 | 讓編譯器直接攔截非法狀態與參數混用：語意不同但同為字串或數字的欄位（如使用者 ID 與訂單 ID）用品牌型別（branded type，給基礎型別打上編譯期標籤）區分並只在建立時驗證一次；JSON、RPC、環境變數與資料庫列在邊界解析後再入內；存在權威 Schema 時直接從中衍生型別（TypeScript 語法細則可配合 `/typescript-best-practices`） | 把 `userId` 錯傳給 `orderId` 參數位置卻能順利編譯通過，或者手寫一套與 Schema 脫節的重複型別 | `應用 principle-type-system-discipline 原則，去掉 any 和無驗證強制轉型，在入口用 Schema 解析並衍生型別，用品牌型別區分易混 ID。` | [開發新功能與重構](../how-to/05-build-features-and-refactor.md)、[專項速查與術語表](04-specialized-reference-and-glossary.md) |
| `principle-make-operations-idempotent` | 操作冪等化 | 設計可能在崩潰、重啟或重試中反覆執行的命令、生命週期步驟或迴圈任務時 | 冪等（多次執行與一次執行結果一致）設計：每步根據當前真實狀態與目標的差值推進，不猜上次跑到哪；先寫暫存檔案再原子重新命名（atomic rename，要麼完整替換要麼保持原樣）寫入磁碟；鎖定檔案、半成品或已認領任務必須自帶可驗證過期或失效的證據，方便下次執行自動清理對帳 | 程序中途斷電重啟後，再次執行報錯「檔案已存在」或寫出重複髒資料 | `應用 principle-make-operations-idempotent 原則，按當前真實狀態做差值推進，用暫存檔案加原子重新命名寫入磁碟並支援重複執行不產髒資料。` | [長時無人值守與斷點接管](../how-to/12-overnight-and-handover.md)、[形式化驗證與狀態圖](../how-to/08-formal-verification-and-statecharts.md) |
| `principle-migrate-callers-then-delete-legacy-apis` | 遷移呼叫方並刪除舊介面 | 當專案內部沒有外部相容包袱、準備用新內部 API 替換舊 API 時 | 在同一波重構中把所有呼叫方遷到新 API 並直接刪掉舊 API；同步更新測試去斷言新契約，並刪掉只保護舊實作細節的陳舊測試 | 新舊兩套內部介面長期並存，新功能走新介面、老頁面還在呼叫舊介面 | `應用 principle-migrate-callers-then-delete-legacy-apis 原則，把全部內部呼叫方和測試遷到新介面，並在同一波改動中直接刪除舊 API。` | [開發新功能與重構](../how-to/05-build-features-and-refactor.md) |
| `principle-separate-before-serializing-shared-state` | 先隔離再序列化共享狀態 | 多個並發子代理或任務可能寫入同一個檔案、Git 分支、鍵值或狀態物件時 | 預設消除共享：每個執行單元寫自己獨立的檔案、分支、鍵或目錄，只在讀取端合併結果（兩個並發任務各自改寫同一個 `state.json` 的不同欄位依然算共享衝突）；只有當單一寫入目標確實不可拆分時，才使用鎖定檔案、單寫者、分階段序列化或 CAS（比較並交換）控制並發 | 靠一句口頭提示「請勿覆蓋別人的欄位」來防止並發寫壞狀態檔案 | `應用 principle-separate-before-serializing-shared-state 原則，讓每個並發任務寫獨立檔案或獨立分支再彙總，別靠口頭約定共享同一狀態檔案。` | [平行開發與程式碼審查](../how-to/09-parallel-work-and-code-review.md)、[形式化驗證與狀態圖](../how-to/08-formal-verification-and-statecharts.md) |

## 驗證與除錯原則（Verification，5 條）

| 原則識別字 | 中文名稱 | 觸發條件（何時生效） | 執行動作與硬性約束 | 違背時的典型訊號 | 一句話糾偏指令 | 實戰章節 |
| --- | --- | --- | --- | --- | --- | --- |
| `principle-prove-it-works` | 用真實產出證明有效 | 任務完成、準備向人彙報「做好了」之前 | 直接檢查真實產物：執行功能、讀取真實回傳值、查看完整程式碼 diff；禁止拿「編譯通過」、檔案時間戳記、快取輸出或口頭自評當證據；檢查失敗時先排查觀測手段是否出錯，盡量把核驗寫成可重跑腳本並貼出輸出 | 回覆只寫了「建置成功、單元測試全綠」，卻拿不出實際命令執行結果或頁面截圖 | `應用 principle-prove-it-works 原則，別只報編譯通過，貼出真實環境複測前後的命令或介面原始輸出。` | [首個帶驗證的任務](../tutorials/01-first-verified-task.md)、[建立執行期驗證 Skill](../how-to/07-build-runtime-verification.md) |
| `principle-fix-root-causes` | 修復根因 | 排查與修復任何 Bug 時 | 先在真實環境穩定重現，連問「為什麼」直到定位首次做出錯誤判斷或漏處理合法狀態的程式碼位置；先辨別觸發狀態是否合法，若屬於不該出現的非法狀態，在下游加 `if` 判空、重試、截斷或吞掉例外只是在掩蓋 Bug；修完後全面掃描同類程式碼消除同型缺陷，並補一個低成本常駐訊號盡早暴露同類問題 | 沒查清空值是從哪一步產生的，就在報錯行前面加了一句 `if (!x) return` 了事 | `應用 principle-fix-root-causes 原則，刪掉下游退路判空，先查清非法狀態首次產生的位置再修根因並全面掃描同類程式碼。` | [排查與修復 Bug](../how-to/04-investigate-and-fix-bugs.md) |
| `principle-sequence-verifiable-units` | 拆分為可驗證單元 | 執行多步改動（批次替換、遷移、連續同類修改）或拆分提交與 PR 堆疊時 | 把任務拆成「已知綠燈狀態 -> 單一改動 -> 執行檢查 -> 通過再進下一步」的小閉環，就算用腳本改程式碼也要逐單元核對；提交順序必須自身能自證清白：先交必敗重現測試再交修復，先交減法清理再交重塑，先交基線採集再交優化 | 一口氣改完 30 個檔案才第一次跑檢查，報錯後分不清是哪一步引入的 | `應用 principle-sequence-verifiable-units 原則，把改動拆成小步可驗證提交，每步驗綠再進下一步並按先重現/清理後修改排序。` | [端到端功能交付演練](../tutorials/02-end-to-end-feature-walkthrough.md)、[PR 提交、看護與堆疊式合併](../how-to/11-pr-shipping-and-babysit.md) |
| `principle-test-behavior-not-implementation` | 測行為不測實作 | 編寫、修改或決定是否保留測試案例時 | 測試只透過公開介面驅動，並斷言呼叫方能觀察到的回傳值、錯誤型別（而非容易改動的報錯字串）、持久化狀態或外部副作用；用兩個假想改動篩掉壞測試：1) 破壞業務行為時測試必須失敗；2) 只改內部實作、保持外部結果不變時測試必須繼續通過；不達標就重寫或刪掉 | 改了一個私有輔助函式的名字，外部功能毫無變化，測試卻大面積失敗 | `應用 principle-test-behavior-not-implementation 原則，去掉對內部函式和 mock 次數的斷言，改從公開介面斷言最終可觀測結果。` | [排查與修復 Bug](../how-to/04-investigate-and-fix-bugs.md)、[建立執行期驗證 Skill](../how-to/07-build-runtime-verification.md) |
| `principle-explain-the-number` | 解釋實測數字 | 採集效能或評測指標前，以及採信、彙報或依據數字做決策前 | 動手測量前先寫下足以改變決策的結果門檻與雜訊底線，若兩次執行波動大於預期收益就停；用真實取樣（profile）或執行期計數器回答「為什麼沒有再快一倍」，找出真正的資源或路徑限制器（不得靠讀程式碼盲猜）；逐項排查誤差、跳過工作、快取命中等假增益，彙報時必須同時帶上執行次數、離散波動與限制器（效能基線可配合 `/benchmark-checklist`） | 僅跑 1 次就宣稱「提速 40%」，卻說不清瓶頸卡在磁碟、鎖定還是冷啟動快取 | `應用 principle-explain-the-number 原則，補齊執行次數、波動範圍與真實瓶頸限制器，並排除快取命中或跳過執行帶來的假收益。` | [效能定位與持續調優](../how-to/06-profile-and-optimize-perf.md) |

## 委派與協作原則（Delegation，2 條）

| 原則識別字 | 中文名稱 | 觸發條件（何時生效） | 執行動作與硬性約束 | 違背時的典型訊號 | 一句話糾偏指令 | 實戰章節 |
| --- | --- | --- | --- | --- | --- | --- |
| `principle-guard-the-context-window` | 保護上下文視窗 | 對話上下文快被撐滿（超大命令日誌、超長檔案、反覆讀寫磁碟或並發規劃）時 | 把重負載日誌採集、原始檔案掃描與多路調研交給子代理完成，主對話只保留精煉摘要和路徑指標；控制單階段涉及的檔案數與輪次預算，避免上下文壓縮失真 | 把上萬行效能取樣原文或整個大日誌檔案直接貼進主對話反覆翻看 | `應用 principle-guard-the-context-window 原則，把大日誌解析和全倉掃描交給子代理，主執行緒只留結論摘要和檔案路徑。` | [底層架構與按需路由](../explanation/02-architecture-and-safe-automation.md)、[效能定位與持續調優](../how-to/06-profile-and-optimize-perf.md) |
| `principle-never-block-on-the-human` | 不因可逆操作阻塞人工 | 面對可逆、可審查的工作（改程式碼、拆任務、整理筆記）想停下來反問「要不要做 X」時 | 自己做出合理判斷直接推進，做完後展示結果與決策理由，讓人在事後非同步糾偏；僅在不可逆的高風險操作（向共享分支強推、正式對外發布、刪除生產資料、向外部發訊息）前暫停等人確認 | 每寫完一小段可隨時回退的程式碼，就停下來問一句「接下來要我繼續改嗎」 | `應用 principle-never-block-on-the-human 原則，對可逆改碼與驗證直接做判斷推進，只有不可逆外部動作前再停下確認。` | [長時無人值守與斷點接管](../how-to/12-overnight-and-handover.md)、[寫好提示詞與中途糾偏](../how-to/01-frame-prompts-and-steer.md) |

## 元原則（Meta，1 條）

| 原則識別字 | 中文名稱 | 觸發條件（何時生效） | 執行動作與硬性約束 | 違背時的典型訊號 | 一句話糾偏指令 | 實戰章節 |
| --- | --- | --- | --- | --- | --- | --- |
| `principle-encode-lessons-in-structure` | 把教訓編碼進結構 | 發現自己第二次手寫同一條規則指令，或者反覆收到同類人工糾正時 | 不要繼續在文件或提示詞裡追加更多提醒文字；把這條規則直接編碼成靜態 lint 規則、中繼資料驗證標記、執行期斷言或自動化腳本；只有確實依賴人或模型臨場判斷、無法靠工具卡住的規則，才保留醒目提示並附上反面案例 | 同一個低級格式錯誤一再重犯，每次只往說明文件裡多加一句粗體警告 | `應用 principle-encode-lessons-in-structure 原則，別再往文件加警告句，把這條重複錯誤改成 Lint、型別約束或自動檢查腳本。` | [團隊規範與自訂 Skill](../how-to/13-team-standards-and-custom-skills.md)、[底層架構與按需路由](../explanation/02-architecture-and-safe-automation.md) |

## 高頻跑偏現象速查

如果你一時想不起具體原則名稱，直接按下面最常見的 5 種跑偏現象反查對應糾偏短句：

| 你看到的現象 | 對應觸發的原則 | 可直接傳送的糾偏指令 |
| --- | --- | --- |
| 只說「改好了、編譯通過」，沒展示執行結果 | `principle-prove-it-works` | `應用 principle-prove-it-works 原則，貼出在真實環境複測前後的命令或介面原始輸出。` |
| 同一個報錯改了兩輪還在同一個方向打轉 | `principle-attack-the-premise` | `應用 principle-attack-the-premise 原則，先寫下前兩次修復依賴的共同前提，並設計一個實驗驗證它是否成立。` |
| 沒刪舊程式碼就急著往上疊新模組或加相容層 | `principle-subtract-before-you-add` | `應用 principle-subtract-before-you-add 原則，先清理廢棄程式碼和冗餘判斷，再在乾淨基線上修改。` |
| 單元測試寫滿了對內部私有函式或 mock 呼叫次數的斷言 | `principle-test-behavior-not-implementation` | `應用 principle-test-behavior-not-implementation 原則，改為從公開介面斷言最終可觀測結果。` |
| 貼了一個漂亮的「提速百分比」，沒提樣本數和瓶頸點 | `principle-explain-the-number` | `應用 principle-explain-the-number 原則，補齊執行次數、波動範圍、瓶頸限制器，並排除快取或跳過執行導致的假收益。` |

## 下一步讀什麼

- 學習在對話中途用原則短句糾偏的完整操作方法：[寫好提示詞與中途糾偏](../how-to/01-frame-prompts-and-steer.md)。
- 查閱 22 個 Playbook 與 36 個 Skill 的觸發與分工：[Playbooks 全量速查表](01-playbooks-reference.md)、[Skills 與 Agent 全量速查表](02-skills-reference.md)。
- 查看 TypeScript 16 條實踐規則與全書術語定義：[專項速查、跨宿主安裝與全書術語表](04-specialized-reference-and-glossary.md)。
