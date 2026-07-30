# taiyo-note-skills

初回セットアップから記事の企画・調査・執筆・サムネイル作成・定期下書きまで扱う、汎用のnote.com Agent Skillとnote MCPのセットです。

個人固有のブランド、プラン名、価格、アカウントID、CTA画像を含みません。利用者ごとの運用方針は、最初にSkillを呼び出したときに対話で設定します。

## できること

- テーマ、読者、情報源、文体、記事長、禁止事項の初回設定
- 記事ネタ、構成、本文、推敲、出典整理
- AI生成、テンプレート、支給素材から選べるサムネイル運用
- note用 `1280×670` アイキャッチのQA
- 無料、有料、メンバー限定の記事設定
- ローカルMarkdownまたはnote.com下書きの作成
- 手動、毎日、毎週、カスタム定期実行の設定
- 公開前の人間承認ゲート
- note.comの認証確認、下書き作成・更新、画像アップロード、プレビュー取得を行うMCP

## インストール

### Skillだけを使う

```bash
npx skills add nanameru/taiyo-note-skills --skill note-publish
```

一覧だけ確認する場合:

```bash
npx skills add nanameru/taiyo-note-skills --list
```

この方法では `note-publish` Skillだけがインストールされます。ローカルMarkdownの作成には十分ですが、note.comへ下書きを作るには、次のnote MCPセットアップも行ってください。

### Skillと同梱note MCPを使う

前提:

- Python 3.11以上
- [uv](https://docs.astral.sh/uv/)
- MCPに対応したCodex、Claude Codeなどのクライアント

```bash
git clone https://github.com/nanameru/taiyo-note-skills.git
cd taiyo-note-skills
npx skills add . --skill note-publish
uv sync --directory note-mcp
uv run --directory note-mcp playwright install chromium
```

Codexの `~/.codex/config.toml` には、clone先の絶対パスを使って登録します。

```toml
[mcp_servers.note-mcp]
command = "uv"
args = [
  "run",
  "--directory",
  "/absolute/path/to/taiyo-note-skills/note-mcp",
  "python",
  "-m",
  "note_mcp",
]
```

Claude CodeなどJSON形式のMCP設定では、同じサーバーを次のように登録します。

```json
{
  "mcpServers": {
    "note-mcp": {
      "type": "stdio",
      "command": "uv",
      "args": [
        "run",
        "--directory",
        "/absolute/path/to/taiyo-note-skills/note-mcp",
        "python",
        "-m",
        "note_mcp"
      ],
      "env": {}
    }
  }
}
```

クライアントを再起動した後、`note_check_auth` で接続状態を確認してください。未ログインの場合は、チャットへメールアドレスやパスワードを書かず、引数なしの `note_login` でブラウザから手動ログインする方法を優先してください。

## 最初の使い方

インストール後、エージェントへ次のように依頼します。

```text
note-publishをセットアップして
```

Skills CLIはインストール直後に任意コードを実行しないため、初回セットアップはSkillを最初に呼び出した時に始まります。設定では、発信テーマ、想定読者、記事の書き方、情報源、サムネイル、定期実行、下書き先を確認します。

設定後は、例えば次のように使えます。

```text
note-publishで次の記事を書いて
今週分の記事をnoteの下書きまで作って
定期実行のサムネ方針を変更して
```

## 安全な既定値

- 定期実行は初期状態で無効
- 初期出力はローカル下書き
- noteのプラン、価格、マガジンはアカウントから都度選択
- Cookie、トークン、パスワードは設定へ保存しない
- 記事公開は、現在のプレビューを確認した後の明示承認が必須
- 定期実行から記事を公開しない

## note連携

記事執筆とローカル保存はnote連携なしでも利用できます。このリポジトリの `note-mcp/` には、認証確認、下書き作成・更新、画像アップロード、プレビュー取得、有料設定、公開などを行えるMCPサーバーを同梱しています。すでに互換性のあるnote対応コネクタを使っている場合は、切り替えずにそのまま利用できます。

このリポジトリは特定のアカウント、認証情報、固定プランキーを同梱しません。MCPはnote.comの非公開APIを利用するため、仕様変更で動作しなくなる可能性があります。note側の仕様や利用規約を確認し、自分または明示的に管理権限を与えられたアカウントだけを操作してください。

## 開発

```bash
npm test
npm run check
python3 -m compileall -q note-mcp/src
python3 /path/to/skill-creator/scripts/quick_validate.py skills/note-publish
npx skills add . --list
```

テストケースは `test-board.yaml` で管理します。

## ライセンス

- `note-publish` Skillとリポジトリ共通ファイル: [MIT License](LICENSE)
- `note-mcp/`: [note-article-skill License](note-mcp/LICENSE)

同梱MCPは [nanameru/note-article-skill](https://github.com/nanameru/note-article-skill) を基にしています。
