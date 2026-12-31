import logging
from collections.abc import Sequence
from pathlib import PurePath
from typing import BinaryIO

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.document import Document, DocumentPage
from app.schemas.document import DocumentCreate, DocumentUpdate
from app.services import pdf, search, storage
from app.services.gemini import AIServiceError

logger = logging.getLogger(__name__)


class FileTooLargeError(Exception):
    """The upload is over the size limit. The message is safe to show to the client."""


def create_document(db: Session, data: DocumentCreate) -> Document:
    document = Document(**data.model_dump())
    db.add(document)
    db.commit()
    return document


def create_document_from_pdf(
    db: Session,
    file: BinaryIO,
    filename: str,
    title: str | None = None,
    description: str | None = None,
) -> Document:
    """Extract the text, store the file, save everything, then index the text.

    If only indexing fails, the document is kept with a `chunk_count` of 0.

    Raises `FileTooLargeError` or `pdf.InvalidPdfError` if the file cannot be used.
    """
    content = _read_limited(file)
    page_texts = pdf.extract_page_texts(content)
    document = Document(
        title=_strip(title) or PurePath(filename).stem[:255] or "Untitled",
        description=_strip(description),
        original_filename=filename[-255:],
        stored_filename=storage.save_file(content, suffix=".pdf"),
        file_size=len(content),
        page_count=len(page_texts),
        pages=[
            DocumentPage(page_number=number, text=text)
            for number, text in enumerate(page_texts, start=1)
        ],
    )
    try:
        db.add(document)
        db.commit()
    except Exception:
        # Do not leave a file behind that no row points to.
        storage.delete_file(document.stored_filename)
        raise
    try:
        search.index_document(db, document)
    except AIServiceError as exc:
        logger.warning("Document %d was saved but not indexed: %s", document.id, exc)
    return document


def list_documents(db: Session, limit: int, offset: int) -> Sequence[Document]:
    """Return one page of documents, newest first."""
    query = select(Document).order_by(Document.id.desc()).limit(limit).offset(offset)
    return db.scalars(query).all()


def get_document(db: Session, document_id: int) -> Document | None:
    return db.get(Document, document_id)


def list_pages(
    db: Session, document: Document, limit: int, offset: int
) -> Sequence[DocumentPage]:
    query = (
        select(DocumentPage)
        .where(DocumentPage.document_id == document.id)
        .order_by(DocumentPage.page_number)
        .limit(limit)
        .offset(offset)
    )
    return db.scalars(query).all()


def update_document(db: Session, document: Document, data: DocumentUpdate) -> Document:
    # exclude_unset: skip fields the client did not send, so they keep their value.
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(document, field, value)
    db.commit()
    return document


def delete_document(db: Session, document: Document) -> None:
    stored_filename = document.stored_filename
    db.delete(document)
    db.commit()
    if stored_filename:
        storage.delete_file(stored_filename)


def _read_limited(file: BinaryIO) -> bytes:
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    # One extra byte is enough to detect a file over the limit without loading it all.
    content = file.read(max_bytes + 1)
    if len(content) > max_bytes:
        raise FileTooLargeError(f"File is larger than {settings.max_upload_size_mb} MB")
    return content


def _strip(value: str | None) -> str | None:
    return value.strip() if value else None
