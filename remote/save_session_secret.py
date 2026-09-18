"""After explicit authorization, copy an existing note session to Cloudflare Secret.

Run with the Python environment used by the local note MCP, from remote/.
Never prints the session or a subprocess response that might include it.
"""
import subprocess
from note_mcp.auth.session import SessionManager

session = SessionManager().load()
if session is None or session.is_expired():
    raise SystemExit('No valid note session. Complete note_login first.')
result = subprocess.run(
    ['npx', 'wrangler', 'secret', 'put', 'NOTE_SESSION_JSON'],
    input=session.model_dump_json(), text=True, capture_output=True, check=False,
)
if result.returncode:
    raise SystemExit('Secret registration failed; session value was not printed.')
print('note session registered in Cloudflare Secret; value hidden.')
