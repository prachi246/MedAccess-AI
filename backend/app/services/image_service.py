"""
Image validation and preprocessing.

Uses Pillow + OpenCV to validate uploads and (optionally) normalize images
before sending them to Gemini Vision.
"""
from __future__ import annotations

import io
from dataclasses import dataclass
from typing import Optional

import cv2
import numpy as np
from PIL import Image, ImageOps

SUPPORTED_FORMATS = {"JPEG", "JPG", "PNG", "WEBP"}
SUPPORTED_MIME = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB
MAX_DIMENSION = 2048  # downscale longest side for Gemini to keep payloads small


class ImageValidationError(ValueError):
    """Raised when an uploaded file is not a valid, supported image."""


@dataclass
class ValidatedImage:
    raw_bytes: bytes  # original bytes
    mime_type: str
    format_name: str
    width: int
    height: int


def detect_mime(format_name: str) -> str:
    fmt = format_name.upper()
    if fmt in ("JPEG", "JPG"):
        return "image/jpeg"
    if fmt == "PNG":
        return "image/png"
    if fmt == "WEBP":
        return "image/webp"
    raise ImageValidationError(f"Unsupported image format: {format_name}")


def validate_image_bytes(file_bytes: bytes, declared_filename: str = "") -> ValidatedImage:
    """
    Validate raw upload bytes.

    Checks:
      * Non-empty file.
      * Within size limit.
      * Decodable by Pillow.
      * One of JPEG/PNG/WEBP.
    Returns a ValidatedImage with metadata.
    """
    if not file_bytes or len(file_bytes) == 0:
        raise ImageValidationError("The uploaded file is empty.")

    if len(file_bytes) > MAX_FILE_BYTES:
        raise ImageValidationError(
            f"The uploaded file is too large. Maximum allowed size is {MAX_FILE_BYTES // (1024 * 1024)} MB."
        )

    try:
        image = Image.open(io.BytesIO(file_bytes))
    except Exception as exc:  # Pillow raises a variety of errors
        raise ImageValidationError("The file could not be read as an image.") from exc

    # Capture the format before exif_transpose(), which returns a copy that does
    # not retain the original ``format`` attribute (Pillow >= 11).
    format_name = (image.format or "").upper()

    # Apply orientation and load pixels so we know the file is complete.
    try:
        image = ImageOps.exif_transpose(image)
        image.load()
    except Exception as exc:
        raise ImageValidationError("The image file appears to be corrupt or truncated.") from exc

    if format_name not in SUPPORTED_FORMATS:
        raise ImageValidationError(
            f"Unsupported image format '{format_name or 'unknown'}'. "
            f"Supported formats: JPG, JPEG, PNG, WEBP."
        )

    mime = detect_mime(format_name)
    width, height = image.size
    if width <= 0 or height <= 0:
        raise ImageValidationError("The image has invalid dimensions.")

    return ValidatedImage(
        raw_bytes=file_bytes,
        mime_type=mime,
        format_name=format_name,
        width=width,
        height=height,
    )


def preprocess_for_gemini(file_bytes: bytes, max_dimension: int = MAX_DIMENSION) -> bytes:
    """
    Optional preprocessing: normalize orientation and downscale the longest side
    to max_dimension. Returns JPEG bytes (Gemini accepts JPEG).

    Keeps the original aspect ratio. If the image is already small it is returned
    untouched (as JPEG).
    """
    image = Image.open(io.BytesIO(file_bytes))
    image = ImageOps.exif_transpose(image)
    image = image.convert("RGB")

    width, height = image.size
    longest = max(width, height)
    if longest > max_dimension:
        scale = max_dimension / longest
        image = image.resize(
            (max(1, int(width * scale)), max(1, int(height * scale))),
            Image.LANCZOS,
        )

    buffer = io.BytesIO()
    image.save(buffer, format="JPEG", quality=88)
    return buffer.getvalue()


def compute_image_stats(file_bytes: bytes) -> dict:
    """
    Lightweight OpenCV-derived stats used for logging / debugging, e.g. sharpness
    and brightness. Not used for scoring.
    """
    try:
        arr = np.frombuffer(file_bytes, dtype=np.uint8)
        decode = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if decode is None:
            return {"sharpness": None, "brightness": None}
        gray = cv2.cvtColor(decode, cv2.COLOR_BGR2GRAY)
        sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        brightness = float(gray.mean())
        return {"sharpness": round(sharpness, 2), "brightness": round(brightness, 2)}
    except Exception:
        return {"sharpness": None, "brightness": None}


def format_file_size(num_bytes: int) -> str:
    """Human-readable file size."""
    if num_bytes < 1024:
        return f"{num_bytes} B"
    if num_bytes < 1024 * 1024:
        return f"{num_bytes / 1024:.1f} KB"
    return f"{num_bytes / (1024 * 1024):.2f} MB"
