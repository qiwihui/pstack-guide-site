---
title: "團隊規範固化與自訂 Skill"
lang: "zh-Hant"
version: "pstack v0.15.51"
part: "第三部分 · 平行協作、交付與團隊落地"
chapter: "16"
canonical_html: "https://pstack.qiwihui.com/zh-tw/how-to/13-team-standards-and-custom-skills.html"
markdown_url: "https://pstack.qiwihui.com/zh-tw/how-to/13-team-standards-and-custom-skills.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/zh-tw/llms.txt"
---

# 團隊規範固化與自訂 Skill

口頭糾正 AI 只能管住目前對話，新開工作階段後還是會重複踩雷。新啟動的 Agent 只看眼前打開的檔案，會照著附近最像的程式碼抄，所以長篇提示詞規則往往失效。

本文說明怎樣用 `/correct` 把重複錯誤攔在程式碼結構裡，用 `/no-prose` 由上而下審計並裁減面向代理的文件膨脹，用 `/reflect` 把對話教訓沉澱到現有 Skill，用 `/automate-me`、`authoring-a-skill` 與 `eval` 製作並盲測自訂 Skill，以及用 `/technical-writing`、`/unslop` 和 `/bro` 保持文件清晰。如需搭建透過 Webhook 和 Tailscale 喚醒機器人的網頁控制面板（`/make-bot-ui`），請查閱[專項參考與術語表](../reference/04-specialized-reference-and-glossary.md)。

## 用 `/correct` 把反覆踩的雷鎖進儲存庫結構

某類錯誤在儲存庫出現兩次，就用 `/correct` 改造儲存庫。它會翻查近期提交、回滾紀錄、PR 審查意見和權宜註解歸類問題，再按防錯力度從高到低選最合適的攔截層級：

1. **架構隔離**：狀態只留單一歸屬、任務只留一條入口，隱藏內部模組讓錯誤匯入失效，合併手動同步清單，刪掉舊寫法和死程式碼。
2. **型別與靜態檢查**：用型別限制讓非法狀態無法編譯；若仍能編過，就加 Lint 或 CI 校驗，報錯直接指明該改用哪個檔案或函式。歷史遺留多時先只攔新增增量。
3. **行為測試**：修正或刪掉「行為壞了仍能通過」的無效測試。
4. **文件與規則表**：只把需人工判斷的約定寫進規則檔案，並維護「規則與強制檢查」對照表；錯誤不可能再發生時就刪掉該規則。

```text
/correct 最近幾次 PR 總有人繞過訂單狀態機直接改資料庫欄位，導致回呼漏發。排查歷史提交和審查紀錄裡的重複錯誤，優先用模組邊界和 Lint 攔住，並證明新檢查能攔下過去錯例。
```

**送出後你會看到什麼**：

1. Agent 按錯誤類別給出證據、選定層級及放棄更高層級的原因，逐類提交修復，並證明本機與 CI 用同一條指令都能攔住歷史錯例。
2. 確需豁免的呼叫處，只能在報錯行標註原因、過期日期和核准人。

## 用 `/no-prose` 審計並裁減面向代理的文件膨脹

`/correct` 和 `/no-prose` 分別從兩端分工：`/correct` 從反覆出現的代理錯誤出發由下而上編碼儲存庫防線，而 `/no-prose`（預設設 `disable-model-invocation: true`）由上而下審計作用域內面向代理的非結構化 Markdown（`AGENTS.md`、`CLAUDE.md`、`.cursor/rules/**`、`.cursor/skills/**` 與架構文件），按四步裁掉無效說明：

1. **逐條盤點分類**：多檔案審計先記錄各自和總位元組數，按單條聲明分類為「複述程式碼或型別」「可機械化校驗」「不可約簡的判斷規則」。
2. **先編碼強制執行，再刪廢話**：連動 `principle-encode-lessons-in-structure`，刪除已被程式碼、型別或 Lint 覆蓋的說明；把可校驗規則落為型別、指明替代用法的 Lint 或測試，確認能抓到真實違規後再刪掉原文字（絕不與檢查並存，也不憑猜測刪除執行期或安全護欄）；精簡常駐根檔案。若零剩餘或僅剩簡短的不可編碼維運與策略護欄，直接收尾而不做冗餘消融。
3. **三臂盲測消融**：仍有散文需要論證留存價值時，按 `eval` 清單選 1 到 2 個帶客觀評分標準和探針測試的真實任務，事前登記裁剪門檻，在乾淨提交上各跑 3 組獨立對照（A 完整指令與 Skill、B 僅領域指令、C 僅最小根指令且零 Skill 與額外文件），核對原始日誌裡真實打開過的檔案與串題洩漏，只對去識別 diff 和產物跑探針測試與跨廠商盲評。
4. **按門檻裁減並編碼失敗模式**：彙總 A/B/C 中位數、離散度、探針通過率與位元組變化，刪除未達門檻的文字，並把跨重複實驗反覆出現的失敗模式落為測試、型別或 Lint，而非補寫散文。

```text
/no-prose 審計本儲存庫根目錄 AGENTS.md 與 .cursor/rules/，把可檢查的約定轉成 Lint 或測試並刪除重複文件，對剩餘文字跑三臂盲測消融。
```

## 用 `/reflect` 把單次對話教訓沉澱到已有 Skill

`/correct` 改業務儲存庫，`/reflect` 改 Skill。工作階段結束前執行 `/reflect`，它會通讀目前工作階段紀錄，找出你糾正過的做法、Agent 摸索出的指令怪癖、本可自動讀取卻由你口述的背景、漏跑的真實檢查，以及該觸發卻漏掉的 Skill。

