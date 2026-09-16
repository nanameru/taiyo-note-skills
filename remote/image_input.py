"""Validate remote image data before creating a temporary local file."""
import base64
import binascii
import io
from PIL import Image

MAX_BYTES = 10 * 1024 * 1024
FORMATS = {'PNG': '.png', 'JPEG': '.jpg', 'GIF': '.gif', 'WEBP': '.webp'}

def decode_image(encoded: str, eyecatch: bool = False) -> tuple[bytes, str]:
    if len(encoded) > ((MAX_BYTES + 2) // 3) * 4:
        raise ValueError('Image exceeds 10 MB')
    try:
        data = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError('Invalid image base64') from exc
    if not data or len(data) > MAX_BYTES:
        raise ValueError('Image must be between 1 byte and 10 MB')
    try:
        with Image.open(io.BytesIO(data)) as image:
            suffix = FORMATS.get(image.format or '')
            if not suffix:
                raise ValueError('Only PNG, JPEG, GIF and WebP are supported')
            if eyecatch and image.size != (1280, 670):
                raise ValueError('Eyecatch must be 1280 x 670 pixels')
            image.verify()
    except (OSError, Image.DecompressionBombError) as exc:
        raise ValueError('Invalid image content') from exc
    return data, suffix
