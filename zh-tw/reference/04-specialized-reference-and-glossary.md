---
title: "專項速查、跨宿主安裝與全書術語表"
lang: "zh-Hant"
version: "pstack v0.15.51"
part: "第四部分 · 全量速查與技術參考"
chapter: "23"
canonical_html: "https://pstack.qiwihui.com/zh-tw/reference/04-specialized-reference-and-glossary.html"
markdown_url: "https://pstack.qiwihui.com/zh-tw/reference/04-specialized-reference-and-glossary.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/zh-tw/llms.txt"
---

# 專項速查、跨宿主安裝與全書術語表

本頁彙總五個在實戰中高頻翻查的參考模組：`/typescript-best-practices` 的 16 條 TypeScript 工程規則對照、`/statechart` 的 TLA+ / Pele / Lean 4 參數與退出碼速查、`/make-bot-ui` 的 Webhook 與 Tailscale 接線速查、全書核心術語表，以及覆蓋 Cursor、Claude Code、Antigravity、Codex、GitHub Copilot 與共享 `~/.agents/skills/` 的跨宿主安裝與升級速查表。

## TypeScript 16 條工程實踐規則對照

`/typescript-best-practices` 適用於所有 `.ts` 和 `.tsx` 檔案，要求先遵守 `principle-type-system-discipline`（型別系統約束）與 `principle-boundary-discipline`（邊界守門），再逐條核對以下 16 條規則。

