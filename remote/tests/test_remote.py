import asyncio
import base64
import io
import unittest
from PIL import Image
from fastmcp import Client
from image_input import decode_image
from server import build_server, ALLOWED

class RemoteTests(unittest.TestCase):
    def image(self, size=(1280,670)):
        output = io.BytesIO()
        Image.new('RGB', size).save(output, format='PNG')
        return base64.b64encode(output.getvalue()).decode()

    def test_image_payload_and_eyecatch_dimensions(self):
        self.assertEqual(decode_image(self.image(), True)[1], '.png')
        for value in ['bad!', base64.b64encode(b'not an image').decode()]:
            with self.assertRaises(ValueError): decode_image(value)
        with self.assertRaises(ValueError): decode_image(self.image((20,20)), True)
        with self.assertRaises(ValueError): decode_image('A' * (14 * 1024 * 1024))

    def test_client_discovers_only_remote_safe_tools(self):
        async def check():
            server = await build_server()
            async with Client(server) as client:
                tools = await client.list_tools()
                names = {t.name for t in tools}
                self.assertEqual(names, ALLOWED | {'note_upload_body_image_data','note_upload_eyecatch_data'})
                for tool in tools:
                    self.assertNotIn('file_path', tool.inputSchema.get('properties', {}))
                # Hidden local file arguments must be rejected, not forwarded.
                with self.assertRaises(Exception):
                    await client.call_tool('note_publish_article', {'article_id':'test', 'file_path':'/etc/passwd'})
        asyncio.run(check())

if __name__ == '__main__': unittest.main()
