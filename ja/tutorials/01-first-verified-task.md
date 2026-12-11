---
title: "クイックスタート：導入、設定、最初の検証済みタスクの実行"
lang: "ja"
version: "pstack v0.15.51"
part: "第1部 · 導入と基本アプローチ"
chapter: "01"
canonical_html: "https://pstack.qiwihui.com/ja/tutorials/01-first-verified-task.html"
markdown_url: "https://pstack.qiwihui.com/ja/tutorials/01-first-verified-task.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/ja/llms.txt"
---

# クイックスタート：導入、設定、最初の検証済みタスクの実行

AI に初めてコードを書かせると、ファイルを少し編集しただけで作業完了と宣言してしまうことがよくあります。コンパイルが通ったことだけを確認して、実際のエンドポイントがリクエストに失敗したままになっているケースも少なくありません。`pstack` は、まずデータ構造を定義し、変更を最小限に保ち、実環境で動作を検証するというデフォルトのワークフローを強制します。このチュートリアルでは、プラグインのインストール、`/setup-pstack` によるモデルバジェットの設定、そして `/poteto-mode` を使った最初の検証済み API タスクの実行という 3 つのステップを順に進めます。

## ステップ 1：`pstack` プラグインをインストールする

ご利用のホストツールに応じたインストール手順を選択してください。Antigravity、Codex、GitHub Copilot、Gemini CLI をお使いの場合や、複数のエージェント環境に一括で導入したい場合は、依存関係なしのインストーラ [`pstack-all`](https://github.com/qiwihui/pstack-all)（Node >= 20）を利用できます。クリーンアップやターミナル・UI 操作用のツール（`/deslop`、`control-cli`、`control-ui`）もあわせて使いたい場合は、完了後にコンパニオンプラグイン `cursor-team-kit` を追加インストールできます。

- **マルチホスト一括インストール（複数エージェント環境で推奨）**：npm 上の [`pstack-all`](https://github.com/qiwihui/pstack-all) を使うと、上流の 60 個のスキルと各ホスト向けに適合された `SessionStart` 自動ルーティング Hook をまとめて導入できます。Codex がネイティブプラグインと二重にスキルを読み込むのを防ぐため、`--yes` はデフォルトで `skills`（`~/.agents/skills/`）を除外します。

```bash
npx pstack-all                  # 検出されたホストを対話形式で選択
npx pstack-all --list           # 対応ハーネスとローカル CLI の検出状況を表示
npx pstack-all --yes            # 検出された全ホスト CLI へ自動インストール
npx pstack-all --only agy --yes # Antigravity バンドルのみをインストール
```

- **Cursor**：チャット入力欄に `/add-plugin pstack` と入力し、Enter キーを押してインストールするか、`qiwihui/pstack-all` をプラグインマーケットプレイスとして登録します。
- **Claude Code**：公式マーケットプレイスから以下の手順で導入するか、[`qiwihui/pstack-all`](https://github.com/qiwihui/pstack-all)（`/plugin marketplace add qiwihui/pstack-all` と `/plugin install pstack@pstack-all`）を使って `SessionStart` 自動ルーティング Hook 付きで導入します。

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

Claude Code ではプラグインコマンドにプレフィックスが付きます。`/setup-pstack` の代わりに `/pstack:setup-pstack`、`/poteto-mode` の代わりに `/pstack:poteto-mode` と入力してください。また、Claude Code はサードパーティ製マーケットプレイスの自動更新をデフォルトで無効にしています。`/plugin` を実行して **marketplaces** タブを開き、`cursor-plugins` を選択して **enable auto-update** を有効にしてください。`claude plugin update pstack@cursor-plugins` で手動更新することもできます。

- **Antigravity**：`npx pstack-all --only agy --yes`（または `./harness/pstack/antigravity` や `./scripts/install-antigravity.sh` の直接導入）を推奨します。このバンドルは Antigravity におけるプラグインカスタムエージェントの 4 倍クォータ課金を避けるため最上位の `agents/` を除外し、組み込みの `self` と `research` 経由でサブエージェントをルーティングするとともに `SessionStart` ルーティング Hook を同梱します。プラグインディレクトリはグローバルの `~/.gemini/config/plugins/pstack` またはワークスペースの `.agents/plugins/pstack` に配置され、インストール後はプレフィックスなしで `/setup-pstack` や `/poteto-mode` を直接入力できます。
- **Codex**：`codex plugin marketplace add qiwihui/pstack-all` と `codex plugin add pstack@pstack-all`（または `npx pstack-all --only codex --yes`）を実行して導入し、セッション内では `$pstack:<name>` または `/skills` でスキルを呼び出します。
- **GitHub Copilot（CLI および App）**：`copilot plugin marketplace add qiwihui/pstack-all` と `copilot plugin install pstack@pstack-all`（または `npx pstack-all --only copilot --yes`）を実行して導入し、スキル名単体または `/pstack:<name>` で呼び出します。
- **共有 `~/.agents/skills/`（Gemini CLI、DeepSeek Harness、Prime Agent など）**：`npx pstack-all --only skills --yes`（ワークスペースの `.agents/skills/` に配置する場合は `--workspace <dir>` を追加）を実行します。このターゲットには `SessionStart` Hook がないため、`poteto-mode` を明示的に呼び出すか、`AGENTS.md` / `GEMINI.md` に常駐の案内を記載してください。

## ステップ 2：`/setup-pstack` を実行してモデルと推論バジェットを設定する

プラグインをインストールしたら、チャットで `/setup-pstack`（Claude Code の場合は `/pstack:setup-pstack`）を入力します。このコマンドは現在のセッションで利用可能なモデルを検出し、各エンジニアリングロールとモデルティアを紐づけるグローバルルールファイルを生成します。

設定の中心となるのは、**推論バジェット（reasoning budgets）** と **ロール割り当て（role assignments）** の 2 つの概念です。

- **推論バジェット**：モデルがコードや結論を出力するまでに何段階の推論を行うかを制御します。バジェットが高いほど安定した判断が可能になりますが、所要時間とトークン消費量が増えます。`/setup-pstack` では `large`（組み込みデフォルトと同じ `xhigh` 推論に対応）、`medium`（1 段階下げて `high`）、`small`（2 段階下げて `medium`）の 3 段階を選択できます。初回実行では `large` または `medium` から始めることを推奨します。
- **ロール割り当て**：`pstack` はすべての作業に単一の設定を使いません。作業を 4 つのロールグループに分割します。すなわち、実装や不具合修正を担う実行ロール（`feature, refactoring`、`bug-fix`、`perf-issue`、`hillclimb`）、説明や意思決定を担う `judgment and prose`、機械的な一括編集や確認を担う `swarm workers`、そして複数モデルで出力を比較・監査するレビューパネル（`arena runners`、`arena cross-judge pool`、`interrogate reviewers`）です。

設定ファイルのパスと記法はホストツールによって異なります。Cursor は `~/.cursor/rules/pstack-models.mdc` に `alwaysApply: true` を書き込み、明示的なモデル名またはアクティブなチャットモデルに従う `inherit-parent` / `auto` を指定します。Claude Code は `~/.claude/rules/pstack-models.md` に書き込みます（`pstack-all` は `.claude/pstack-models.md` と `${CLAUDE_CONFIG_DIR:-~/.claude}/pstack-models.md` も参照します）。Antigravity は `~/.gemini/config/rules/pstack-models.md` に `trigger: always_on` ヘッダー付きで書き込み（`pstack-all` は `~/.gemini/config/pstack-models.md` を優先して読み込み、このルールパスへフォールバックします）、`inherit`、`pro`、`flash`、`flash_lite` の 4 段階のティア値を使用します。`pstack-all` 環境下の Codex と GitHub Copilot は、それぞれ `${CODEX_HOME:-~/.codex}/pstack-models.md` と `${COPILOT_HOME:-~/.copilot}/pstack-models.md` を読み込みます。

**次に起こること**：

1. エージェントが環境内で利用可能なモデル名またはティアをスキャンし、古いルールファイルが存在する場合は非推奨フィールドを指摘します。
2. ダイアログまたはテキストで推論バジェット（`large`、`medium`、`small`）の選択と、デフォルトのロールマッピングを生成するかどうかを尋ねられます。
3. 確認するとグローバルルールファイルが書き込まれ、以後のすべての新規会話で有効になります。設定を更新したいときは、いつでも `/setup-pstack` を再実行できます。
4. 最後に、現在のリポジトリ向けに `/create-verification-skill` または `/create-formal-verification-skill` を使って検証スキルを生成するか尋ねられる場合があります。初回実行ではこの手順をスキップし、最初のタスクが成功した後に追加してください。

## ステップ 3：`/poteto-mode` で最初の検証済みタスクを実行する

モデル設定が完了したら、最初の実務的な開発タスクを始めましょう。チャット入力欄で `/` を入力して `/poteto-mode` を選択し、続けて依頼内容を入力します。Cursor では、Mac なら `Option+Enter`、Windows なら `Alt+Enter` を押すと、会話ウィンドウ全体で `/poteto-mode` を固定できます。通常の `Enter` ではその 1 メッセージのみに適用されます。

以下のプロンプトは、初回実行に適した小規模なバックエンド API タスクを定義したものです。編集後にローカルサーバーを起動し、正常系と異常系の両方のリクエストを `curl` でテストするよう求めています。

```text
/poteto-mode ローカルのタスクサービスエンドポイント GET /api/tasks に overdue=true クエリパラメータを追加してください。未完了かつ期限が現在時刻より前のタスクのみを返し、overdue に不正な値が渡された場合は 400 を返すようにします。まずデータ構造を確認し、振る舞いテストを追加したうえで、ローカルサーバーを起動して正常なリクエストと 400 エラーケースの両方に対して curl を実行し、実際の出力を貼り付けてください。
```

**次に起こること**：

1. **目標を再確認し、チェックリストを作成する**：エージェントはいきなりファイル編集に入りません。1〜2 文で目的と最小スコープを確認し、`feature` プレイブックを適用して実行ステップを一覧化します。
2. **データ構造と境界チェックを先に定義する**：`foundational-thinking` 原則に従い、コードを書く前にクエリパラメータとタスクフィルタ項目のデータ構造を明確にします。さらに `boundary-discipline` 原則に基づき、不正な入力を内部ロジックへ流さず、エンドポイントの境界で `overdue` を検証して即座に 400 を返すように設計します。
3. **最小限の編集と振る舞いテストの作成**：`laziness-protocol` 原則により、変更を最小限にとどめ無関係なリファクタリングを避けます。また `test-behavior-not-implementation` 原則に従い、「期限切れの未完了タスクが返ること」「完了済みまたは期限内のタスクが除外されること」「不正なパラメータで 400 が返ること」という 3 つの外部振る舞いを検証するテストを追加します。
4. **サーバーを起動して実稼働の証跡を取得する**：`prove-it-works` 原則により、エージェントはテスト通過やコンパイル成功を報告するだけで完了にできません。ローカルサーバーを起動し、正常入力と不正入力の双方に `curl` を実行し、実際の HTTP ステータスコードと JSON レスポンスを貼り付けて報告します。

## ステップ 4：出力結果と利用境界を確認する

最終応答が返ってきたら、次の 3 点を確認して基準を満たしているか確かめます。

- **実際の実行証跡が含まれていること**：最終編集後に実行したテスト出力に加え、正常クエリと 400 エラーケース双方の生 `curl` レスポンスが記載されているか確認します。
- **差分がスコープ内に収まっていること**：`git diff` を実行し、`overdue` クエリとそのテストに関するファイルのみが変更されており、余分な互換用シムや無関係なコメントが入っていないか確認します。
- **適用された原則が明示されていること**：`/poteto-mode` は実行に影響を与えた原則の名前と、どの判断を変えたのかを明示するため、検証ステップが省略されていないか判断できます。

`pstack` を使い始めるにあたって、一つ境界を覚えておいてください。`/poteto-mode` はサブエージェントを起動し、厳格な検証ゲートを実行するため、通常のチャットターンより多くのトークンを消費します。誤字の修正や 1 行の文言調整といった小さく明確な修正には通常チャットを使い、`/poteto-mode` は厳密さが求められる作業に温存してください。バジェット調整やトラブルシューティングの詳細は [コスト境界、アップグレード、トラブルシューティング FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md) を参照してください。

今後のタスクでどのコマンドを使うべきか迷ったときは、`/poteto-help` と入力してやりたいことを説明してください。状況に合ったスキルを選び、そのままコピーして実行できるプロンプトを提示してくれます。

## 次のステップ

- コンテキスト整合と使い捨てプロトタイプから PR マージまでの一連のモジュール横断機能開発を体験するには、[コンテキスト整理から PR マージまでの機能開発ウォークスルー](02-end-to-end-feature-walkthrough.md) へ進んでください。
- 検証可能なプロンプトの書き方、`/poteto-help` の使い方、実行中の軌道修正を学ぶには、[`/poteto-mode` の起動、プロンプトの具体化、実行中の軌道修正](../how-to/01-frame-prompts-and-steer.md) を参照してください。
- 並列化を進める前に単一エージェントの検証を固める理由については、[なぜスケールより先に検証が必要なのか](../explanation/01-why-verification-precedes-scale.md) をお読みください。
