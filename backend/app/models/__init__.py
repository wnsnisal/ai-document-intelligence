"""Import every model here so Alembic autogenerate can see its table."""

from app.models.document import Document, DocumentChunk, DocumentPage

__all__ = ["Document", "DocumentChunk", "DocumentPage"]
