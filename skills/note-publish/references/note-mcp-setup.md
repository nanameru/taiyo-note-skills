# Bundled note MCP setup

## When to use it

Use the bundled MCP when the user wants a note.com draft or account operation and no compatible note tools are available. If a working compatible connector is already configured, keep using it unless the user explicitly asks to switch.

## Install

The Skills CLI installs `skills/note-publish/` only. The bundled MCP lives at the repository root, so obtain the repository checkout before registering it.

```bash
git clone https://github.com/nanameru/taiyo-note-skills.git
cd taiyo-note-skills
uv sync --directory note-mcp
uv run --directory note-mcp playwright install chromium
```

Requirements:

- Python 3.11 or newer
- `uv`
- an MCP client that can run a local stdio server

## Register

Use an absolute checkout path. For Codex `~/.codex/config.toml`:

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

For a JSON MCP configuration:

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

Restart the MCP client after changing its configuration.

## Authenticate safely

1. Call `note_check_auth`.
2. When unauthenticated, prefer `note_login` without email/password arguments and complete login in the opened browser.
3. Never ask the user to paste a password into chat.
4. The MCP stores rotating session cookies in `~/.note-mcp/session.json` with mode `0600`. Credentials used for automatic re-login belong in the OS keychain, not the Skill profile or repository.
5. After login, call `note_check_auth` again before any write.

Do not log in, create, update, publish, or delete an article merely to test installation. Syntax checks and tool discovery are the safe default verification.

## Operation boundary

- Creating or updating a draft requires an explicit request for that article.
- Publishing requires a fresh instruction after the user has reviewed the current title, access model, price when applicable, eyecatch, and preview.
- Deletion requires explicit confirmation of the exact draft.
- Scheduled runs may create drafts only and must never publish or delete.
