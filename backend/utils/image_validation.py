from pathlib import Path
from PIL import Image

from config import ALLOWED_EXTENSIONS, MAX_FILE_SIZE


def validate_image_file(image_file):
    """
    Validate an uploaded image before saving/processing it.

    Checks:
    - File exists
    - Extension is allowed
    - File size is within the configured limit
    - File can actually be opened as an image
    """

    if image_file is None:
        return False, "No image file provided."

    if not image_file.filename:
        return False, "No image selected."

    extension = Path(image_file.filename).suffix.lower().lstrip(".")

    if extension not in ALLOWED_EXTENSIONS:
        allowed = ", ".join(sorted(ALLOWED_EXTENSIONS))
        return False, f"Unsupported image format. Allowed formats: {allowed}."

    # Check file size without permanently changing the stream position.
    image_file.seek(0, 2)
    file_size = image_file.tell()
    image_file.seek(0)

    if file_size == 0:
        return False, "The uploaded image is empty."

    if file_size > MAX_FILE_SIZE:
        max_mb = MAX_FILE_SIZE / (1024 * 1024)
        return False, f"Image is too large. Maximum size is {max_mb:.0f} MB."

    # Verify that the file is a valid image.
    try:
        image = Image.open(image_file)
        image.verify()
    except Exception:
        image_file.seek(0)
        return False, "The uploaded file is not a valid image."

    image_file.seek(0)

    return True, "Image is valid."