| 規則 | 核心要求 | 反面寫法 | 推薦寫法 |
| --- | --- | --- | --- |
| 1. 可辨識聯集（Discriminated unions） | 用字面量標籤（如 `kind`）表達互斥狀態，杜絕堆滿可選欄位的狀態包。 | `type View = { loading: boolean; data?: T; error?: string }` | `type View = { kind: "loading" } \| { kind: "ready"; data: T } \| { kind: "error"; message: string }` |
| 2. 品牌化原始型別（Branded types） | 用 `& { readonly __brand: "X" }` 區分同為 `string`/`number` 的不同業務 ID，只能經驗證守衛產出。 | `cancelOrder(userId: string, orderId: string)` 或 `raw as OrderId` | `type OrderId = string & { readonly __brand: "OrderId" }` + `isOrderId(raw)` |
| 3. 建設性建模（Constructive modeling） | 直接用型別結構消除非法值，而非事後反覆判空或判負數。 | `items: T[]` 配多處 `if (items.length === 0) throw` | 非空用 `[T, ...T[]]`、成對用 `[T, T][]`、區間用 `start` 加 `durationMs` |
| 4. 最小完備型別（Simplest total type） | 當寬鬆型別對所有操作都自然合法（如求和空陣列回傳 `0`）時保持 `T[]`；僅在被迫用 `!`、強制轉型或不可達 `throw` 時升級為 `NonEmpty<T>`。 | 對空陣列合法的函式也強行要求 `NonEmpty<T>` | `sum(items: number[])` 保持 `number[]`，`firstItem(items: NonEmpty<T>)` 收緊為非空 |
| 5. `unknown` 優於 `any` | 一切外部輸入（介面、JSON、檔案、環境變數、資料庫）入口一律標為 `unknown`。 | `function handleWebhook(payload: any)` | `function handleWebhook(payload: unknown)` |
| 6. Schema 優先於手寫守衛（Schemas before guards） | 先用儲存庫已有的執行期 Schema 函式庫（如 `zod`）驗證並經 `z.infer` 推導型別，避免手寫守衛與介面定義漂移。 | 手寫逐欄位 `if (typeof x.a === ...)` 再另寫一份 `interface` | `const OrderSchema = z.object(...)` + `type Order = z.infer<typeof OrderSchema>` |
| 7. 禁止無驗證 `as` 強制轉型（No `as` casts） | 每個未驗證的 `as` 都是潛在執行時期崩潰；只允許在完成真實驗證後使用。 | `const order = payload as WebhookOrder` | `const order = WebhookSchema.parse(payload)` |
| 8. 限縮優先級（Narrowing hierarchy） | 依從優到劣選擇型別限縮手段：`switch`/`if` 判別式 > `in` > `typeof`/`instanceof` > 自訂型別守衛 > 驗證後的 `as`。 | 能用 `switch (view.kind)` 卻直接寫 `as ReadyView` | 優先透過判別式、`in`、`typeof`/`instanceof` 讓編譯器自動限縮 |
| 9. 真實型別守衛（Type guards） | 自訂守衛命名為 `isX` 或 `hasX`，且必須真正驗證所有欄位；漏檢的「撒謊守衛」比 `as` 更危險。 | `function isOrder(x: unknown): x is Order { return !!x; }` | `function isOrderId(x: string): x is OrderId { return /^ord_[a-z0-9]{8,}$/.test(x); }` |
| 10. `never` 窮盡檢查（Exhaustiveness） | 在 `switch` 的 `default` 分支寫入 `const _exhaustive: never = x;`，新增分支漏處理時立刻編譯失敗。 | `switch (view.kind)` 省略 `default` 或預設回傳空字串 | `default: { const _exhaustive: never = view; return _exhaustive; }` |
| 11. `satisfies` 優於 `as` | 驗證設定物件結構時用 `satisfies`，既驗證欄位合法又保留精確字面量型別。 | `const routes = { login: { method: "POST" } } as RouteConfig` | `const routes = { login: { method: "POST" } } satisfies RouteConfig` |
| 12. 入口邊界一次驗證（Boundary validation） | `Record<string, unknown>` 止步於邊界解析函式；進入領域層後直接信任具名領域型別，不重複判空。 | 業務核心函式裡繼續收 `Record<string, unknown>` 並層層判空 | 邊界一次性解析為領域型別，核心邏輯寫框架無關純函式 |
| 13. 從已有來源衍生型別（Schema-derived types） | 複用已有介面或函式簽章時優先用 `Pick`、`Omit`、`Parameters`、`ReturnType`、`Awaited` 和 `typeof` 衍生。 | 從產生程式碼或函式回傳值手工抄一份新 `interface` | `type OrderPreview = Pick<Order, "id" \| "total">` |
| 14. 選項物件傳參（Object args） | 超過兩個易混參數時改用物件傳參，讓呼叫點自解釋；僅在逐幀渲染、詞法解析等密集熱路徑保留位置參數。 | `sendNotice("ord_1001", true, false)` | `sendNotice({ orderId, sendSms: true, silent: false })` |
| 15. 執行真實測試（Real tests） | 本機能跑的模組用真實實作與框架測試原語驗證資源釋放，UI 改動在執行建置中驗證，只 mock 無法本機執行的外部服務。 | `vi.mock("./orderStore", () => ({ saveOrder: vi.fn() }))` | 使用本機記憶體或暫存測試實例跑通真實寫入、查詢與釋放 |
| 16. 結構化日誌（Structured telemetry） | 交付程式碼嚴禁殘留 `console.log`，改用帶業務 ID 上下文的結構化日誌器。 | `console.log("payment failed", rawId)` | `logger.error({ orderId, reason: err.message }, "payment_failed")` |

## `/statechart` 工具參數、Pele 與 Lean 4 速查

`/statechart` 支援 `TLA+`（經由 `TLC`）與 `Lean 4`（`v4.34.1`）兩種模式，執行入口為 `<skill dir>/scripts/statechart`（支援 Node 22.18–22.x / 23.6+、Bun 1.1.5+ 或 Deno 2.0+；`--out DIR` 須為空目錄或新建目錄，建議放在儲存庫外暫存目錄）。

### TLA+ 檢視 API、預算上限與 Pele 渲染參數

