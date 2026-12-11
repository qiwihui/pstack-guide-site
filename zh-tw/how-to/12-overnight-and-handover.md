---
title: "無人值守長程執行、暫停與跨工作階段交接"
lang: "zh-Hant"
version: "pstack v0.15.51"
part: "第三部分 · 平行協作、交付與團隊落地"
chapter: "15"
canonical_html: "https://pstack.qiwihui.com/zh-tw/how-to/12-overnight-and-handover.html"
markdown_url: "https://pstack.qiwihui.com/zh-tw/how-to/12-overnight-and-handover.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/zh-tw/llms.txt"
---

# 無人值守長程執行、暫停與跨工作階段交接

讓 AI 獨自執行幾小時時，最容易出現兩種問題：沒有客觀完成條件導致半路草率交差，或留下一堆未提交半成品導致新工作階段只能重做。

`pstack` 把長程任務拆成可核對、可中斷、可接管的閉環。本文說明如何安全跑通單任務與批次 PR 無人值守流程、如何為複雜任務自訂工作流、如何在中途乾淨暫停或跨工作階段接管分支，以及回來後怎樣用四個指令快速對齊進度與審計決策。

## 單任務安全過夜：`autonomous-run` 與 `/loop`

當你希望 Agent 圍繞單一目標連續迭代直到徹底達標時，在 `/poteto-mode` 下寫清可檢查的完成斷言（能用測試或腳本自動判出真假的客觀條件），並說明「不要停」即可觸發 `autonomous-run` 清單。

```text
/poteto-mode 修復訂單匯入介面在大檔案下的記憶體溢位問題，一直跑到完成不要停。完成標準是 5 萬行 CSV 壓測腳本連續跑 3 次均通過且峰值記憶體低於 256MB。
```

**送出後你會看到什麼**：

1. **先立斷言再開工**：Agent 先把完成標準寫成可驗證條件並固定下來，遇到瓶頸只會換解法，絕不為交差放寬標準。
2. **用 `/loop` 定期喚醒**：它呼叫宿主內建的 `/loop` 指令（並非 `pstack` 自帶 Skill）充當定時鬧鐘。等待 CI 或合併等事件時派監聽子代理配長間隔備援心跳，否則按重測週期設固定心跳。
3. **小步提交與順手清障**：每輪只做證據支持的最小改動，按 `sequence-verifiable-units` 原則逐單元驗證，推進了就提交，無用修補程式立刻回滾。途中遇壞 Skill 或關聯小 Bug 會另開 PR 修掉，並用 `/show-me-your-work` 按輪次記一行日誌；僅遇不可逆操作、產品偏好抉擇或真正僵局時才停下找你。

## 批次平行交付：`autopilot-full` 與 `autopilot-stack`

手裡有一批待開發的 PR 佇列，想讓多個 Agent 平行推進時，按是否允許自動合併與堆疊分支二選一：

- **`autopilot-full`（平行交付並自動合併授權佇列）**：協調者為每個 PR 分配負責人，全部從主幹拉出分支平行開發（不堆疊）。負責人跑完 `/deslop` 與 `/no-comments` 並變基到最新主幹後，協調者派沒寫過該程式碼的獨立 `/swarm` 驗證團隊做實機核驗與審計。協調者透過 `/loop 1h` 每小時巡檢，按推送或日誌副作用替換卡住的子代理，有變化用 `/ketchup` 回報，無變化靜默；一旦你喊停即刻唯讀凍結。確認主幹提交無衝突後，僅對授權佇列 PR 自動合併。
- **`autopilot-stack`（允許堆疊 PR，全部停在待你合併）**：驗證與 `/loop` 巡檢規則一致，但有兩處不同。第一，絕不自動合併，每個 PR 驗證通過且 CI 綠燈後停在目前提交交給你裁決；第二，後 PR 依賴前 PR 時允許堆疊，下層更新後上層自動重新變基，若 `git patch-id`（修補程式內容指紋）未變，則直接沿用已有驗證結論。

## 沒有現成清單時：用 `/figure-it-out` 自訂閉環

遇到跨多模組遷移或你離開後需要逐項審計、但現有清單都不完全貼合的任務，直接呼叫 `/figure-it-out` 讓 Agent 先設計工作流再寫程式碼。

```text
/figure-it-out 將身分驗證中介軟體從舊版 Session 遷移到無狀態 Token，要求不影響現有桌面端與行動端登入，完成後給出可審計的決策軌跡。
```

