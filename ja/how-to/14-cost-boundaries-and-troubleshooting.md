---
title: "コスト境界、アップグレード、トラブルシューティングFAQ"
lang: "ja"
version: "pstack v0.15.51"
part: "第3部 · 並列協働・出荷とチーム定着"
chapter: "19"
canonical_html: "https://pstack.qiwihui.com/ja/how-to/14-cost-boundaries-and-troubleshooting.html"
markdown_url: "https://pstack.qiwihui.com/ja/how-to/14-cost-boundaries-and-troubleshooting.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/ja/llms.txt"
---

# コスト境界、アップグレード、トラブルシューティングFAQ

`pstack` は追加のトークンと実行時間を引き換えに、サブエージェント、独立検証、マルチモデルレビューパネルを得ます。1行の修正に対してフルワークフローを回すと、得るものがないままクォータを消費し作業を遅くしてしまいます。

このガイドでは4つの運用ガードレールを示します。`/poteto-mode` をスキップまたは終了するタイミング、トークンとモデルコストを抑える方法、実行ゼロのルーティングとFAQ解決に `/poteto-help` を使う方法、そして `v0.15.51` へのアップグレード時に確認すべき項目です。

## `/poteto-mode` を使わない場面と終了方法

`/poteto-mode` は、厳格な検証、多段階の計画、または取り消しのコストが高い変更が本当に必要なタスクにとっておきます。次のような場合は通常のチャットにとどめてください。

- **小さく明白な編集**: タイポの修正、設定1行の微調整、明確な1箇所のリネーム、単純なフォーマット整形。
- **純粋な探索的Q&A**: コード編集やエンジニアリング上の判定を出さずに行う、簡単な構文確認、概念の調査、数行の閲覧。

`/poteto-mode` を永続的な Custom Mode（Mac では Option+Enter、Windows では Alt+Enter、または Use as Mode）として開始した場合、次の3つのいずれかの方法で抜けられます。

1. UI上で Custom Mode を終了し、通常チャットに戻ります。
2. 目標を切り替える際に同じチャットにとどまる場合は、`new task` と伝えて新しいプレイブックにマッチさせるか、このターンではモードが不要である旨をエージェントに伝えます。
3. 単発の厳格さが欲しいだけなら、代わりに通常の Enter で `/poteto-mode` を開始します。そうすれば1メッセージだけにアタッチされ、後のターンでは自然にフェードアウトします。

## トークンとモデルコストを抑える

`pstack` で追加されるトークン消費は、サブエージェントとレビューパネルから発生します。次の4つの直接的なレバーでコストを引き締められます。

1. **推論バジェットを下げるか、チャットとワーカーでモデルを分ける**: `/setup-pstack` を再実行し、デフォルトの `large`（`xhigh`）バジェットから `medium`（`high`）または `small`（`medium`）に切り替えます。メインチャットに高性能モデルを残し、コーディングやワーカーロールに安価で高速なモデルを使う分担は現実的です。
2. **レビューパネルのリストを短くする**: `arena runners` や `interrogate reviewers` に記載された各エントリは、`auto` や `inherit-parent` のエイリアスを含めて1つにつき1つのサブエージェントを起動します。3モデル構成のパネルを2モデルに減らすだけで、パネル消費を即座に3分の1削減できます。
3. **`auto` または `inherit-parent` を使ってチャットモデルに追従させる**: 重要度の低いロールを `auto` または `inherit-parent` に設定すると専用のモデル上書きが省略されるため、より重いスラッグを引く代わりに親チャットのモデルでサブエージェントが動作します。
4. **定型チェックと `/swarm` を高速ティアに委譲する**: `swarm workers` には高速ティア（Antigravity で機械的スキャンやバッチチェックを行う場合は `flash` または `flash_lite`）を割り当て、深い推論は根本原因のデバッグやアーキテクチャ判断に温存します。

```text
/setup-pstack デフォルトのバジェットを medium に下げ、カスタムのコードロール上書きは維持したまま interrogate reviewers を2モデルに減らしてください。
```

## `/poteto-help` によるゼロコストのルーティングとトラブルシューティング

どのスキルが適しているか、ワークフローをどう設定すべきか迷ったら、まず `/poteto-help` に尋ねてください。**作業を開始せずに**回答、コピー＆ペースト用プロンプト1件、参照リンクを返すため、計画を確認する前にワークフロー用トークンを消費せずに済みます。

```text
/poteto-help チームメイトの小さなPRをレビューし、主張されている高速化を検証したいです。どの2つのコマンドを使うべきですか？推奨とプロンプトだけを返し、作業は開始しないでください。
```

実行がうまくいかない場合やホスト設定がおかしい場合は、このFAQで症状を照合してください。

