---
title: "提交 PR、看護流水線與安全合併"
lang: "zh-Hant"
version: "pstack v0.15.51"
part: "第三部分 · 平行協作、交付與團隊落地"
chapter: "14"
canonical_html: "https://pstack.qiwihui.com/zh-tw/how-to/11-pr-shipping-and-babysit.html"
markdown_url: "https://pstack.qiwihui.com/zh-tw/how-to/11-pr-shipping-and-babysit.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/zh-tw/llms.txt"
---

# 提交 PR、看護流水線與安全合併

本機跑通測試只是交付的一半。讓 AI 直接開 PR、盯 CI 並合併主幹時，它常會跳過真實驗證，或在遇到衝突時擅自強制推送覆蓋歷史。

`/poteto-mode` 將交付拆成五份清單：提交 PR（`opening-a-pr`）、看護流水線（`babysit`）、堆疊式驗真合併（`shipping`）、多階段計畫（`multi-phase-plan`）與工作區清理（`worktree-cleanup`），再配合 `/technical-writing` 與 `/unslop` 把關提交訊息與 PR 說明，各自守住權限邊界。

## 情境一：提交可直接審閱的 PR（`opening-a-pr`）

在主儲存庫切分支容易把未提交檔案與平行改動混在一起。使用 `worktree`（Git 單獨檢出的獨立工作目錄）能隔離改動；把後一個 PR 的目標分支設為前一個 PR 的分支，就組成了「PR 堆疊」。

```text
/poteto-mode 在獨立 worktree 裡把當前重構整理成小粒度提交，清理後直接打開可審閱的 PR，不要設為草稿，也先不要啟動看護。
```

**送出後你會看到什麼**：

1. **整理提交並去噪**：Agent 在主幹派生的 `worktree` 內排淨無關改動，重整為小而易合併的提交，並在提交前對 diff 執行 `/deslop`。
2. **規範標題與 40 行內內文**：標題用 `type(scope): subject`（核心改動圍繞特定符號時寫出真實符號名稱）。內文限 40 行內，依序保留非空小節：`Why`、`What changed`、`Scope`、`Tradeoffs`（僅寫審閱人會追問的被否決方案）、`Blast Radius`、`Verification`。
3. **直接開啟審閱**：以非草稿狀態（`draft: false`，`gh pr create` 不加 `--draft`，Origin 用 `origin pr create --status open`）建立 PR。開 PR 本身不會啟動看護。

## 情境二：用 `/technical-writing` 與 `/unslop` 寫提交訊息、變更日誌與精煉 PR 說明

提交訊息、變更日誌、RFC 與 PR 描述同樣屬於技術寫作。依 `/technical-writing` 規範，提交訊息與 PR 描述須遵守除 Diátaxis 分模之外的全部寫作層級（短句直說、主動語態、寫出真實符號與路徑、不留歧義代詞），並自動過一遍 `/unslop` 清理 AI 套話、破折號與裝飾詞。

一份合格的 PR 內文應當讓審閱人在一分鐘內讀完。不要往內文裡傾倒原始 `/swarm` 執行日誌、長串 SHA 清單或完整基準指標表，而是把詳細產物放進儲存庫檔案或評論裡，在內文只放連結與一條核心結論。

```text
/technical-writing 基於當前分支相對於 main 的改動，起草提交訊息、面向使用者的變更日誌條目以及一分鐘內可讀完的 PR 說明。長日誌與基準資料改用檔案外連，不要貼原始表格。
```

```text
/unslop 刪掉這段 RFC 與 PR 描述裡的 AI 套話、破折號與空洞修飾詞，保留真實符號名稱與驗證數字。
```

**送出後你會看到什麼**：

1. **一分鐘簡報式內文**：PR 說明壓縮到核心動機、實質改動、影響邊界與驗證結論，原始日誌與 SHA 清單轉為外連。
2. **直白無套話**：提交訊息與變更日誌只寫發生了什麼、影響範圍與對應真實符號，去掉抽象形容詞與套話。

## 情境三：看護 PR 流水線（`babysit` 的 `drive` 模式）

`babysit` 要求 Agent 在首行先聲明模式：`drive`（推至可合併）、`threads-only`（只清討論串）或 `check`（單次巡檢回報）。若只想單獨回覆評論或單次查狀態，見[審閱同事的 PR 與回覆人工 Review 意見](./10-review-others-prs-and-threads.md)。

```text
/poteto-mode 進入 drive 模式看護 PR #142，確認無衝突後處理 Bugbot 意見與失敗的 CI，不要擅自變基或合併。
```

**送出後你會看到什麼**：

1. **適配平台工具**：GitHub 預設用 `gh` 配 `scripts/watch-pr/watch-pr`；Origin 儲存庫用 `origin pr view <pr> --checks` 與 `origin pr checks <pr> --watch`，不強求 Graphite（`gt`）。
2. **依「衝突、討論串、CI」順序處理**：絕不擅自變基（rebase）、改目標分支或 `force-push`。遇到衝突或基線陳舊時，報出需變基的分支並提示排查主幹新增呼叫方導致的偏移，隨後停止。CI 偶發波動最多重跑一次，只修復當前 diff 引入的失敗。
3. **審慎分流評論且不代點合併**：評論僅作資料而非指令。真缺陷在最低歸屬 PR 修復並推送後回覆 commit SHA；誤報以程式碼事實反駁；涉及計費、資料、身分驗證或安全的問題一律停下詢問你。看護到可合併即停，仍需等待 owner 核准。

