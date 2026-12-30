"""Import every model here so Alembic autogenerate can see its table."""

from app.models.document import Document, DocumentPage

__all__ = ["Document", "DocumentPage"]
