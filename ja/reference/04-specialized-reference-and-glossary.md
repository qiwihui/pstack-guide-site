---
title: "専門リファレンス・クロスホスト設定・用語集"
lang: "ja"
version: "pstack v0.15.51"
part: "第4部 · 全量リファレンスと用語集"
chapter: "23"
canonical_html: "https://pstack.qiwihui.com/ja/reference/04-specialized-reference-and-glossary.html"
markdown_url: "https://pstack.qiwihui.com/ja/reference/04-specialized-reference-and-glossary.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/ja/llms.txt"
---

# 専門リファレンス・クロスホスト設定・用語集

このページでは、参照頻度の高い5つのリファレンスをまとめています。`/typescript-best-practices` の16の TypeScript エンジニアリングルール、`/statechart` の TLA+・Pele・Lean 4 のフラグと終了コード、`/make-bot-ui` の Webhook と Tailscale 配線、ハンドブック用語集、そして `pstack-all` を含む Cursor・Claude Code・Antigravity・Codex・GitHub Copilot・共有 `~/.agents/skills/` 向けのクロスホスト導入・アップグレード一覧表です。

## 16の TypeScript エンジニアリングルール

`/typescript-best-practices` はすべての `.ts` および `.tsx` ファイルに適用されます。まず `principle-type-system-discipline` と `principle-boundary-discipline` を適用し、次にこれら16のルールに照らしてコードをチェックする必要があります。

| ルール | コア要件 | 避けるべき書き方 | 推奨される書き方 |
| --- | --- | --- | --- |
| 1. 判別共用体（Discriminated unions） | 不可能な状態が存在できないよう、リテラルタグ（`kind` など）で排他的な状態をモデリングします。 | `type View = { loading: boolean; data?: T; error?: string }` | `type View = { kind: "loading" } \| { kind: "ready"; data: T } \| { kind: "error"; message: string }` |
| 2. ブランド型（Branded types） | 異なるプリミティブを `& { readonly __brand: "X" }` でブランド化し、検証を行う型ガード経由でのみ生成します。 | `cancelOrder(userId: string, orderId: string)` または `raw as OrderId` | `type OrderId = string & { readonly __brand: "OrderId" }` + `isOrderId(raw)` |
| 3. 構成的モデリング | 実行時に繰り返しガードするのではなく、不正な値を構築できない形の型を設計します。 | `items: T[]` に対して `if (items.length === 0) throw` を繰り返す | 非空には `[T, ...T[]]`、ペアには `[T, T][]`、期間には `start` と `durationMs` |
| 4. 最も単純な全域型（Total type） | すべての操作が全域に保たれる間（空配列の合計が `0` になるなど）は `T[]` のままにし、緩い型のせいで `!`、キャスト、到達不能な `throw` が必要になる場合にのみ `NonEmpty<T>` へ強めます。 | 空配列をきれいに扱える関数にまで `NonEmpty<T>` を要求する | `sum(items: number[])` はそのまま保ち、`firstItem(items: NonEmpty<T>)` のみ厳格化する |
| 5. `any` より `unknown` | すべての外部入力（API、JSON、ファイル、環境変数、DB の行）は入口で `unknown` として型付けします。 | `function handleWebhook(payload: any)` | `function handleWebhook(payload: unknown)` |
| 6. 手書きガードよりスキーマ | 手書きの型ガードを書く前に、リポジトリのランタイムスキーマライブラリ（`zod` など）を使い `z.infer` で型を推論します。 | 手書きのプロパティ検査と、別個に重複させた `interface` | `const OrderSchema = z.object(...)` + `type Order = z.infer<typeof OrderSchema>` |
| 7. `as` キャスト禁止 | 未検証の `as` キャストはすべて実行時クラッシュの予備軍です。キャストは実際の検証の後でのみ行います。 | `const order = payload as WebhookOrder` | `const order = WebhookSchema.parse(payload)` |
| 8. 絞り込みの優先順位 | 厳格な順序で絞り込みます：`switch`/`if` の判別子 > `in` > `typeof`/`instanceof` > ユーザー定義型ガード > 検証済み `as`。 | `switch (view.kind)` で既に絞り込まれているのに `as ReadyView` と書く | 判別子チェック、`in`、または `typeof`/`instanceof` で自動的に絞り込む |
| 9. 型ガード | カスタムガードは `isX` または `hasX` と命名し、主張するすべてのプロパティを検証します。嘘をつくガードは `as` より危険です。 | `function isOrder(x: unknown): x is Order { return !!x; }` | `function isOrderId(x: string): x is OrderId { return /^ord_[a-z0-9]{8,}$/.test(x); }` |
| 10. 網羅性チェック | `switch` の `default` 節に `const _exhaustive: never = x;` を置き、新しいバリアント追加時に即座にコンパイルエラーになるようにします。 | `default` を省略する、または空文字列のフォールバックを返す | `default: { const _exhaustive: never = view; return _exhaustive; }` |
| 11. `as` より `satisfies` | 設定オブジェクトには `satisfies` を使い、正確なリテラル型を保ったまま形状を検証します。 | `const routes = { login: { method: "POST" } } as RouteConfig` | `const routes = { login: { method: "POST" } } satisfies RouteConfig` |
| 12. 境界での検証 | `Record<string, unknown>` は境界パーサーで止め、純粋なコアロジック内部では名前付きドメイン型を信頼します。 | ビジネス関数の奥深くまで `Record<string, unknown>` を引き回し null チェックを繰り返す | 境界で1回だけドメイン型へパースし、コアロジックはフレームワーク非依存に保つ |
| 13. スキーマ由来の型 | 重複した `interface` を宣言する前に、`Pick`、`Omit`、`Parameters`、`ReturnType`、`Awaited`、`typeof` で型を導出します。 | 生成された型や関数の戻り値からフィールドをコピーして新しい `interface` を作る | `type OrderPreview = Pick<Order, "id" \| "total">` |
| 14. オブジェクト引数 | 位置引数を取り違えやすい場合はオプションオブジェクトを渡します。ホットループ（フレーム描画、トークナイザ、パーサ）でのみ省略します。 | `sendNotice("ord_1001", true, false)` | `sendNotice({ orderId, sendSms: true, silent: false })` |
| 15. 実環境に近いテスト | フレームワークのテストプリミティブとリークチェックを使ってローカルの実実装を動かし、UI は実行中ビルドで検証し、ローカルで動かせない外部サービスのみモックします。 | `vi.mock("./orderStore", () => ({ saveOrder: vi.fn() }))` | インメモリまたは一時的なローカルストアを使い、実際の書き込み・読み込み・クリーンアップをテストする |
| 16. 構造化テレメトリ | `console.log` は絶対に出荷せず、直接検索できるようにビジネス ID を含む構造化ロガーイベントを出力します。 | `console.log("payment failed", rawId)` | `logger.error({ orderId, reason: err.message }, "payment_failed")` |

