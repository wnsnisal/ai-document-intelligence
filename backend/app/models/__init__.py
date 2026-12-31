"""Import every model here so Alembic autogenerate can see its table."""

from app.models.conversation import Conversation, Message
from app.models.document import Document, DocumentChunk, DocumentPage

__all__ = ["Conversation", "Document", "DocumentChunk", "DocumentPage", "Message"]
