---
title: "快速上手：安裝、設定與首個帶驗證的任務"
lang: "zh-Hant"
version: "pstack v0.15.51"
part: "第一部分 · 起步與核心方法"
chapter: "01"
canonical_html: "https://pstack.qiwihui.com/zh-tw/tutorials/01-first-verified-task.html"
markdown_url: "https://pstack.qiwihui.com/zh-tw/tutorials/01-first-verified-task.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/zh-tw/llms.txt"
---

# 快速上手：安裝、設定與首個帶驗證的任務

初次讓 AI 輔助寫程式碼時，最常見的問題是它改完檔案就宣布「完成」，或者只跑通了編譯就交差，結果介面在真實請求裡依然報錯。`pstack` 把「先定資料結構、寫最小改動、再在真實環境裡跑通驗證」固定成預設流程。這篇教學帶你完成三件事：安裝外掛、用 `/setup-pstack` 配好模型預算，以及用 `/poteto-mode` 跑通第一個帶實測驗收的日常 API 任務。

## 第一步：安裝 `pstack` 外掛

根據你使用的宿主工具選擇對應的安裝方式。如果你使用 Antigravity、Codex、GitHub Copilot、Gemini CLI 或需要在多個 Agent 之間一鍵分發，可以直接使用跨宿主零相依安裝器 [`pstack-all`](https://github.com/qiwihui/pstack-all)（Node >= 20）。如果你希望順手補齊去味清理和終端機與介面控制能力（`/deslop`、`control-cli`、`control-ui`），可以在裝好後按需求加裝配套外掛 `cursor-team-kit`。

- **一鍵跨宿主安裝（推薦多 Agent 使用者）**：透過 npm 上的 [`pstack-all`](https://github.com/qiwihui/pstack-all) 把上游 60 個 Skill 與適配好的 `SessionStart` 自動路由 Hook 分發到各執行端。`--yes` 預設跳過 `skills`（`~/.agents/skills/`），避免 Codex 同時載入外掛版與共享目錄版導致重複：

```bash
npx pstack-all                  # 互動式選擇已安裝的宿主工具
npx pstack-all --list           # 查看支援的宿主與本機 CLI 偵測狀態
npx pstack-all --yes            # 自動安裝到偵測到的各宿主 CLI
npx pstack-all --only agy --yes # 僅安裝 Antigravity 適配包
```

- **Cursor**：在對話框輸入 `/add-plugin pstack` 按下 Enter 即可完成安裝，或將 `qiwihui/pstack-all` 新增為外掛市集。
- **Claude Code**：可透過官方市集安裝，也可透過 [`qiwihui/pstack-all`](https://github.com/qiwihui/pstack-all) 安裝以獲得 `SessionStart` 自動路由 Hook（支援 `/plugin marketplace add qiwihui/pstack-all` 與 `/plugin install pstack@pstack-all`）：

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

在 Claude Code 中外掛命令會自動帶上前綴，例如 `/setup-pstack` 要寫成 `/pstack:setup-pstack`，`/poteto-mode` 要寫成 `/pstack:poteto-mode`。另外，Claude Code 預設關閉第三方外掛市集的自動更新，你可以執行 `/plugin` 開啟 **marketplaces** 分頁，選取 `cursor-plugins` 開啟 **enable auto-update**，或手動執行 `claude plugin update pstack@cursor-plugins` 升級。

- **Antigravity**：推薦使用 `npx pstack-all --only agy --yes`（或直接安裝 `./harness/pstack/antigravity` / `./scripts/install-antigravity.sh`）。該適配包會移除頂層 `agents/` 並改由內建 `self` 與 `research` 路由，避開 Antigravity 對外掛自訂 Agent 的 4 倍配額計費，同時附帶 `SessionStart` 路由 Hook；外掛目錄仍位於全域 `~/.gemini/config/plugins/pstack` 或工作區 `.agents/plugins/pstack`，安裝後直接輸入 `/setup-pstack` 或 `/poteto-mode`（無需前綴）。
- **Codex**：透過 `codex plugin marketplace add qiwihui/pstack-all` 與 `codex plugin add pstack@pstack-all`（或 `npx pstack-all --only codex --yes`）安裝，在工作階段中使用 `$pstack:<name>` 或 `/skills` 呼叫技能。
- **GitHub Copilot（CLI 與 App）**：透過 `copilot plugin marketplace add qiwihui/pstack-all` 與 `copilot plugin install pstack@pstack-all`（或 `npx pstack-all --only copilot --yes`）安裝，使用裸名或 `/pstack:<name>` 呼叫技能。
- **共享 `~/.agents/skills/`（Gemini CLI、DeepSeek Harness、Prime Agent 等）**：執行 `npx pstack-all --only skills --yes`（加 `--workspace <dir>` 可裝入工作區 `.agents/skills/`）。該目錄沒有 `SessionStart` Hook，需要顯式呼叫 `poteto-mode` 或在 `AGENTS.md` / `GEMINI.md` 中寫入固定引導。

## 第二步：執行 `/setup-pstack` 設定模型與推理預算

裝好外掛後，先在對話中輸入 `/setup-pstack`（Claude Code 中輸入 `/pstack:setup-pstack`）。這個命令會偵測目前對話可用的模型，並產生一份全域規則檔案，規定不同工程角色該呼叫哪一檔模型。

設定過程中最核心的兩個概念是**推理預算**與**角色分工**：

- **推理預算（Reasoning Budget）**：指模型在輸出程式碼或結論前願意花多少深度思考步驟，預算越高通常判斷越穩，但耗時與消耗也相對增加。`/setup-pstack` 提供三檔選擇：`large`（對應 `xhigh` 深度推理，與內建預設一致）、`medium`（整體下調一檔至 `high`）、`small`（下調兩檔至 `medium`）。新手初次體驗可先選 `large` 或 `medium`。
- **角色分工**：`pstack` 不會用同一套設定應付所有工作，而是按職責拆成四類角色：負責寫程式碼與修缺陷的執行角色（`feature, refactoring`、`bug-fix`、`perf-issue`、`hillclimb`）；負責寫說明與做判斷的 `judgment and prose`；負責批次機械改寫或驗證的 `swarm workers`；以及多模型同台對比或互審的評審面板（`arena runners`、`arena cross-judge pool`、`interrogate reviewers`）。

不同宿主平台的設定檔路徑與寫法略有差異：Cursor 寫入 `~/.cursor/rules/pstack-models.mdc`（開啟 `alwaysApply: true`，填寫具體模型名稱或使用 `inherit-parent` 與 `auto` 跟隨目前對話模型）；Claude Code 寫入 `~/.claude/rules/pstack-models.md`（`pstack-all` 同時支援 `.claude/pstack-models.md` 與 `${CLAUDE_CONFIG_DIR:-~/.claude}/pstack-models.md`）；Antigravity 寫入 `~/.gemini/config/rules/pstack-models.md`（必須帶 `trigger: always_on` 標頭資訊，`pstack-all` 優先讀取 `~/.gemini/config/pstack-models.md` 並向下相容該路徑），且只用 `inherit`、`pro`、`flash`、`flash_lite` 四檔列舉；Codex 與 GitHub Copilot 經 `pstack-all` 分別讀取 `${CODEX_HOME:-~/.codex}/pstack-models.md` 與 `${COPILOT_HOME:-~/.copilot}/pstack-models.md`。

**送出後你會看到什麼**：

1. Agent 自動掃描目前環境可用的模型名稱或層級清單，並在存在舊規則時識別過時欄位。
2. 彈出視窗或文字向你詢問推理預算（`large` / `medium` / `small`）以及各角色是否按預設方案產生。
3. 確認後寫出對應的全域規則檔案，之後新開的對話都會自動生效；隨時重新執行 `/setup-pstack` 即可更新。
4. 末尾它可能會順便問一次是否要為目前程式碼庫產生驗證 Skill（透過 `/create-verification-skill` 或 `/create-formal-verification-skill`）。第一次上手可以先選跳過，等跑通首個任務後再按需要補充。

## 第三步：用 `/poteto-mode` 跑通首個帶驗證的任務

配好模型後，就可以發起第一個真實開發任務了。在輸入框先鍵入 `/` 選取 `/poteto-mode`，再接著寫出需求。在 Cursor 中，用 `Option+Enter`（Mac）或 `Alt+Enter`（Windows）送出可以把 `/poteto-mode` 鎖定為目前視窗的持續模式，整個多輪對話都會保持開啟；直接按 `Enter` 則只對這一條訊息生效。

下面是一段適合首次試水溫的日常後端 API 任務，要求改完後必須啟動本機服務並用 `curl` 實測正常與異常請求：

```text
/poteto-mode 為本機任務服務介面 GET /api/tasks 新增 overdue=true 查詢參數，只回傳截止時間早於目前時間且狀態未完成的任務；如果 overdue 傳入非法值則回傳 400。先確認資料結構，再補齊行為測試，最後啟動本機服務並用 curl 實測正常請求與 400 錯誤回應，貼出真實輸出。
```

**送出後你會看到什麼**：

1. **先複述目標並建立清單**：Agent 不會立刻埋頭改程式碼，而是先用一兩句話確認你的需求與最小改動範圍，隨後自動匹配 `feature` 工作清單（Playbook），把執行步驟列成一份任務列表。
2. **先定結構與邊界校驗**：遵循 `foundational-thinking` 原則，Agent 會先明確查詢參數與任務過濾欄位的資料結構；再按 `boundary-discipline` 原則，把 `overdue` 的合法性校驗集中在介面入口，對非法參數直接回傳 400，不把髒輸入帶進內部邏輯。
3. **寫最小改動與行為測試**：按 `laziness-protocol` 原則保持改動克制，不順手重構無關程式碼；同時按 `test-behavior-not-implementation` 原則補上介面行為測試，驗證「已逾期未完成任務被回傳、已完成或未到期任務被過濾、非法參數報 400」這些外部可見結果。
4. **真跑服務拿實測證據**：按 `prove-it-works` 原則，Agent 不能只貼一句「測試或編譯通過」就收工，它會在本機拉起服務，用 `curl` 分別請求正常參數與錯誤參數，把真實回傳狀態碼與 JSON 結果貼回給你。

## 第四步：驗收結果與使用邊界

收到最終回覆後，你可以按下面三個要點快速核對這次交付是否合格：

- **是否貼出了真實執行證據**：回覆裡應當有最終改動之後跑出來的測試結果，以及 `curl` 請求正常與 400 場景的原始回應輸出。
- **改動邊界是否乾淨**：執行 `git diff` 看一眼，確認只動了與 `overdue` 查詢和對應測試相關的檔案，沒有夾帶多餘的相容墊片或無關注釋。
- **規則命中是否透明**：`/poteto-mode` 會在回覆中點出本次具體起作用的原則以及它改變了哪一步決策，方便你判斷它有沒有偷懶跳過驗證。

有一條使用邊界需要提前知道：`/poteto-mode` 會調度子代理並執行完整驗證關卡，因此 Token 消耗高於一般對話。改錯別字、調整單行文案這類一眼能看明白的小改動，直接用一般對話完成即可，把 `/poteto-mode` 留給需要嚴謹驗證的工程任務。想進一步控制成本或排查設定問題，可看 [成本控制、適用邊界與故障排除](../how-to/14-cost-boundaries-and-troubleshooting.md)。

如果在後續任務裡不確定該用哪條命令，直接輸入 `/poteto-help` 說明你想做的事，它會幫你挑出最合適的 Skill 並給出可直接複製的提示詞。

## 下一步讀什麼

- 想看一個跨模組功能怎樣從背景對齊、原型定型一路走到 PR 合併，繼續看 [從零走完一個完整功能：對齊背景、原型定型到合併 PR](02-end-to-end-feature-walkthrough.md)。
- 想掌握怎麼寫高訊噪比提示詞、怎麼用 `/poteto-help` 和一句話中途糾偏，看 [啟動 `/poteto-mode`、打磨提示詞與中途糾偏](../how-to/01-frame-prompts-and-steer.md)。
- 想理解 `pstack` 為什麼堅持先做實單代理驗證再放開平行處理，看 [為什麼先建立驗證閉環，再放大平行規模](../explanation/01-why-verification-precedes-scale.md)。
