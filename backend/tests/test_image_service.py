"""Tests for image validation."""
import io

import pytest
from PIL import Image

from app.services import image_service
from app.services.image_service import ImageValidationError, validate_image_bytes


def _make_image_bytes(fmt: str = "JPEG", size=(200, 200), color="red") -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", size, color).save(buf, format=fmt)
    return buf.getvalue()


def test_valid_jpeg():
    data = _make_image_bytes("JPEG")
    result = validate_image_bytes(data, "photo.jpg")
    assert result.format_name == "JPEG"
    assert result.mime_type == "image/jpeg"
    assert result.width == 200


def test_valid_png():
    data = _make_image_bytes("PNG")
    result = validate_image_bytes(data, "photo.png")
    assert result.format_name == "PNG"
    assert result.mime_type == "image/png"


def test_valid_webp():
    data = _make_image_bytes("WEBP")
    result = validate_image_bytes(data, "photo.webp")
    assert result.format_name == "WEBP"


def test_invalid_format_gif():
    buf = io.BytesIO()
    Image.new("RGB", (100, 100), "blue").save(buf, format="GIF")
    with pytest.raises(ImageValidationError):
        validate_image_bytes(buf.getvalue(), "photo.gif")


def test_empty_file():
    with pytest.raises(ImageValidationError):
        validate_image_bytes(b"", "photo.jpg")


def test_non_image_bytes():
    with pytest.raises(ImageValidationError):
        validate_image_bytes(b"this is not an image", "photo.jpg")


def test_oversized_file():
    # Create an image that claims to be very large via file size.
    # We simulate by checking the MAX_FILE_BYTES guard with a big buffer.
    big = b"\x00" * (image_service.MAX_FILE_BYTES + 1)
    with pytest.raises(ImageValidationError):
        validate_image_bytes(big, "big.jpg")


def test_preprocess_downscales():
    data = _make_image_bytes("JPEG", size=(3000, 2000))
    processed = image_service.preprocess_for_gemini(data, max_dimension=1024)
    img = Image.open(io.BytesIO(processed))
    assert max(img.size) <= 1024
    assert img.format == "JPEG"


def test_format_file_size():
    assert image_service.format_file_size(500) == "500 B"
    assert "KB" in image_service.format_file_size(2048)
    assert "MB" in image_service.format_file_size(2 * 1024 * 1024)
