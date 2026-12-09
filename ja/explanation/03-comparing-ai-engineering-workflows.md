---
title: "pstack と主流 AI エンジニアリングワークフローの比較"
lang: "ja"
version: "pstack v0.15.51"
part: "第3部 · 並列協働・出荷とチーム定着"
chapter: "18"
canonical_html: "https://pstack.qiwihui.com/ja/explanation/03-comparing-ai-engineering-workflows.html"
markdown_url: "https://pstack.qiwihui.com/ja/explanation/03-comparing-ai-engineering-workflows.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/ja/llms.txt"
---

# `pstack` と主流 AI エンジニアリングワークフローの比較

チームがその場しのぎのチャットプロンプティングから脱却した次に問われるのは、どのエンジニアリングハーネスが最も信頼できる結果をもたらすかです。`pstack` と並び、いくつかのオープンソースワークフローが広く採用されています。Matt Pocock 氏の `mattpocock/skills`（`/grill-me` を中心とする）、`obra/superpowers`、`garrytan/gstack`、`EveryInc/compound-engineering-plugin`、そして `github/spec-kit` や `BMAD-METHOD` のような仕様駆動ツールです。

いずれも制約のないバイブコーディングを否定していますが、それぞれ最適化するボトルネックと教訓の保存方法が異なります。各ツールがどこで強みを発揮するかを理解すれば、`pstack` を単独で使うべき場面と、ツール間で強みを組み合わせるべき場面を判断しやすくなります。

## 主流6ワークフローの概要

| フレームワーク | エントリーポイントと代表コマンド | 最も強い工程 | 教訓の永続化方法 | 最適な適用場面 |
| --- | --- | --- | --- | --- |
| `pstack` (Lauren Tan) | 22個の Playbook、36個の Skill、24個の Principle をロードする単一 `/poteto-mode` ルーター | ランタイム証明、ブラウンフィールドのデバッグとプロファイリング、マルチモデルレビュー（`/interrogate`、`/arena`）、TLA+/Lean 4 | `/correct` の4層ラダー：コード構造・型・テストを最優先し、文章ルールは最後 | 複雑な既存コードベース、高信頼性デリバリー、バグ修正・性能改善・リファクタリング・夜間実行を1体系で網羅したいチーム |
| `mattpocock/skills` (Matt Pocock) | `/grill-me` -> `/to-spec` -> `/to-tickets` -> `/tdd` -> `/code-review` | 曖昧さがなくなるまで推奨回答付きで決定木を辿るコーディング前インタビュー | `/grill-with-docs` によるリポジトリへの ADR と用語集の書き出し | コーディング前に認識合わせが必要な曖昧な仕様や未確定の API 境界 |
| `obra/superpowers` (Jesse Vincent) | `brainstorming` -> `writing-plans` -> `subagent-driven-development` -> TDD | 厳格なプロセスゲート：2〜5分のアトミックタスク、タスクごとの新規サブエージェント、厳格な Red-Green TDD | モジュール化された Markdown スキルと2段階レビュー（仕様準拠、次にコード品質） | 厳格な TDD 規律によってエージェントのテスト省略を防ぎたいテスト基盤付きリポジトリ |
| `garrytan/gstack` (Garry Tan / YC) | `/office-hours`, `/plan-ceo-review` -> `/review` -> `/browse`, `/qa` -> `/ship` | プロダクト/CEO 視点のフレーミングとライブ E2E UI QA 用の常駐 Chromium デーモン（`/browse`） | ロールベースの `SKILL.md` コマンドと証拠付きの PR/CHANGELOG 出荷 | ブラウザレベルの検証と高速リリースを重視する Web/SaaS スタートアップ |
| `compound-engineering` (EveryInc) | `/ce-explain` -> `/ce-plan` -> `/ce-work` -> `review` -> `/ce-compound` | 今後の計画時に過去の教訓を自動参照できるよう知識を蓄積するタスク後ループ | `docs/solutions/` の YAML インデックス付きノートとリポジトリ指示ファイル | 検索可能な組織知識を時間とともに複利的に蓄積したい長期運用プロダクトリポジトリ |
| `github/spec-kit` & `BMAD-METHOD` | `/specify` -> Plan -> Tasks (Spec Kit); マルチペルソナのアジャイルチーム (BMAD) | コード生成前に承認済みの正式設計書を強制する仕様駆動開発（SDD） | バージョン管理された Markdown 仕様アーティファクトまたは YAML アジャイル設計書 | グリーンフィールドの 0-to-1 モジュール、40以上のアシスタント横断の標準化（Spec Kit）、またはアジャイルロールの全面シミュレーション（BMAD） |

