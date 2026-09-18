"""Expose the existing note MCP through an authenticated Cloudflare gateway.

No note credentials or filesystem paths are accepted through public tools.
The container must only be reachable through the OAuth Worker.
"""
import asyncio
import os
import tempfile
from pathlib import Path

os.environ['USE_FILE_SESSION'] = '1'
os.environ.setdefault('NOTE_MCP_DATA_DIR', '/tmp/note-session')
from fastmcp import FastMCP
from fastmcp.tools import Tool
from fastmcp.tools.tool_transform import ArgTransform
from note_mcp import server as upstream
from note_mcp.auth.session import SessionManager
from note_mcp.models import Session
from note_mcp.api.images import upload_eyecatch_image
from body_upload import upload_body_image
from image_input import decode_image

ALLOWED = frozenset({
    'note_check_auth', 'note_create_draft', 'note_get_article', 'note_update_article',
    'note_get_preview_html', 'note_publish_article', 'note_get_separator_candidates',
    'note_set_paid_settings', 'note_list_my_magazines', 'note_list_circle_plans', 'note_list_articles',
})

async def build_server() -> FastMCP:
    remote = FastMCP('note.com MCP')
    for name, tool in (await upstream.mcp.get_tools()).items():
        if name not in ALLOWED:
            continue
        transforms = {}
        if 'file_path' in tool.parameters.get('properties', {}):
            transforms['file_path'] = ArgTransform(hide=True, default=None)
        remote.add_tool(Tool.from_tool(tool, transform_args=transforms or None))

    async def upload(note_id: str, image_base64: str, eyecatch: bool) -> dict[str, str]:
        session = SessionManager().load()
        if session is None or session.is_expired():
            raise ValueError('note authentication is missing or expired; reconnect before uploading')
        data, suffix = decode_image(image_base64, eyecatch)
        with tempfile.TemporaryDirectory(prefix='note-image-') as directory:
            target = Path(directory) / ('image' + suffix)
            target.write_bytes(data)
            if eyecatch:
                image = await upload_eyecatch_image(session, str(target), note_id=note_id)
            else:
                image = await upload_body_image(session, str(target), note_id=note_id)
        return {'url': str(image.url), 'note_id': note_id}

    @remote.tool()
    async def note_upload_body_image_data(note_id: str, image_base64: str) -> dict[str, str]:
        """Upload a generated image as base64 (maximum 10 MB), returning its note-hosted URL.

        Insert that URL with Markdown image syntax using note_update_article.
        This tool uploads only; it does not publish the article.
        """
        return await upload(note_id, image_base64, False)

    @remote.tool()
    async def note_upload_eyecatch_data(note_id: str, image_base64: str) -> dict[str, str]:
        """Upload and set a 1280x670 eyecatch from base64 (maximum 10 MB). Does not publish."""
        return await upload(note_id, image_base64, True)

    return remote

async def main() -> None:
    session_json = os.environ.pop('NOTE_SESSION_JSON', '')
    if session_json:
        session = Session.model_validate_json(session_json)
        directory = Path(os.environ['NOTE_MCP_DATA_DIR'])
        directory.mkdir(mode=0o700, parents=True, exist_ok=True)
        SessionManager().save(session)
        (directory / 'session.json').chmod(0o600)
    server = await build_server()
    await server.run_async(transport='http', host='0.0.0.0', port=8080, path='/mcp', stateless_http=True, show_banner=False)

if __name__ == '__main__':
    asyncio.run(main())