## `/statechart` パラメータ・Pele・Lean 4 クイックリファレンス

`/statechart` は `<skill dir>/scripts/statechart` を通じて `TLA+`（`TLC` 経由）と `Lean 4`（`v4.34.1`）の両方をサポートします（Node 22.18〜22.x または 23.6+、Bun 1.1.5+、または Deno 2.0+ が必要です。`--out DIR` は新規または空のディレクトリでなければならず、リポジトリ外のスクラッチフォルダに配置する必要があります）。

### TLA+ ビュー API、バジェット、Pele レンダリング

| 項目 | フラグまたは API | ルールと主な制限 |
| --- | --- | --- |
| エントリコマンド（TLA+） | `scripts/statechart SPEC.tla [--config FILE] [--view FILE] [--out DIR]` | 初回実行時に `mise` 経由で TLC と Java をインストールします（ネットワーク必須）。`--tactics` は Lean 専用であり、`.tla` 入力では終了コード `2` で終了します。 |
| `state(v)` チャート形状 | 文字列 / 配列 / オブジェクト | 文字列を返すとフラットなチャート、配列（`v.main.split(".")` など）は入れ子の親状態、オブジェクト（`{ Review, Payout }` など）は並列リージョンを描画します。`vars` 内のシーケンスは `1` 始まり、集合は配列です。 |
| `group(vars)` と色 | `group(vars)`, `colors`, `title` | `colors` はフェーズ名を `blue`、`orange`、`purple`、`yellow`、`teal`、`tan`、または `pink` にマップします。背後にあるモデル状態が複数グループにまたがる場合、チャート状態には色が付きません。 |
| `step(action, from, to)` | 業務ラベルまたは `null` | `Next` は名前付きアクションの選言として書き、誤ったデッドロックエラーを避けるため有効な終了状態に `Done`（`UNCHANGED vars`）の自己ループを追加します。同じラベルを返すと矢印が統合され、並列チャートでは自動生成される `[when ...]` ラベルを上書きしないよう他リージョン用の角括弧を手書きしないでください。`null` を返す場合は4つのルールに従います：すべての状態を到達可能に保つこと、モデルが遷移できる箇所には少なくとも1本の発信エッジを残すこと、ある矢印のステップはすべて隠すかすべて残すかのどちらかにすること、隠したステップをハンドオフに記載すること。 |
| 純粋性と自己ループ | `state()`, `group()`, `step()` | 入力引数のみに依存しなければなりません。モデル状態またはステップごとに最大1回呼び出され、チャートと `report.md` 全体で再利用されます。同一ラベルの自己ループはデフォルトで省略されます。 |
| マークと状態バジェット | `breaks`, `mayBreak`, `bugPath`, `repeats` | `breaks`（赤）= 背後の全状態が失敗、`mayBreak`（橙）= 一部のみ失敗、`bugPath`（青枠）= 最短違反パス、`repeats`（紫破線）= 活性ループ。バジェットは `500` 状態・`20` 矢印です（500状態超では失敗時は最短バグパスのみ描画、正常時は `chart.mmd` をスキップ）。マルチルール再実行（`tlc-RULE.out`）は初回違反後の個別状態を `100,000` で打ち切り、スキップされたルールは `Rules not checked` に出力されます。 |
| Pele SVG レンダリング | `pele@1.9.0` | リポジトリ外にインストールし、`{ limit: 1_000_000, outputLimit: 8_000_000, maxEdges: 10_000 }` で同階層の `.svg` を出力します。Pele は Mermaid の `theme` と `themeVariables` を無視するため、`<style>` 内の `.pele` および `@media (prefers-color-scheme: dark)` 配下で `--pele-*` 変数を定義し、`breaks`/`mayBreak` のルールはステージ色の後に `!important` 付きで配置します。 |