## 詳細比較：各手法と `pstack` の違い

### 1. Matt Pocock 氏の `/grill-me`（`mattpocock/skills`）との比較

両システムは同じ根本的な失敗、すなわち期待値が明確になる前にエージェントへコードを書かせてしまうことを防ぐ点を目指しています。

`/grill-me` は依存関係順に並べられた決定木に沿って進みます。意思決定フロンティアを追跡し、前提条件が確定した質問だけを投げかけ、すべての項目に推奨回答を添えることで、`/to-spec` と `/to-tickets` を実行する前に人間とエージェントの間の隠れた前提を取り除きます。

`pstack` も `/in-your-own-words`、`/sharpen`、`/reframe`、契約設計を通じてコーディング前のフレーミングを提供しますが、技術的選択については明確な一線を引きます。すなわち、実験で決着がつくものはチャットで議論せず最小プロトタイプで検証すべきであり、人間の判断には純粋なプロダクト選好のみを残し、そのうえで厳密さの大部分をランタイム検証と敵対的レビューへ振り向けます。

両者はきれいに連携します。プロダクトの振る舞いがまだ曖昧なときにまず `/grill-me` を実行し、固まった仕様を `/poteto-mode` に渡して実装、検証、PR デリバリーを行います。

### 2. `obra/superpowers` との比較

両フレームワークともサブエージェントでコンテキストを分離し、`git worktree` ブランチを使い、編集前に計画を立てます。主な違いは TDD の厳格さとタスクの粒度にあります。

`superpowers` は Red-Green TDD を絶対ルールとし（失敗するテストより先に本番コードを書いた場合は削除してやり直しを要求）、作業を2〜5分のタスクに分割して、仕様レビューと品質レビューの2段階の下でタスクごとに新しい単一タスク用サブエージェントへ実行させます。

`pstack` の `/tdd` は「悪いテストより新規テストを書かない方がよい」という方針を採ります。軽量なローカルテストスイートがある場合は失敗するテストを先に書きますが、重い足場コードや UI パスで脆いモック単体テストを書くことは避け、代わりに実ランタイム検証スクリプト（`/create-verification-skill`）と、プロファイリング（`trace-forensics`）や形式状態遷移図（TLA+ / Lean 4）を重視します。

### 3. `garrytan/gstack` との比較

両者とも「コンパイルが通ること」を完了ラインと認めず、出荷前にライブランタイムの証明を要求します。

`gstack` はスタートアップ向けエンジニアリングロール（`/office-hours`、`/plan-ceo-review`、`/plan-eng-review`、`/review`、`/qa`、`/ship`）と常駐ローカルブラウザデーモン（`/browse`）を一体化しており、Web・SaaS チームにすぐ使えるブラウザ QA ワークフローを提供します。

`pstack` は汎用エンジニアリングハーネスとして特定のランタイムに依存しません。プロジェクトが必要とすればブラウザチェックとも連携しつつ、低レベルのレイテンシプロファイリング、並行性の形式証明、数時間に及ぶ無人実行までカバーします。

### 4. `EveryInc/compound-engineering-plugin` との比較

