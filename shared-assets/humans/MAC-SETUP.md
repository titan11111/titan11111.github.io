# Macのゲームアーカイブへ人体ベースを保存する

GitHubにある検証済みの人体ベースv1を、Macへまとめて取得します。模型・動き・制作メモ・再現用コードを含みます。

## 初回の操作

Macの「ターミナル」に、次をまとめて貼り付け、Returnを押します。

```bash
titan_setup="$(mktemp "${TMPDIR:-/tmp}/titan-human-setup.XXXXXX")"
curl --fail --location --show-error --retry 2 \
  "https://raw.githubusercontent.com/titan11111/titan11111.github.io/main/shared-assets/humans/install-human-base.command" \
  --output "$titan_setup" &&
/bin/bash "$titan_setup"
```

標準では、デスクトップに `ゲームアーカイブ/共通素材/人体/` を作り、以下を置きます。

| 項目 | 用途 |
|---|---|
| `titan-human-v1/` | 模型・動き・制作メモ・コードの一式 |
| `人体ベースを開く.command` | 模型を関連付けされたアプリで開く |
| `人体ベースの使い方.md` | 別の作品への取り込み方法と次のAIへの指示文 |
| `人体ベースの保存確認.txt` | 元の版・確認結果・保存先 |

成功すると `完了: …/titan-human-v1` と表示され、Finderで保存先が開きます。Blenderのインストールは行いません。Blenderが導入済みなら模型をそのアプリで開いてください。

## すでに別の場所にゲームアーカイブがある場合

上の最後の行を、実際のフルパスを付けた形に変えて実行します。

```bash
/bin/bash "$titan_setup" --archive-root "/実際の保存先/ゲームアーカイブ"
```

保存先を指定しない場合、デスクトップに「ゲームアーカイブ」という名前のフォルダを新しく作ります。似た名前の別フォルダを自動で探索・移動する処理はありません。

## 再実行と編集

保存済みの13ファイルが原本と一致すれば、再ダウンロードや原本への書き込みを省きます。加工したモデルや不足がある場合は上書きせず停止します。作った人物は作品側のフォルダに別名で保存してください。

この取得スクリプトは、固定コミットのZIPを取り、ZIP全体と各ファイルを照合してから配置します。バックグラウンドの自動同期は設定しません。

## 新しい作品への持ち込み

Blenderで新しい作品を開き、`ファイル → アペンド → titan-human.blend → Collection → TITAN_Human_Base` を選びます。人体と骨格・アニメーションだけを持ち込めます。

次のチャットには、[人体ベースの保管場所](https://github.com/titan11111/titan11111.github.io/tree/main/shared-assets/humans/titan-human-v1) と「この人体ベースから人物を作って」と伝えてください。Macのフォルダがチャットに自動共有されるわけではありません。

## 確認した範囲

Linux上でBashの構文と、新規配置・再実行・編集済み原本の保護・壊れたZIPの拒否・取得処理・標準保存先の動作を確認しました。取得処理の試験ではローカルZIPを返す代替curlを使っています。MacのBash 3.2、実際のHTTPS取得、Finderでの表示はこの環境からは実行していません。