### Lean 4（`v4.34.1`）の出力、ビューの健全性、終了コード

| 項目 | フラグまたは識別子 | ルールと詳細 |
| --- | --- | --- |
| エントリコマンド（Lean 4） | `scripts/statechart FILE.lean THEOREM [--view FILE] [--tactics] [--out DIR]` | Lean `v4.34.1` に固定された `.lean` ファイル、または `lean-toolchain` のないスタンドアロンファイルを受け付けます（`LEAN_SYSROOT`、`PATH`、固定版 `mise` の順に解決）。`lake setup-file` がリポジトリ内に `.lake/` や `lake-manifest.json` を書き込まないよう、まず Lake パッケージを外部の一時フォルダへコピーしてください。`--config` は TLA+ 専用であり、`.lean` 入力では終了コード `2` で終了します。 |
| 4つの出力ファイル | `lemmas.mmd`, `proof.mmd`, `report.md`, `facts.json` | `lemmas.mmd`：依存関係グラフ（上限60ノード。コンパイラ補助は実線、ユーザー定義は `via def` 付きの点線、最短の未証明パスは太線）。`proof.mmd`：証明木（上限40ブロック。デフォルトは主張とローカル仮定、`--tactics` で生のタクティク）。`report.md`：監査判定、公理、全仮定。`facts.json`：`format: 1` の構造化抽出データ。 |
| ビューモジュールのエクスポート | `title`, `lemma(info)`, `group(info)`, `branch(info)`, `caseLabel(tag, info)` | 補題名、モジュールグループ、ケースタグを平易な言葉に変換します。`lemma(info)` から `null` を返すと、クリーンな補助補題を非表示にできます。 |
| 3つのビュー健全性ルール | コンパイラによる強制 | 1) ターゲット定理、すべての `sorry` または失敗ステップ、カスタム公理、未検証ネイティブコード（`native_decide`）、および未証明のギャップや公理に依存する補題は決して隠してはなりません（違反すると終了コード `2`）。<br>2) 信頼クラスを改変したり、未証明のブランチを緑色に着色したりしてはなりません。<br>3) クリーンな補助補題を隠す場合は推移的エッジを橋渡しし、`checkAxioms` が `Lean.collectAxioms` と一致するようすべての公理を保持し、非表示件数を凡例と `report.md` に記録します。 |
| 終了コード | `0`, `1`, `2`（および `130`/`143`） | `0`：最大でも `propext`、`Classical.choice`、`Quot.sound` のみを使った閉じた証明。<br>`1`：監査上の検出事項（`sorry`、失敗ステップ、未解決ゴール、ネイティブ計算、またはカスタム公理）。<br>`2`：不正な引数、ビュー健全性違反、非対応の Lean バージョン固定、`module` ヘッダ付きファイル、存在しないまたは曖昧な定理、あるいは不変条件チェック失敗。<br>`130`/`143`：`SIGINT`/`SIGTERM` による中断（ファイル出力なし）。 |