両者とも会話メモリはセッションを跨ぐと失われる前提に立ち、教訓をリポジトリへ還元して記録することを徹底しています。

`compound-engineering` は `/ce-compound` を明示的な締めくくりステップとして位置づけ、YAML メタデータ付きの構造化ノートを `docs/solutions/` に書き出してルールファイルを更新することで、以降の `/ce-plan` 実行時に関連する過去の修正を自動的に引き出せるようにします。

`pstack` の `/correct` は4層階層に従い、コードの構造変更、型制約、テスト、決定論的スクリプトを最優先とし、AIに読ませるための文章ルールは最後の手段として扱います。前者が検索可能なチームドキュメントの蓄積に重きを置くのに対し、後者はコードによる機械的な再発防止に重きを置きます。

### 5. `github/spec-kit` と `BMAD-METHOD` との比較

両者は仕様駆動派を代表し、その場しのぎのチャットを明示的な設計書フェーズに置き換えます。`github/spec-kit` は軽量な `specify` CLI と Markdown パイプラインを40以上のコーディングアシスタントと組み合わせ、一方 `BMAD-METHOD` は YAML 設計書を中心に Architect、PM、Dev、QA ペルソナを統率します。

この構造は、正式なドキュメント自体が成果物となるグリーンフィールドの 0-to-1 モジュール開発に適しています。しかし既存システムの日常的な保守、たとえばリグレッションのトリアージ、遅いエンドポイントのプロファイリング、リファクタリング時の外部振る舞いの維持、PR レビュースレッドへの対応といった場面では、タスクごとにフルの仕様策定サイクルを回すと重いオーバーヘッドが生じます。`pstack` の単一エントリー・ルーターは一致する Playbook だけをオンデマンドで読み込むため、より高速にタスクを切り替えられます。

## 選び方と組み合わせ方

主力のハーネスを1つ選ぶ場合の目安は次のとおりです。

- **日常的なブラウンフィールド開発、性能チューニング、懐疑的レビュー**: `pstack` から始めます。
- **ライブ UI QA を軸にした 0-to-1 の Web/SaaS プロダクト反復**: `gstack` を検討します。
- **グリーンフィールドやテスト重視リポジトリでの厳格な単体テストファースト規律**: `obra/superpowers` を確認します。
- **混在する IDE/CLI スタック全体での正式仕様の保持**: `github/spec-kit` または `BMAD-METHOD` を評価します。
- **長期的に検索可能なエンジニアリングナレッジベース**: `compound-engineering` のパターンを取り入れます。

実務では、2つのパイプライン全体を二重維持することなく、各手法の最も強い工程だけを組み合わせるチームが多く見られます。

1. **事前のフレーミング**: 要件やプロダクトの境界がまだ曖昧な段階で `/grill-me`（または `gstack` の `/office-hours`）を実行します。
2. **実行と検証**: 固まったブリーフを `/poteto-mode` に渡し、プロトタイプ作成、実装、ランタイムチェック、`/interrogate` レビューを行います。
3. **永続的な学習**: 繰り返し防げるコーディングミスは `pstack` の `/correct` で構造チェックに変え、より広いドメイン知識や運用コンテキストは `compound-engineering` に倣ってリポジトリドキュメントに記録します。

## 次のステップ

- 単一エントリールーティングと安全な自動化への4段階を確認する：[アーキテクチャと安全な自動化への4段階](02-architecture-and-safe-automation.md)
- コーディング前に契約とプロトタイプを固める：[設計契約、前提の検証、プロトタイプ](../how-to/03-design-contracts-and-prototypes.md)
- 繰り返しの教訓をコードベースのガードレールに落とし込む：[チーム標準、`/correct`、カスタムスキル](../how-to/13-team-standards-and-custom-skills.md)
- 重いワークフローを使わない場面とコスト制御を確認する：[pstack を使わない場面、コスト制御、FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md)