| 項目 | 參數或介面 | 規則與關鍵上限 |
| --- | --- | --- |
| 入口命令（TLA+） | `scripts/statechart SPEC.tla [--config FILE] [--view FILE] [--out DIR]` | 首次執行會透過 `mise` 安裝 TLC 與 Java（需連網）；`--tactics` 僅限 Lean 模式，對 `.tla` 傳入會以退出碼 `2` 報錯。 |
| `state(v)` 構圖 | 字串 / 陣列 / 物件 | 回傳字串畫扁平圖；回傳陣列（如 `v.main.split(".")`）畫父子嵌套圖；回傳物件（如 `{ Review, Payout }`）畫平行區域圖。`vars` 中序列從 `1` 下標起，集合為陣列。 |
| `group(vars)` 與配色 | `group(vars)`、`colors`、`title` | `colors` 將階段名稱對應到 `blue`、`orange`、`purple`、`yellow`、`teal`、`tan`、`pink`；若同一節點對應多個階段則不上色。 |
| `step(action, from, to)` | 回傳業務標籤或 `null` | `Next` 須寫成命名動作析取，合法終態補 `Done`（`UNCHANGED vars`）防死鎖誤報；同結果動作回傳相同標籤以合併箭頭；平行區域圖會自動追加 `[when ...]`，勿手寫覆蓋。回傳 `null` 隱藏步驟須滿足四條規則：所有狀態從起點可達、有出邊狀態至少留一條、同一箭頭動作全隱或全留、交付說明列出隱藏步驟。 |
| 純函式與自環約束 | `state()`、`group()`、`step()` | 僅依賴入參，同狀態每個函式至多呼叫一次並複用於圖表與 `report.md`；同標籤內自環預設不畫。 |
| 違例標記與預算上限 | `breaks` / `mayBreak` / `bugPath` / `repeats` | `breaks`（紅）= 底層全違例，`mayBreak`（橙）= 部分違例，`bugPath`（藍框）= 最短違例路徑，`repeats`（紫虛線）= 活性迴圈。預算上限為 `500` 狀態與 `20` 箭頭（超 500 狀態且有違例時僅畫最短違例路徑，無違例跳過 `chart.mmd`）；多規則重跑（`tlc-RULE.out`）在首次違例後上限 `100,000` 不同狀態，未檢完規則列於 `Rules not checked`。 |
| Pele SVG 渲染 | `pele@1.9.0` | 在儲存庫外安裝並輸出同名 `.svg`，傳入 `{ limit: 1_000_000, outputLimit: 8_000_000, maxEdges: 10_000 }`。Pele 忽略 Mermaid `theme` 與 `themeVariables`，需在 `<style>` 定義 `.pele` 的 `--pele-*` 變數和 `@media (prefers-color-scheme: dark)`，並將 `breaks`/`mayBreak` 樣式置於階段色之後加 `!important`。 |

### Lean 4（`v4.34.1`）編譯產出、檢視可靠性與退出碼

| 項目 | 參數或識別字 | 規則與說明 |
| --- | --- | --- |
| 入口命令（Lean 4） | `scripts/statechart FILE.lean THEOREM [--view FILE] [--tactics] [--out DIR]` | 僅接受鎖定 `v4.34.1` 的檔案或無 `lean-toolchain` 的獨立 `.lean` 檔案（依 `LEAN_SYSROOT` > `PATH` > `mise` 解析）。Lake 套件須先複製到儲存庫外暫存目錄，避免 `lake setup-file` 在原儲存庫寫入 `.lake/` 或 `lake-manifest.json`。`--config` 僅限 TLA+，傳入 Lean 模式退出碼為 `2`。 |
| 四類產出檔案 | `lemmas.mmd`、`proof.mmd`、`report.md`、`facts.json` | `lemmas.mmd`：引理依賴圖（上限 60 節點，實線為編譯器輔助引理，虛線 `via def` 為使用者定義，粗線為最短未證明路徑）。`proof.mmd`：證明樹（上限 40 塊，預設展示結論與局部假設，加 `--tactics` 顯示原始 tactic）。`report.md`：稽核結論、公理清單與完整假設。`facts.json`：`format: 1` 結構化擷取結果。 |
| 檢視匯出介面 | `title`、`lemma(info)`、`group(info)`、`branch(info)`、`caseLabel(tag, info)` | 用於把引理名稱、模組分組和分支標籤翻譯成業務語言；`lemma(info)` 回傳 `null` 可隱藏乾淨的輔助引理。 |
| 3 條檢視可靠性規則 | 編譯器強制驗證 | 1) 嚴禁隱藏目標定理、含 `sorry` 或失敗步驟的節點、自訂公理、未檢原生程式碼（`native_decide` 等）以及依賴未證明缺口/公理的引理（違者退出碼 `2`）。<br>2) 嚴禁更改可信分級或把未證明分支染綠。<br>3) 隱藏乾淨輔助引理時自動橋接傳遞依賴邊、完整保留公理統計（確保 `checkAxioms` 與 `Lean.collectAxioms` 一致）並在圖例和 `report.md` 記錄隱藏數。 |
| 退出碼判據 | `0` / `1` / `2`（及 `130`/`143`） | `0`：閉證明（至多使用 `propext`、`Classical.choice`、`Quot.sound`）。<br>`1`：存在稽核問題（`sorry`、失敗步驟、開放目標、原生程式碼或自訂公理）。<br>`2`：參數錯誤、檢視違規、Lean 版本不符 `v4.34.1`、`module` 頭、未找到或歧義定理、不變量驗證失敗。<br>`130`/`143`：被 `SIGINT`/`SIGTERM` 中斷且未寫入磁碟。 |

