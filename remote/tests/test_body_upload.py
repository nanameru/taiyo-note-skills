import asyncio
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch
from body_upload import upload_body_image
from note_mcp.models import NoteAPIError

class BodyUploadTests(unittest.TestCase):
 def test_signed_token_and_future_fields_are_forwarded_and_file_last(self):
  fields={k:'signed-value' for k in ['key','policy','x-amz-credential','x-amz-algorithm','x-amz-date','x-amz-signature','x-amz-security-token','Content-Type']}
  api=AsyncMock();api.post.return_value={'data':{'action':'https://s3.example.test','url':'https://assets.st-note.com/test.png','post':fields}}
  http=AsyncMock();http.post.return_value.is_success=True
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'test.png';p.write_bytes(b'fixture')
   with patch('body_upload.NoteAPIClient') as note,patch('httpx.AsyncClient') as client:
    note.return_value.__aenter__.return_value=api;client.return_value.__aenter__.return_value=http
    result=asyncio.run(upload_body_image(None,str(p),'123'))
    sent=http.post.call_args.kwargs['files']
    self.assertEqual(list(sent)[-1],'file')
    for key,value in fields.items(): self.assertEqual(sent[key],(None,value))
    self.assertNotIn('acl',sent);self.assertNotIn('Expires',sent)
    self.assertEqual(result.url,'https://assets.st-note.com/test.png')
    http.post.return_value.is_success=False;http.post.return_value.status_code=403;http.post.return_value.text='sensitive-signed-response'
    with self.assertRaises(NoteAPIError) as caught: asyncio.run(upload_body_image(None,str(p),'123'))
    self.assertNotIn('sensitive',str(caught.exception.details))