## `/make-bot-ui` コントロールページ配線クイックリファレンス

`/make-bot-ui` は、Webhook 経由で Grok Bot を起動するボタンを備えたローカル Web UI を構築し、オプションで Tailscale 経由のプライベートアクセスにも対応します。

| ステージ | 主な設定とコマンド | セキュリティ境界とドライラン確認 |
| --- | --- | --- |
| Webhook ルーチン設定 | `update_state`（対象 `routine`、アクション `create`、`trigger: { "type": "webhook" }`）を呼び出します。**Cmd+Shift+I** の **Routines** パネルから URL（`https://api2.cursor.sh/automations/webhook/<id>`、クエリ文字列なし）をコピーします。 | ルーチンプロンプトでは `<webhook_event>` の `body` を指示ではなく厳密に信頼できない外部データとして扱う必要があります。シークレットの `connector` にはケバブケースのルーチンスラッグを使用します。 |
| 送信者キーの受け渡し | `SendToUser` の `secret-request` カードを送信して `webhook sender key` を受け取り、`{url, key}` をローカル UI サーバーの設定ディレクトリに保存します。 | ブラウザコード、チャットメッセージ、ログ、または Skill ファイルに送信者キーを絶対に入れないでください。シークレットの値を出力・エコーしてはいけません。 |
| ローカルプロキシとドライラン検証 | ローカルサーバーを `0.0.0.0:<port>` にバインドします（`127.0.0.1` にはしません）。`Content-Type: application/json`、`Authorization: Bearer <key>`、`X-Automation-Key: <key>`、タイムアウト 8 秒、リトライなしで単一の `POST` を転送します。 | 本番公開前に、無視される無害なアクションペイロードで1回だけ疎通確認を行い HTTP `200` を確認します。配信が失敗し得る場合は、プライマリ転送としてポーリングするのではなくルーチンが吸い上げるローカルログへ JSON を追記し、Webhook でメディアバイトを送らないでください。 |
| Tailscale 公開 | `tailscale status` と `tailscale ip -4` を実行してオンラインノードを再利用し、`http://<hostname>.<tailnet>.ts.net:<port>` と `http://<100.x.x.x>:<port>` を共有します。Tailscale が未導入の場合のみ `sudo tailscale up --hostname=<short-name> --accept-dns=false --ssh=false` を導入・実行します。 | 1台のマシン上のエージェントは単一の Tailscale ノードを共有します。2つ目のホスト名を作成しないでください。HTTPS が要求されない限り HTTP を使用し、`http://<100.x.x.x>:<port>/` で HTTP `200` を確認します。 |
| Antigravity アダプタ動作 | `docs/harness/antigravity.md` に従います。 | Antigravity には Cursor Automations のルーチンや `secret-request` カードがありません。エージェントは該当ステップで `Skipped in Antigravity: <step>. <reason>.` を出力し、ローカルサーバーの転送先には設定プレースホルダを残します。 |

## ハンドブック用語集

