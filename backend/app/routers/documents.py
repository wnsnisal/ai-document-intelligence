from collections.abc import Sequence
from typing import Annotated

from fastapi import (
    APIRouter,
    Depends,
    Form,
    HTTPException,
    Path,
    Query,
    UploadFile,
    status,
)

from app.models.document import Document, DocumentPage
from app.routers.dependencies import DbSession
from app.schemas.common import MAX_INT
from app.schemas.document import (
    DocumentCreate,
    DocumentPageRead,
    DocumentRead,
    DocumentUpdate,
)
from app.schemas.search import IndexResult
from app.services import document as document_service
from app.services import search as search_service
from app.services.document import FileTooLargeError
from app.services.gemini import AIServiceError
from app.services.pdf import InvalidPdfError
from app.services.search import NoTextToIndexError

router = APIRouter(prefix="/documents", tags=["documents"])


def get_document_or_404(
    document_id: Annotated[int, Path(ge=1, le=MAX_INT)], db: DbSession
) -> Document:
    document = document_service.get_document(db, document_id)
    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Document not found"
        )
    return document


ExistingDocument = Annotated[Document, Depends(get_document_or_404)]


@router.post("", response_model=DocumentRead, status_code=status.HTTP_201_CREATED)
def create_document(payload: DocumentCreate, db: DbSession) -> Document:
    return document_service.create_document(db, payload)


@router.post(
    "/upload", response_model=DocumentRead, status_code=status.HTTP_201_CREATED
)
def upload_document(
    file: UploadFile,
    db: DbSession,
    title: Annotated[str | None, Form(max_length=255)] = None,
    description: Annotated[str | None, Form(max_length=5000)] = None,
) -> Document:
    """Create a searchable document from a PDF. The title defaults to the file name.

    If `chunk_count` is 0, indexing failed: call `POST /documents/{id}/index` later.
    """
    try:
        return document_service.create_document_from_pdf(
            db,
            file.file,
            filename=file.filename or "",
            title=title,
            description=description,
        )
    except FileTooLargeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE, detail=str(exc)
        ) from exc
    except InvalidPdfError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc


@router.get("", response_model=list[DocumentRead])
def list_documents(
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0, le=MAX_INT)] = 0,
) -> Sequence[Document]:
    return document_service.list_documents(db, limit, offset)


@router.get("/{document_id}", response_model=DocumentRead)
def get_document(document: ExistingDocument) -> Document:
    return document


@router.get("/{document_id}/pages", response_model=list[DocumentPageRead])
def list_document_pages(
    document: ExistingDocument,
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0, le=MAX_INT)] = 0,
) -> Sequence[DocumentPage]:
    """Return the extracted text, page by page."""
    return document_service.list_pages(db, document, limit, offset)


@router.post("/{document_id}/index")
def index_document(document: ExistingDocument, db: DbSession) -> IndexResult:
    """Make the document searchable. Safe to repeat: it replaces the old index."""
    try:
        chunk_count = search_service.index_document(db, document)
    except NoTextToIndexError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    except AIServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    return IndexResult(document_id=document.id, chunk_count=chunk_count)


@router.patch("/{document_id}", response_model=DocumentRead)
def update_document(
    payload: DocumentUpdate, document: ExistingDocument, db: DbSession
) -> Document:
    return document_service.update_document(db, document, payload)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(document: ExistingDocument, db: DbSession) -> None:
    document_service.delete_document(db, document)