**送出後你會看到什麼**：

1. **定架構與排風險（Phase A 與 B）**：先量化工作量並寫清可證偽的完成斷言，按「最未知的風險優先」拆分獨立單元，先建驗證鷹架與改前基線，僅在不可逆架構分岔處跑 `/architect`。多小時任務啟動前會先給你看階段清單。
2. **實驗閉環與留痕終驗（Phase C 到 E）**：每個單元以真實產物對比基線，得出 `VERIFIED`、`NOT VERIFIED` 或 `INCONCLUSIVE`（證據不足不算通過）結論，同步寫入 `/show-me-your-work` 軌跡，最後把高頻教訓固化成腳本或門禁。

## 中途叫停與跨工作階段交接：`pause-safely` 與 `session-pickup`

### 用 `pause-safely` 安全暫停

只有你明確發出暫停指令時才會觸發（說過「繼續跑，不要停」時不會主動暫停）。Agent 會在目前原子步驟的安全邊界收手或撤回半截改動，取消巢狀子代理，絕不新開 PR 或擅自推送；隨後將工作區儲存為清晰的 `wip:` 提交（工作樹處於損壞狀態時在提交說明首行註明），並把意圖、已驗證進度、下一步動作與關鍵檔案寫入對話之外的恢復筆記（如 `/tmp/auth-migration-resume.md`），已有 `/show-me-your-work` 日誌則直接引用路徑。

### 用 `session-pickup` 接管前任分支

另開工作階段或換人接手未完成分支時，用 `session-pickup` 直接續跑：

```text
/poteto-mode 按 session-pickup 接管分支 feat/token-migration 和恢復筆記 /tmp/auth-migration-resume.md，繼續完成剩餘遷移。
```

**送出後你會看到什麼**：

1. **唯讀前任軌跡，不跨專案亂翻**：僅在目前工作區的 `agent-transcripts/`、雲端工作階段連結或已推送分支裡定位前任紀錄，並派子代理壓縮長日誌。
2. **定出續接點，不重複勞動**：對照 `git log` 與 `git diff` 拆出已完成與待辦項，把前任決策軌跡作權威輸入直接往下接手；交差前仍會在真實產物上複核繼承來的結論是否真正達標。

## 回來後快速對齊進度與審計決策軌跡

過夜回來、切回舊工作階段或準備拍板合併時，直接複製以下四個指令拼齊現場：

```text
/ketchup
```

```text
/ketchup-video
```

```text
/show-me-your-work 對照本次工作階段日誌審校 decisions.tsv，再派跨模型子代理複核並輸出 Attention 風險提醒。
```

```text
/recall 幫我找回上週關於訂單匯出與重試佇列的進展，核對目前 git 和 PR 狀態後給出唯一推薦的下一步。
```

| 工具 | 適用時機 | 核心產出與行為要點 |
| --- | --- | --- |
| `/ketchup` | 離開回來快速拍板 | 唯讀盤點你上一則訊息後的變化，先放截圖或流程圖，用百字內白話概括結果，並列出待你決定的事項（含依據、風險與推薦選項）。 |
| `/ketchup-video` | 變更較多需直觀回放 | 統計視窗與 `/ketchup` 相同，把變化渲染為帶字幕的靜音橫向投影片影片（如 `.mp4`），下方附帶文字版待辦抉擇清單。 |
| `/show-me-your-work` | 留痕與審計過夜決策 | 維護僅追加的 `decisions.tsv`（時間、階段、決策、原因、證據指標、結果），錯行用新行覆寫不刪歷史；結束前對照工作階段日誌自審，並由另一廠商模型輸出 `Attention` 風險提醒。 |
| `/recall` | 開工前找回跨工作階段上下文 | 平行檢索本工作區近期聊天紀錄與 Git、Issue、錯誤訊息歷史，校驗即時狀態後輸出現狀摘要、線索清單與唯一推薦下一步。 |

## 下一步讀什麼

- 回到 PR 提交、看護與堆疊式安全合併操作：[提交 PR、看護流水線與安全合併](./11-pr-shipping-and-babysit.md)
- 把過夜暴露的重複問題沉澱進儲存庫門禁與個人 Skill：[團隊規範固化與自訂 Skill](./13-team-standards-and-custom-skills.md)
- 理解為何必須把記憶放進程式碼庫及安全自動化的四階段原理：[核心架構、跨平台適配與安全自動化](../explanation/02-architecture-and-safe-automation.md)
