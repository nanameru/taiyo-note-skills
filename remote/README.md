# GPT Work向けnote MCP

既存のPython note MCPをCloudflare Containerで実行し、GitHub OAuthと許可ユーザー一覧で保護します。Substackの稼働中環境とは独立しています。

## 公開する機能

記事一覧、記事取得、下書き作成・更新、プレビューHTML、有料境界候補、有料設定、マガジン・メンバーシップ一覧、記事公開、本文画像・サムネイルのアップロード。

画像は `note_upload_body_image_data` / `note_upload_eyecatch_data` にbase64で渡します。返ったnote-hosted URLをMarkdown本文へ挿入して更新します。サムネイルは1280×670、画像は10 MB以下です。ユーザー端末のファイルパスをクラウドから読むことはできません。

ログイン・ログアウト・ユーザー変更・一括削除・ローカルファイル入力は公開しません。noteのセッションはCloudflare Secretからコンテナへ渡し、実行時だけ権限0600で保存します。認証情報をリポジトリやGPT Workのプロンプトへ記載しないでください。

## 検証

```sh
npm ci
npm test
npm run type-check
docker build -t note-mcp-work:local .
docker run --rm -v "$PWD/tests:/tests:ro" -e PYTHONPATH=/app note-mcp-work:local python -m unittest discover -s /tests -v
npx wrangler deploy --dry-run
```

## 本番接続の手順

1. 使用するCloudflareアカウントと、noteセッションをSecretへ保存することを利用者へ明示する。
2. `npx wrangler kv namespace create OAUTH_KV` のIDを `wrangler.jsonc` へ設定する。
3. 専用GitHub OAuth Appを作成し、callbackを `https://<worker-host>/callback` に設定する。既存Substackアプリの設定を変更しない。
4. `GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET`、`ALLOWED_GITHUB_LOGINS` をWrangler Secretへ登録する。許可ログイン名は利用者本人に限定する。
5. ローカルnote MCPの `note_login` と `note_check_auth` を完了する。キーチェーンが利用できなければユーザーが解除する。認証方式を勝手に変更しない。
6. 承認後、ローカルnote環境のPythonで `save_session_secret.py` を実行する。セッション内容は画面に出力しない。
7. `npx wrangler deploy` でWorkerとContainerをデプロイする。
8. GPT WorkのカスタムMCP接続に `https://<worker-host>/mcp` を登録し、GitHub認証を完了する。
9. GPT Workから `note_check_auth` と `note_list_articles` を実行し、アカウントと通信を確認する。ツール一覧取得だけを接続成功と扱わない。
10. 無料・有料の自動公開は価格・投稿先と画像付きプレビューの検証後に有効化する。

## 現在の制約

noteのCookieは別途期限切れになります。再接続が必要な場合は公開を止めます。画像入力・ツール公開範囲・OAuthのテストは実投稿の成功を保証しません。GPT Workからの本番接続と画像付き記事の検証が完了するまでは、未接続として扱います。

OAuthコードは同一所有者のsubstack-mcp（02fe53cの修正を含む）を再利用しています。

## 本文画像の署名付きPOST互換修正

`body_upload.py`は固定版note-mcpの本文画像処理を補正し、noteから返された全署名フィールド（`x-amz-security-token`を含む）をfileより前に送信する。レスポンスの署名情報はエラーへ転記しない。2026-09-18に実アップロードとCDN画像HTTP 200を確認。
