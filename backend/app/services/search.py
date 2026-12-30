from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.document import Document, DocumentChunk, DocumentPage
from app.schemas.search import SearchResult
from app.services import chunking, embedding


class NoTextToIndexError(Exception):
    """The document has no extracted text."""


def index_document(db: Session, document: Document) -> int:
    """Chunk and embed a document, replacing any earlier chunks.

    Returns the number of chunks. Raises `NoTextToIndexError` or
    `embedding.EmbeddingError`; the earlier chunks are kept in both cases.
    """
    pages = db.scalars(
        select(DocumentPage)
        .where(DocumentPage.document_id == document.id)
        .order_by(DocumentPage.page_number)
    )
    # Pages are split one by one, so each chunk belongs to exactly one page.
    chunks = [
        (page.page_number, text)
        for page in pages
        for text in chunking.split_text(page.text)
    ]
    if not chunks:
        raise NoTextToIndexError("Document has no text to index")

    vectors = embedding.embed_chunks(document.title, [text for _, text in chunks])

    # Lock the row so two index requests cannot replace the chunks at the same time.
    db.refresh(document, with_for_update=True)
    db.execute(delete(DocumentChunk).where(DocumentChunk.document_id == document.id))
    db.add_all(
        DocumentChunk(
            document_id=document.id,
            chunk_index=index,
            page_number=page_number,
            text=text,
            embedding=vector,
        )
        for index, ((page_number, text), vector) in enumerate(
            zip(chunks, vectors, strict=True)
        )
    )
    db.commit()
    return len(chunks)


def search_chunks(
    db: Session, query: str, limit: int, document_id: int | None = None
) -> list[SearchResult]:
    """Return the chunks closest in meaning to the query, best first."""
    distance = DocumentChunk.embedding.cosine_distance(embedding.embed_query(query))
    statement = (
        select(DocumentChunk, Document.title, distance)
        .join(Document, Document.id == DocumentChunk.document_id)
        .order_by(distance)
        .limit(limit)
    )
    if document_id is not None:
        statement = statement.where(DocumentChunk.document_id == document_id)
    return [
        SearchResult(
            document_id=chunk.document_id,
            document_title=title,
            page_number=chunk.page_number,
            text=chunk.text,
            score=1 - chunk_distance,
        )
        for chunk, title, chunk_distance in db.execute(statement)
    ]