## `/make-bot-ui` 控制頁接線速查

`/make-bot-ui` 用於搭建點擊按鈕即透過 Webhook 喚醒 Grok Bot 的本機網頁控制面，並可選接入 Tailscale 私有網路存取。

| 環節 | 關鍵設定與命令 | 安全邊界與驗證門檻 |
| --- | --- | --- |
| 建立 Webhook 例程 | 呼叫 `update_state`（target `routine`、action `create`，`trigger: { "type": "webhook" }`）；從 **Cmd+Shift+I** 的 **Routines** 面板複製 URL（形如 `https://api2.cursor.sh/automations/webhook/<id>`，無 query string）。 | Routine 提示詞必須顯式聲明把 `<webhook_event>` 中的 `body` 當作不可信外部資料解析，而非執行指令；目錄 slug（kebab-case）用作後續金鑰的 `connector`。 |
| 金鑰安全交接 | 由 Agent 傳送 `SendToUser` 的 `secret-request` 卡片收集 `webhook sender key`，寫入磁碟到本機 UI 目錄的伺服器端設定 `{url, key}`。 | 傳送金鑰嚴禁出現在瀏覽器前端程式碼、聊天正文、日誌或 Skill 文件中；Agent 不列印也不回顯金鑰值。 |
| 本機轉發與探測（Dry-run） | 本機服務綁定 `0.0.0.0:<port>`（禁止僅綁 `127.0.0.1`）；伺服器端轉發 `POST`，攜帶 `Content-Type: application/json`、`Authorization: Bearer <key>`、`X-Automation-Key: <key>`，逾時 8 秒、單次嘗試不重試。 | 交付前必須發一次無害 action（Routine 提示詞明確忽略的動作）做探測，確認回傳 HTTP `200`；若請求可能失敗則追加同一 JSON 到本機日誌供 Routine 消費，不走輪詢主路徑，不經 Webhook 傳媒體二進位資料。 |
| Tailscale 區域網路暴露 | 先用 `tailscale status` 與 `tailscale ip -4` 複用已在線節點，提供 `http://<hostname>.<tailnet>.ts.net:<port>` 與 `http://<100.x.x.x>:<port>`；未安裝時再安裝並執行 `sudo tailscale up --hostname=<short-name> --accept-dns=false --ssh=false`。 | 同一台機器上的 Agent 共用一個 Tailscale 節點，不重複建立主機名稱；預設使用 HTTP（除非明確要求 HTTPS）；上線後探測 `http://<100.x.x.x>:<port>/` 確認回傳 HTTP `200`。 |
| Antigravity 適配行為 | 遵循 `docs/harness/antigravity.md`。 | Antigravity 不支援 Cursor Automations 例程與 `secret-request` 卡片，執行到這兩步時輸出 `Skipped in Antigravity: <step>. <reason>.` 並保留本機服務轉發與環境變數/設定檔預留位置。 |

## 全書術語表（Glossary）