| 症状 | 原因 | 対処法 |
| --- | --- | --- |
| 数ターン後に `/poteto-mode` が効かなくなった | 1メッセージのみにアタッチされる通常の Enter で開始した | Custom Mode（Mac は Option+Enter、Windows は Alt+Enter）として開始するか、新しいタスクごとに先頭へ `/poteto-mode` を付けます。 |
| 脇道の質問が直前タスクの次ステップとして処理された | アクティブなプレイブックのコンテキスト内にまだ留まっている | `new task` と伝えるか、このターンではモード不要であることを明示します。 |
| `/setup-pstack` での新しいモデル選択が反映されない | モデルルールは新しいセッションでのみ読み込まれる | 新しいチャットを開いてタスクを再実行します。 |
| トークン消費が想定よりはるかに多い | 高い推論バジェットまたは広いレビューパネル設定 | `medium` または `small` で `/setup-pstack` を再実行し、パネルリストを短縮し、些細な編集では `/poteto-mode` を使わないようにします。 |
| スキルが自動で読み込まれなかった | `/setup-pstack` 以外のすべてのスキルは `disable-model-invocation: true` が設定されている | `/<skill>` を明示的に入力するか、`/poteto-mode` からプレイブックのステップ経由で呼び出させます。 |
| Claude Code で `/poteto-mode` が見つからない | Claude Code はプラグインコマンドにプレフィックスの名前空間を付ける | `/pstack:poteto-mode` や `/pstack:setup-pstack` のように `pstack:` プレフィックスを付けて使います。 |
| Antigravity でモデルルールが無視される | Antigravity は `.mdc` を読まず、`trigger: always_on` がないルールを除外する | `~/.gemini/config/rules/pstack-models.md` が存在し、YAML フロントマターに `trigger: always_on` があることを確認します。 |
| 並列サブエージェントが互いのファイルを上書きした | 複数のライターが1つの作業ディレクトリを共有していた | 各ライターに独自の Git worktree を与えるか、隔離されたブランチまたはクラウドワークスペースで実行します。 |
| worktree のロックファイルやディレクトリ競合エラーが出る | 中断した実行から古いロックや残存 worktree が残っている | `git worktree list` で稼働中のセッションが所有していないことを確認し、`worktree-cleanup` と `git worktree prune` で清掃します。 |
| 夜間実行が動き続けたのに何も完了しなかった | `/loop` に合否チェックではなく時間長を指定していた | タイマー目標を、コマンドで検証可能な完了述語（テスト全通過かつレガシー呼び出し元ゼロなど）に置き換えます。 |
| ビルドが通っただけで成功を主張した | `prove-it-works` 原則に違反している | `prove-it-works を適用し、実際のコマンド出力、ライブフロー、または保存された状態を見せてください。` と返信します。 |
| サブエージェントのタイムアウトやクォータ枯渇 | 大きすぎるシャード分割、または最上位モデル枠の枯渇 | `/swarm` をより小さなシャードに分割するか、下位ティアで `/setup-pstack` を再実行するか、単一ステップを再試行する前に残クォータを確認します。 |
| Antigravity のクォータが 4 倍で消費される | プラグイン最上位の `agents/` が 4 倍のカスタムエージェント課金を発火させている | [`pstack-all`](https://github.com/qiwihui/pstack-all)（`npx pstack-all --only agy --yes`）経由で導入してください。最上位の `agents/` を除き、組み込みの `self` と `research` でルーティングします。 |
| `pstack-all` の `SessionStart` ルーティング注入を無効にしたい | Hook 対応バンドルはセッション開始時にデフォルトでルーティング指示を注入する | モデル表に `session hook: off` を追記するか、環境変数 `PSTACK_SESSION_HOOK=off` を設定します（検証済みのロール上書きは維持されます）。 |

## アップグレードと移行時の確認事項

プラグインを更新した後は、次の4つの簡易チェックを実行してローカル設定が最新リリースと一致していることを確認してください。

1. **インストール済みバージョンの確認**: `plugin.json`（Antigravity では `.antigravity-plugin/plugin.json`）を確認し、`v0.15.51` であることを確かめます。Claude Code ではサードパーティマーケットプレイスの自動更新がデフォルトで無効になっているため、自動更新を有効にするか `/plugin` マーケットプレイスタブから更新を実行します。[`pstack-all`](https://github.com/qiwihui/pstack-all) で管理しているマルチエージェント環境は、`npx pstack-all --yes`（または `--only <ids>`）を再実行して更新を同期できます。
2. **レガシールール移行のため `/setup-pstack` を再実行する**: 旧来の `# budget: unlimited` 行は自動的に `large` へ移行されます（どのロールも `xhigh` を超えて実行されません）。`# defaults: 3` 以前のデフォルト記述や廃止されたロール行は整理され、意図的な上書き設定はそのまま保持されます。
3. **ホストアダプターのルールパスを確認する**: Cursor は `~/.cursor/rules/pstack-models.mdc`（`alwaysApply: true`）、Claude Code は `~/.claude/rules/pstack-models.md`（`pstack-all` は `.claude/pstack-models.md` も参照）、Antigravity は `~/.gemini/config/rules/pstack-models.md`（`trigger: always_on` と、Cursor スラッグではない `inherit`、`pro`、`flash`、`flash_lite` のみを使用、`pstack-all` は `~/.gemini/config/pstack-models.md` を優先参照）を読み込みます。`pstack-all` 経由の Codex と GitHub Copilot は、それぞれ `${CODEX_HOME:-~/.codex}/pstack-models.md` と `${COPILOT_HOME:-~/.copilot}/pstack-models.md` を参照します。
4. **新しいセッションを開いて検証する**: ルールを書き換えた後に新しいチャットを開始し、実作業を始める前に `/poteto-help` で1回動作確認を行います。

## 次のステップ

- 事前のプロンプトフレーミングと1行ステアリングを振り返る：[プロンプトのフレーミングと実行の誘導](./01-frame-prompts-and-steer.md)
- 遅延ロード、モデルルーティング、クロスホストアダプターを詳しく理解する：[アーキテクチャ、アダプター、安全な自動化](../explanation/02-architecture-and-safe-automation.md)
- pstack を `/grill-me`、Superpowers、gstack、仕様駆動ワークフローと比較する：[pstack と主流 AI エンジニアリングワークフローの比較](../explanation/03-comparing-ai-engineering-workflows.md)
- 専門的な設定や用語を調べる：[専門リファレンスと用語集](../reference/04-specialized-reference-and-glossary.md)
