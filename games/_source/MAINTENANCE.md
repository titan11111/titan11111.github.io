# TITAN ゲーム一覧の公開・更新

公開先: https://titan11111.github.io/games/

一覧からゲームへ同じタブで直接移動する。通常表示はHTTP 200とHTMLの応答を確認できたURLだけ。ゲームの完走を保証するものではない。Mac内ダッシュボードのコピーではなく、公開GitHubデータから作るゲーム一覧。旧URLや別バージョンは完全URL一致以外では統合していない。

## 自動更新
ChatGPTの定期タスクで、毎日日本時間の朝に実行する。Macの起動は不要。

1. GitHubから games/_source/catalog.py、collect.py、template.html を取得し、一時作業フォルダに保存。
2. 同じリポジトリのルート games.js を最新の seed-games.js として取得。
3. python3 catalog.py --verify -1 --previous-url https://titan11111.github.io/games/catalog.json を実行。
4. コードが生成したdist/index.htmlとdist/catalog.jsonを、接続済みGitHubツールでgames/index.htmlとgames/catalog.jsonに反映。可能なら1コミットで両方を更新。親コミットとbase treeを保持する。
5. GitHub Pagesの反映後に一覧URLと新規URLへの到達を確認する。

API取得失敗や大量のリンク確認失敗時は終了し、前回の公開版を残す。既存ゲーム本体、サイトのホーム、Pages設定は変更しない。公開データ以外を含めない。トークンをファイルや公開HTMLへ埋め込まない。

## 対象
既存公開目次、番号付きリポジトリ、unity-day形式、topic=titan-game、およびユーザーサイト内の番号付きフォルダ。非公開・fork・Pages未有効の個別リポジトリは除外。番号なしの新作はtitan-gameトピックで対象指定できる。

「新しい順」は既存目次日付／リポジトリ作成日を使用し、日付不明は末尾。継続運用中の新規フォルダは初回検出日を使う。制作日と一致するとは限らない。

日本語検索、全角番号検索、新旧順・更新順、追加重複防止、公開URLへの同じタブでの移動を検証済み。iPhone実機の検証は未実施。