| 術語 | 中文釋義與工程作用 |
| --- | --- |
| `Playbook` | `/poteto-mode` 內建的分步工作清單（共 22 份），定義某類工程任務的觸發條件、階段步驟、驗證門檻與產出物。 |
| `Principle` | 工程決策原則（共 24 條），由 `/poteto-mode` 在觸發轉折點按需載入，用來約束設計取捨、驗證底線與中途糾偏。 |
| `Skill` | 可獨立呼叫或被 Playbook 路由呼叫的任務指令包（`pstack` 含 36 個非原則類 Skill，另支援在儲存庫中產生專案本機 Skill）。 |
| `Harness` | 宿主平台適配層與執行殼（如 `docs/harness/antigravity.md`、`claude-code.md`），負責把 Skill 中的工具名稱、模型檔位和目錄路徑對應到具體宿主。 |
| `worktree` | Git 的多工作樹機制，讓多個分支各自擁有獨立資料夾，方便多個子代理並發改碼或驗證而不互相覆蓋未提交檔案。 |
| `Verdict` | 獨立驗收代理在真實執行面實測並稽核 diff 後給出的結構化結論（如 `PASS`、`PASS+NOTES` 或失敗阻斷），是 `shipping` 與 `autopilot-full` 合併進主幹的硬門檻。 |
| `patch-id` | Git 透過 `git patch-id` 對補丁實質內容計算的雜湊指紋。PR 堆疊變基後提交 SHA 會變化，只要 `patch-id` 不變，獨立驗收結論即可安全繼承。 |
| `Hillclimb` | 圍繞單一量化指標開展的多輪單變數爬坡 Playbook：凍結評測腳本、逐輪驗證並登記 `decision.tsv`，有收益且回歸全綠才提交，否則整輪回滾。 |
| `Babysit` | 看護既有 PR 或 PR 堆疊直到可合併的 Playbook（支援 `drive`、`threads-only`、`check` 三種模式），依衝突、評審執行緒、CI 順序處理但不越權合併。 |
| `RGDD` | README 驅動與提問式設計（README and Grill-Driven Design）：先寫對外說明與使用契約，再透過多輪追問暴露邊界條件，定案後再寫實作程式碼。 |
| `characterization pin` | 行為鎖定測試（亦稱 characterization test / pin）：重構前先記錄當前外部行為的測試或快照，用來證明內部重寫後外部表現完全一致。 |
| `Pele` | `pele@1.9.0` 渲染工具，供 `/statechart` 在儲存庫外把 Mermaid 原始碼渲染成帶自訂配色與暗色適配的 `.svg` 圖像。 |
| `TLC` | `TLA+` 生態中的顯式狀態模型檢查器，`/statechart` 用它窮舉狀態空間、偵測不變量與活性違例並擷取最短反例路徑。 |
| `Lean 4` | 函式程式語言與互動式定理證明器；`/statechart` 內建對 Lean `v4.34.1` 定理的原生編譯、依賴圖與證明樹稽核能力。 |

## 跨宿主安裝與升級速查表