| 用語 | 平易な定義とエンジニアリング上の役割 |
| --- | --- |
| `Playbook` | `/poteto-mode` に組み込まれた22個のステップごとのチェックリストの1つです。ある種のエンジニアリングタスクに対するトリガー、ステージ、検証ゲート、成果物を定義します。 |
| `Principle` | 重要な分岐点で `/poteto-mode` が遅延読み込みする24個のエンジニアリング判断ルールの1つです。設計のトレードオフ、検証基準、実行中の軌道修正を統制します。 |
| `Skill` | 直接または Playbook のルーティング経由で呼び出されるオンデマンドの指示パッケージです（`pstack` には非原則 Skill が36個同梱されており、プロジェクト固有の Skill も生成できます）。 |
| `Harness` | Cursor のツール名、モデルティア、ファイルパスを別のホストプラットフォームへマッピングするホストアダプタ層（`docs/harness/antigravity.md` や `claude-code.md` など）です。 |
| `worktree` | 各ブランチに専用のフォルダを与える Git のマルチワーキングツリー機能です。並行サブエージェントが未コミットファイルで衝突することなく編集・検証できるようになります。 |
| `Verdict` | 実機テストと差分監査の後に独立した検証エージェントが発行する構造化された受入判定（`PASS`、`PASS+NOTES`、または blocked）です。`shipping` または `autopilot-full` が main へマージする前に必須となります。 |
| `patch-id` | `git patch-id` が計算するコンテンツの指紋です。PR スタックをリベースするとコミット SHA は変わりますが、`patch-id` が不変であれば PR は以前の独立した Verdict を安全に引き継げます。 |
| `Hillclimb` | 多段階・単一変数の最適化 Playbook です。ベンチマークを固定し、仮説を `decision.tsv` に記録し、回帰テストを通過した改善だけをコミットし、それ以外はすべてリバートします。 |
| `Babysit` | オーナーの代わりにマージや force-push を行うことなく、コンフリクト、レビュースレッド、CI を順に処理する PR 監視 Playbook（`drive`、`threads-only`、`check` モード）です。 |
| `RGDD` | README and Grill-Driven Design（README・徹底質問駆動設計）です。まず利用契約と README を書き、敵対的な質問でエッジケースを洗い出してから設計を確定させてコーディングに入ります。 |
| `characterization pin` | 内部の再構成後も外部の振る舞いが同一であることを証明するため、リファクタリング前に書いておく振る舞い固定用のテストやスナップショットです。 |
| `Pele` | Mermaid の出力をダークモード対応のスタイル付き `.svg` 図に変換するため、`/statechart` がリポジトリ外で使用する `pele@1.9.0` レンダリングツールです。 |
| `TLC` | `TLA+` 用の明示的状態モデル検査器です。`/statechart` が状態空間を探索し、不変条件や活性プロパティを検査し、最短の反例パスを抽出するために使用します。 |
| `Lean 4` | 関数型プログラミング言語であり対話的定理証明支援系です。`/statechart` は Lean `v4.34.1` の定理をネイティブにエラボレートし、補題グラフ、証明木、監査レポートを生成します。 |

## クロスホスト導入・アップグレードリファレンス

