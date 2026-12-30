import logging
from uuid import uuid4

from app.core.config import settings

logger = logging.getLogger(__name__)


def save_file(content: bytes, suffix: str) -> str:
    """Store the file and return its generated name.

    The name is random, never the client's file name, which could contain a path
    such as `../../.env` or overwrite another upload.
    """
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    stored_filename = f"{uuid4().hex}{suffix}"
    (settings.upload_dir / stored_filename).write_bytes(content)
    return stored_filename


def delete_file(stored_filename: str) -> None:
    try:
        (settings.upload_dir / stored_filename).unlink(missing_ok=True)
    except OSError:
        logger.exception("Could not delete stored file %s", stored_filename)
