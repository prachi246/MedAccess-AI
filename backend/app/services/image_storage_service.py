
"""Local image storage for MedAccess."""
from pathlib import Path
from typing import Optional

# Stores images in backend/uploads/
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"

ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


def save_image(
    user_id: str,
    analysis_id: str,
    file_bytes: bytes,
    mime_type: str,
) -> str:
    """Save an uploaded image locally and return its API URL."""
    if mime_type not in ALLOWED_TYPES:
        raise ValueError("Unsupported image type.")

    if not user_id or not analysis_id:
        raise ValueError("Invalid image owner or analysis ID.")

    extension = ALLOWED_TYPES[mime_type]
    user_folder = UPLOAD_DIR / user_id
    user_folder.mkdir(parents=True, exist_ok=True)

    image_path = user_folder / f"{analysis_id}{extension}"
    image_path.write_bytes(file_bytes)

    return f"/api/analyses/{analysis_id}/image"


def get_image(user_id: str, analysis_id: str) -> Optional[bytes]:
    """Retrieve a user's locally stored image."""
    if not user_id or not analysis_id:
        return None

    user_folder = UPLOAD_DIR / user_id

    for extension in ALLOWED_TYPES.values():
        image_path = user_folder / f"{analysis_id}{extension}"
        if image_path.is_file():
            return image_path.read_bytes()

    return None


def delete_image(user_id: str, analysis_id: str) -> None:
    """Delete a user's locally stored image."""
    if not user_id or not analysis_id:
        return

    user_folder = UPLOAD_DIR / user_id

    for extension in ALLOWED_TYPES.values():
        image_path = user_folder / f"{analysis_id}{extension}"
        if image_path.is_file():
            image_path.unlink()