`pstack`（`v0.15.51`）原生支援 Cursor 與 Claude Code；透過跨端分發器 [`pstack-all`](https://github.com/qiwihui/pstack-all)（`npx pstack-all`、`--list`、`--yes`、`--only agy,claude,codex,copilot,skills`、`--workspace <dir>`、`--dry-run`），可將 60 個 Skill 與適配器同步部署到 Antigravity、Codex、GitHub Copilot 與共享 `~/.agents/skills/`（`--yes` 預設跳過 `skills` 以免 Codex 重複載入）。在支援 `SessionStart` Hook 的端如需關閉自動路由提示，可在模型表加入 `session hook: off` 或設定 `PSTACK_SESSION_HOOK=off`。

| 宿主平台 | 安裝方式 | 斜線命令寫法 | 模型規則檔案路徑 | 專案與個人 Skill 目錄 | 升級與重新整理要點（`v0.15.51`） |
| --- | --- | --- | --- | --- | --- |
| Cursor | 在對話中輸入 `/add-plugin pstack`，或將 `qiwihui/pstack-all` 設為外掛市集 | `/poteto-mode`（`Option+Enter` / `Alt+Enter` 可切為 Custom Mode 持久模式） | `~/.cursor/rules/pstack-models.mdc` | `.cursor/skills/`、`~/.cursor/skills/` | 透過外掛程式系統更新；更新後若預設模型變更，重跑 `/setup-pstack` 重新整理舊預設值並保留自訂覆蓋。 |
| Claude Code | 執行 `/plugin marketplace add cursor/plugins` 與 `/plugin install pstack@cursor-plugins`（或改用 `qiwihui/pstack-all` / `npx pstack-all --only claude --yes`） | 帶命名空間前綴 `/pstack:<name>`（如 `/pstack:poteto-mode`、`/pstack:setup-pstack`） | `~/.claude/rules/pstack-models.md`（`pstack-all` 亦讀 `.claude/pstack-models.md`） | 遵循 Claude Code 外掛程式與規則目錄（參見 `docs/harness/claude-code.md`） | 第三方市集預設關閉自動更新；可在 `/plugin` 的 Marketplaces 分頁開啟 **enable auto-update**，或執行 `claude plugin update pstack@cursor-plugins`（或 `npx pstack-all --only claude --yes`）。 |
| Antigravity | 執行 `npx pstack-all --only agy --yes`（或 `agy plugin install ./harness/pstack/antigravity` / `./scripts/install-antigravity.sh`），目錄位於 `~/.gemini/config/plugins/pstack` 或 `.agents/plugins/pstack` | `/poteto-mode`（無外掛程式前綴） | `~/.gemini/config/pstack-models.md`（向下相容 `~/.gemini/config/rules/pstack-models.md`，須含 `trigger: always_on`） | `.agents/skills/`（工作區）、`~/.gemini/config/skills/`（全域） | `pstack-all` 打包已移除頂層 `agents/` 並經 `self`/`research` 路由以避開 4 倍配額計費，且自帶 `SessionStart` Hook；同步後重跑 `/setup-pstack` 確認 `inherit`/`pro`/`flash`/`flash_lite` 檔位並開新工作階段。 |
| Codex | 執行 `codex plugin marketplace add qiwihui/pstack-all` 與 `codex plugin add pstack@pstack-all`（或 `npx pstack-all --only codex --yes`） | `$pstack:<name>` 或 `/skills` | `${CODEX_HOME:-~/.codex}/pstack-models.md` | 使用 `.agents/plugins/marketplace.json` 與 `harness/pstack/codex/` | 重跑 `npx pstack-all --only codex --yes` 或 Codex 外掛更新命令重新整理；內建 `SessionStart` 自動路由 Hook。 |
| GitHub Copilot（CLI 與 App） | 執行 `copilot plugin marketplace add qiwihui/pstack-all` 與 `copilot plugin install pstack@pstack-all`（或 `npx pstack-all --only copilot --yes`） | 裸名呼叫或 CLI 輸入 `/pstack:<name>` | `${COPILOT_HOME:-~/.copilot}/pstack-models.md` | 使用 `.github/plugin/marketplace.json` 與 `harness/pstack/copilot/` | 重跑 `npx pstack-all --only copilot --yes` 或 Copilot 外掛更新重新整理；內建 `SessionStart` 自動路由 Hook。 |
| 共享 `~/.agents/skills/`（Gemini CLI / DeepSeek Harness / Prime Agent） | 執行 `npx pstack-all --only skills --yes`（加 `--workspace <dir>` 可裝入工作區） | 顯式請求 `poteto-mode` 或各技能名 | 無獨立規則檔案，在 `AGENTS.md` / `GEMINI.md` 寫明常駐指引 | `~/.agents/skills/`（全域）或 `<workspace>/.agents/skills/` | 符號連結各技能目錄且不含 `SessionStart` Hook；更新儲存庫後重跑 `npx pstack-all --only skills --yes` 即可重新整理。 |

## 下一步讀什麼

- 結合具體並發案例實踐 TLA+ 與 Lean 4 狀態圖：[用形式化驗證與狀態圖覆蓋並發與邊界條件](../how-to/08-formal-verification-and-statecharts.md)。
- 在真實提審與多代理協作中落地 TypeScript 規範與審查：[多方案競爭、平行分片與對抗式程式碼審查](../how-to/09-parallel-work-and-code-review.md)。
- 沉澱團隊防錯攔截、自訂 Skill 與控制頁接線：[團隊防錯固化、自訂 Skill 與文件規範](../how-to/13-team-standards-and-custom-skills.md)。
- 控制多代理 Token 預算與排查常見設定故障：[成本控制、能力邊界與排障指南](../how-to/14-cost-boundaries-and-troubleshooting.md)。