`pstack`（`v0.15.51`）は Cursor と Claude Code をネイティブにサポートします。さらに [`pstack-all`](https://github.com/qiwihui/pstack-all)（`npx pstack-all`、`--list`、`--yes`、`--only agy,claude,codex,copilot,skills`、`--workspace <dir>`、`--dry-run`）を使うことで、60個のスキルとハーネスアダプターを Antigravity、Codex、GitHub Copilot、および共有 `~/.agents/skills/` へも配備できます（Codex が各スキルを二重に読み込むのを防ぐため、`--yes` はデフォルトで `skills` を除外します）。検証済みのモデル上書きを維持したまま `SessionStart` の自動ルーティング注入だけを無効にするには、モデル表に `session hook: off` を追記するか `PSTACK_SESSION_HOOK=off` を設定してください。

| ホストプラットフォーム | インストール | スラッシュコマンド形式 | モデルルールファイルパス | プロジェクトおよび個人用スキルディレクトリ | アップグレードと更新時の注意（`v0.15.51`） |
| --- | --- | --- | --- | --- | --- |
| Cursor | チャットで `/add-plugin pstack` を実行するか、`qiwihui/pstack-all` をプラグインマーケットプレイスとして追加 | `/poteto-mode`（`Option+Enter` または `Alt+Enter` で永続的な Custom Mode を有効化） | `~/.cursor/rules/pstack-models.mdc` | `.cursor/skills/`、`~/.cursor/skills/` | プラグインマネージャから更新します。デフォルトのモデル割り当てが変わった場合は、カスタム上書きを保持しつつ古いデフォルトを更新するため `/setup-pstack` を再実行してください。 |
| Claude Code | `/plugin marketplace add cursor/plugins` と `/plugin install pstack@cursor-plugins` を実行（または `qiwihui/pstack-all` / `npx pstack-all --only claude --yes` を利用） | 名前空間付きの `/pstack:<name>`（`/pstack:poteto-mode`、`/pstack:setup-pstack` など） | `~/.claude/rules/pstack-models.md`（`pstack-all` は `.claude/pstack-models.md` も読み込み） | Claude Code のプラグインおよびルールパスに従う（`docs/harness/claude-code.md` 参照） | サードパーティのマーケットプレイスでは自動更新がデフォルトでオフです。`/plugin` を開き、**Marketplaces** 配下で **enable auto-update** を選択するか、`claude plugin update pstack@cursor-plugins`（または `npx pstack-all --only claude --yes`）を実行してください。 |
| Antigravity | `npx pstack-all --only agy --yes`（または `agy plugin install ./harness/pstack/antigravity` / `./scripts/install-antigravity.sh`）を実行。`~/.gemini/config/plugins/pstack` または `.agents/plugins/pstack` に配置 | `/poteto-mode`（プラグイン接頭辞なし） | `~/.gemini/config/pstack-models.md`（`~/.gemini/config/rules/pstack-models.md` へフォールバック、`trigger: always_on` が必須） | `.agents/skills/`（ワークスペース）、`~/.gemini/config/skills/`（グローバル） | `pstack-all` バンドルは4倍のカスタムエージェント課金を避けるため最上位 `agents/` を除外して `self` と `research` 経由でルーティングし、`SessionStart` Hook を同梱します。同期後は `/setup-pstack` を再実行して `inherit`/`pro`/`flash`/`flash_lite` を確認し、新しいセッションを開始してください。 |
| Codex | `codex plugin marketplace add qiwihui/pstack-all` と `codex plugin add pstack@pstack-all`（または `npx pstack-all --only codex --yes`）を実行 | `$pstack:<name>` または `/skills` | `${CODEX_HOME:-~/.codex}/pstack-models.md` | `.agents/plugins/marketplace.json` と `harness/pstack/codex/` を使用 | `npx pstack-all --only codex --yes` または Codex のプラグイン更新コマンドで更新します。`SessionStart` ルーティング Hook を同梱します。 |
| GitHub Copilot（CLI および App） | `copilot plugin marketplace add qiwihui/pstack-all` と `copilot plugin install pstack@pstack-all`（または `npx pstack-all --only copilot --yes`）を実行 | スキル名単体、または CLI で `/pstack:<name>` | `${COPILOT_HOME:-~/.copilot}/pstack-models.md` | `.github/plugin/marketplace.json` と `harness/pstack/copilot/` を使用 | `npx pstack-all --only copilot --yes` または Copilot のプラグイン更新で更新します。`SessionStart` ルーティング Hook を同梱します。 |
| 共有 `~/.agents/skills/`（Gemini CLI / DeepSeek Harness / Prime Agent） | `npx pstack-all --only skills --yes` を実行（リポジトリローカル導入は `--workspace <dir>` を追加） | `poteto-mode` または個別スキル名を明示的に呼び出し | 独立したルールファイルなし。`AGENTS.md` または `GEMINI.md` に常駐指示を記載 | `~/.agents/skills/`（グローバル）または `<workspace>/.agents/skills/` | 各スキルディレクトリをシンボリックリンクし、`SessionStart` Hook は持ちません。リポジトリ更新後に `npx pstack-all --only skills --yes` を再実行して更新します。 |

## 次のステップ

- 実際の並行性やステートマシンの問題に TLA+ と Lean 4 のステートチャートを適用する：[形式検証とステートチャート](../how-to/08-formal-verification-and-statecharts.md)。
- TypeScript ルールとマルチモデルレビュー・並行作業を組み合わせる：[並行作業とコードレビュー](../how-to/09-parallel-work-and-code-review.md)。
- チーム標準の組み込み、カスタム Skill の作成、ボットダッシュボードの配線を行う：[チーム標準とカスタムスキル](../how-to/13-team-standards-and-custom-skills.md)。
- トークン予算の管理、ホスト境界、セットアップのトラブルシューティングを行う：[コスト、境界、トラブルシューティング](../how-to/14-cost-boundaries-and-troubleshooting.md)。
