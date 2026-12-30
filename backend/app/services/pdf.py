import logging
from io import BytesIO

from pypdf import PasswordType, PdfReader

logger = logging.getLogger(__name__)


class InvalidPdfError(Exception):
    """The PDF cannot be used. The message is safe to show to the client."""


def extract_page_texts(content: bytes) -> list[str]:
    """Return the text of each page, in order."""
    # Check the bytes, not the file name or Content-Type: the client controls those.
    if b"%PDF-" not in content[:1024]:
        raise InvalidPdfError("File is not a PDF")

    try:
        reader = PdfReader(BytesIO(content))
        # Some PDFs are encrypted but open with an empty password.
        needs_password = (
            reader.is_encrypted and reader.decrypt("") == PasswordType.NOT_DECRYPTED
        )
        texts = (
            []
            if needs_password
            else [_clean(page.extract_text()) for page in reader.pages]
        )
    except Exception as exc:
        # Broken PDFs can make the parser fail in many ways, not only with PyPdfError.
        logger.warning("Could not read PDF", exc_info=True)
        raise InvalidPdfError("PDF is damaged or cannot be read") from exc

    if needs_password:
        raise InvalidPdfError("PDF is password protected")
    if not any(texts):
        raise InvalidPdfError("PDF has no text (it may be a scanned image)")
    return texts


def _clean(text: str) -> str:
    # Postgres cannot store NUL characters or unpaired surrogates.
    return text.replace("\x00", "").encode("utf-8", "ignore").decode("utf-8").strip()
