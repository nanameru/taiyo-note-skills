"""Preserve every note-signed POST field, including the temporary S3 security token.

Compatibility fix for pinned note-mcp 5d05cbe (taiyo-note-skills#7).
"""
import time
from pathlib import Path
from note_mcp.api.client import NoteAPIClient
from note_mcp.api.images import validate_image_file, CONTENT_TYPE_MAP
from note_mcp.models import Session, Image, ImageType, NoteAPIError, ErrorCode

async def upload_body_image(
    session: Session,
    file_path: str,
    note_id: str,
) -> Image:
    """Upload a body (inline) image to note.com.

    Uses the presigned_post flow to upload directly to S3.
    This does NOT update the eyecatch image (unlike the eyecatch endpoint).
    The returned URL can be embedded in article body using Markdown syntax:
    ![alt text](returned_url)

    Args:
        session: Authenticated session
        file_path: Path to the image file
        note_id: The note ID to associate the image with (for metadata only)

    Returns:
        Image object with upload result

    Raises:
        NoteAPIError: If validation fails or API request fails
    """
    import httpx

    # Validate file before upload
    validate_image_file(file_path)

    path = Path(file_path)
    file_size = path.stat().st_size

    # Step 1: Get presigned POST URL from note.com
    async with NoteAPIClient(session) as client:
        response = await client.post(
            "/v3/images/upload/presigned_post",
            data={"filename": path.name},
        )

    presigned_data = response.get("data", {})
    s3_url = presigned_data.get("action")
    image_url = presigned_data.get("url")
    post_fields = presigned_data.get("post", {})

    if not s3_url or not image_url or not post_fields:
        raise NoteAPIError(
            code=ErrorCode.API_ERROR,
            message="Failed to get presigned URL for image upload",
            details={},
        )

    # Step 2: Upload file directly to S3
    with open(file_path, "rb") as f:
        file_content = f.read()

    # Article 6: Validate required S3 presigned POST fields
    required_s3_fields = [
        "key",
        "policy",
        "x-amz-credential",
        "x-amz-algorithm",
        "x-amz-date",
        "x-amz-signature",
    ]
    for field in required_s3_fields:
        if not post_fields.get(field):
            raise NoteAPIError(
                code=ErrorCode.API_ERROR,
                message=f"Presigned POST missing required S3 field: {field}",
                details={"missing_field": field},
            )

    # Build multipart form data with S3 required fields
    # Order matters for S3 - policy fields first, then file
    files_data = {key: (None, str(value)) for key, value in post_fields.items()}


    # Determine content type
    content_type = CONTENT_TYPE_MAP.get(path.suffix.lower(), "application/octet-stream")

    # Add file last (S3 requirement)
    files_data["file"] = (path.name, file_content, content_type)

    async with httpx.AsyncClient() as http_client:
        s3_response = await http_client.post(s3_url, files=files_data)

        if not s3_response.is_success:
            raise NoteAPIError(
                code=ErrorCode.API_ERROR,
                message=f"Failed to upload image to S3: {s3_response.status_code}",
                details={"status": s3_response.status_code},
            )

    # key is validated above in required_s3_fields check
    return Image(
        key=str(post_fields["key"]),
        url=image_url,
        original_path=file_path,
        size_bytes=file_size,
        uploaded_at=int(time.time()),
        image_type=ImageType.BODY,
    )