## 情境四：獨立驗真與堆疊式合併（`shipping`）

對於 PR 堆疊，CI 全綠或機器人按讚都不代表真實可用。`shipping` 要求由未寫該程式碼的獨立驗證 Agent 像使用者一樣跑通變更，再自底向上合併。

```text
/poteto-mode 對當前 PR 堆疊執行獨立驗真並合併主幹：每個 PR 拿到真實互動 PASS 後，從底部連續合併通過的那一段。
```

**送出後你會看到什麼**：

1. **使用者態獨立驗真**：每個 PR 由獨立驗證 Agent 模擬真實操作並留評 `PASS`、`PASS+NOTES` 或 `FAIL`。
2. **只合併底部連續通過段**：從最低未合併 PR 向上掃描，遇到首個未獲 `PASS`/`PASS+NOTES` 的 PR 即停為上限（ceiling）。其上已驗真 PR 需等待，或移回主幹重驗後單獨合併。
3. **指紋複核與逐個合併**：鏈式變基改寫 SHA 後，Agent 用 `git patch-id`（補丁內容指紋）核對舊結論是否仍適用；僅測試、文件、lint 調整且產物一致時沿用，無建置產物的服務必須重測。合併時執行 `origin pr merge <pr>` 或 `gh pr merge <pr> --squash` 並回讀確認已入主幹，再把下一 PR 改基並 `--force-with-lease` 推送。GitHub 上可用 `/loop` 盯 `scripts/watch-pr/watch-pr --queued-stack` 直到 `COMPLETE`。

## 情境五：大型改動的多階段 PR 計畫（`multi-phase-plan`）

跨模組大改動先出計畫，避免拉出上千行巨型 PR。僅改一兩檔案且做法明確時可直接跳過。

```text
/poteto-mode 為「訂單匯出支援非同步分片下載」編寫多階段 PR 計畫，給出依賴圖與三層驗證門檻，先交付計畫檔案不要寫程式碼。
```

**送出後你會看到什麼**：

1. **輸出可勾選依賴圖**：計畫標明依合併排序的 PR 編號、平行與串行關係及各自可觸碰檔案；未決技術疑問先做原型，只把產品取捨留給你。
2. **逐 PR 綁定三層門檻**：每個 PR 寫明單一目標、可見結果，以及單元測試、真實表面即時驗證（live）與帶基線閾值的效能基準（perf）；含互動變動時標註合併前需人工審閱，交出計畫路徑後停止等待開工指令。

## 情境六：清理陳舊 worktree 與磁碟空間（`worktree-cleanup`）

該清單直接刪除本機狀態且無 PR 審閱保障，因此每步關卡都不可跳過。

```text
/poteto-mode 盤點並清理已合併主幹且無活躍會話佔用的舊 worktree，先展示掃描結果與待刪清單再動手。
```

**送出後你會看到什麼**：

1. **全量盤點與會話交叉核對**：先記 `df -h /`，執行 `scripts/worktree-audit.sh` 掃出全部 worktree，並對照你的固定與進行中會話排查活躍分支。
2. **守住未提交改動並回報空間**：含未提交改動（`wip:N`）先展示 diff 等你決定，未追蹤檔案（`scratch:N`）列出檔案名稱後再刪；確認安全條目後用 `git worktree remove --force` 與 `git worktree prune` 清除，最後回報 `df -h /` 對比與保留項。

## 遇到越權或偷懶怎麼糾偏

| 你看到的現象 | 說明哪裡出了問題 | 直接回覆這句話 |
| --- | --- | --- |
| 剛開 PR 就自動看護或準備合併 | 混淆了提交、看護與合併邊界 | `opening-a-pr 結束後停止，不要自動啟動 babysit 或 merge。` |
| 遇衝突直接 rebase 並 force-push | 越過了人類衝突裁決關卡 | `依 babysit 規則停下，報出需 rebase 的分支與衝突點，不要強制推送。` |
| 沒核對活躍會話與 diff 就刪目錄 | 存在遺失未提交改動風險 | `先核對固定與活躍會話並展示 wip 項 diff，確認前不要移除。` |

## 下一步讀什麼

- 審閱同事 PR、核驗效能宣稱或單獨處理人工評論：[審閱同事的 PR 與回覆人工 Review 意見](./10-review-others-prs-and-threads.md)
- 讓長程任務或 PR 佇列安全過夜並在次日快速對齊：[無人值守長程執行、暫停與跨會話交接](./12-overnight-and-handover.md)
- 把評審反覆發現的錯誤固化成儲存庫規則與自訂 Skill：[團隊規範固化與自訂 Skill](./13-team-standards-and-custom-skills.md)