它只保留半年後仍成立、能改變未來行為、且歸屬本次用過的 Skill 的經驗，剔除具體提交號、版本號和適合交給 Lint 的檢查。若某 Skill 本該觸發卻沒命中，它會調整其 `description`。

```text
/reflect 回顧這次工作階段裡我糾正過的測試指令和漏跑的檢查，整理成對應 Skill 的長期修改建議。
```

**送出後你會看到什麼**：

1. Agent 先列出**擬採納**、**已剔除**和**待自動化**三份清單，等你確認後再改檔案。
2. 它不會直接改唯讀外掛快取目錄，而是複製到 `.cursor/skills/<skill>/` 或 `~/.cursor/skills/<skill>/`（Antigravity 下對應 `.agents/skills/` 或 `~/.gemini/config/skills/`）再改複本，且不自動推送或提 PR。

## 製作個人工作流 Skill 並做盲測（`eval`）

### 生成個人習慣 Skill 與日常編寫

想讓 Agent 穩定遵循你的回覆風格、驗證門檻和提 PR 習慣，執行 `/automate-me`。它會先檢查是否已有個人 `-mode` Skill（有則只挖掘上次編輯後的新紀錄），再用平行子代理按時間片掃描本工作區對話，保留多片共同出現的習慣，並用多選題補齊偏好。接著呼叫 `/create-skill` 生成 `<handle>-mode` Skill（預設設 `disable-model-invocation: true`），用 `/unslop` 精簡後透過獨立 worktree 提 PR。

```text
/automate-me 掃描我在這個工作區最近三週的對話，把我在程式碼驗證、PR 粒度和繁體中文回覆風格上的固定習慣整理成個人 mode Skill，先給我看草稿再開 PR。
```

編寫或修改單一任務型 Skill 時，直接透過 `/poteto-mode` 觸發 `authoring-a-skill` 清單：校驗 `name`、`description` 與引用路徑，刪掉不改變決策的廢話，用路徑引用其他 Skill 而不抄錄正文，結構性 Skill 補測例後按 `opening-a-pr` 提交。

```text
/poteto-mode 為「發布前檢查資料庫遷移向後相容性」編寫一個新的專案 Skill，按 authoring-a-skill 規範校驗觸發條件、引用路徑與範例，完成後提交到獨立 worktree。
```

### 用 `eval` 做盲測驗證

改完 Skill 後直接問模型「新版好不好」會失真，因為模型會順著規則名字迎合回答。讓 `/poteto-mode` 執行按改動規模裁定力度的 `eval` 清單（機械式修復跳過完整盲測，只啟用能改變併入決策的控制項）：

1. **事前登記與對照設計**：開跑前凍結變體、任務、校驗項、排除規則與晉級門檻；同一 `(task, model)` 配對未修改對照組，存在誤觸發或膨脹風險時補負對照任務，多部分改動加最小子集或留一消融；先定義確定性行為檢查，僅為主觀維度保留 3 到 6 條保密評分準則。
2. **徹底去識別與基線試跑**：準備隔離目錄與貼近真實使用者的提示詞（嚴禁出現 `eval`、`test`、`judge`、`experiment`、`rubric`、`score`、`compare`、`benchmark`、`candidate`、`arena`，也不准要求自報 Skill）；擴量前先單次試跑基線以排除天花板或地板效應。
3. **重複平行與防偏置盲評**：按 `/arena` 平行多模型，隨機波動可能翻轉結論時跑 `k >= 2` 次重複（報告離散度或 `pass^k`，雜訊內差異標為無定論）；先跑確定性檢查（能定結論就跳過裁判），否則派跨廠商盲評裁判，兩兩對比交換 A/B 順序跑兩輪（翻轉記平手）並核查冗長偏置（verbosity bias）。
4. **審計日誌與人工對照**：讀當前工作區 `agent-transcripts/`（嚴禁跨 `~/.cursor/projects/*/` 掃描）確認變體真實打開且對照組零串題；出現退出或未按規程執行時先報告全量意向性分析（intention-to-treat）；涉及人類閱讀文字或判斷品質時輸出盲化基線/變體對照，人工通讀後決定晉級、精簡或否決。

## 用 `/technical-writing`、`/unslop` 和 `/bro` 保持文件清晰

- **`/technical-writing`**：按四層規範審校文件與 RFC。先選定唯一一種 Diátaxis 模式（教學、操作指南、參考或原理解析，不混寫），用「你」與主動語態寫步驟（禁用「簡單」「輕鬆」「快速」），前置條件寫在動作前，每句只寫一個指令並消除模糊代詞；它會自動銜接 `/unslop`。
- **`/unslop`**：清理 AI 套話、空洞修飾詞、破折號、裝飾性 emoji 和抽象黑話，把虛詞換成具體機制或數字。
- **`/bro`**：Agent 上則回覆堆滿術語時，送出 `/bro` 讓它立刻用直白的話重述一遍。

```text
/technical-writing 審校 docs/release.md，拆掉混合模式裡的背景閒話，改寫成直接指令並核對真實路徑。
```

```text
/unslop 清理這篇故障覆盤草稿裡的套話、破折號和抽象比喻，只保留具體事實和數字。
```

```text
/bro
```

## 下一步讀什麼

- 理解按需路由、跨宿主適配與程式碼庫記憶背後的設計邏輯：[核心架構、跨平台適配與安全自動化](../explanation/02-architecture-and-safe-automation.md)
- 掌握成本邊界、何時退出 `/poteto-mode` 以及常見故障排查：[成本邊界、升級與疑難排解 FAQ](./14-cost-boundaries-and-troubleshooting.md)
- 查閱 `/make-bot-ui` Tailscale 接線參考、TypeScript 16 條規則與術語表：[專項參考與術語表](../reference/04-specialized-reference-and-glossary.md)
