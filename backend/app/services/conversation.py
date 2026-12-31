from collections.abc import Sequence

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.conversation import Conversation, Message
from app.models.document import Document
from app.services import answering

# Enough to understand a follow-up question, without sending the whole chat.
HISTORY_MESSAGES = 6


class DocumentNotFoundError(Exception):
    """The document to talk about does not exist."""


class ConversationNotFoundError(Exception):
    """The conversation was deleted while the answer was being written."""


def create_conversation(db: Session, document_id: int | None) -> Conversation:
    if document_id is not None and db.get(Document, document_id) is None:
        raise DocumentNotFoundError("Document not found")
    conversation = Conversation(document_id=document_id)
    db.add(conversation)
    db.commit()
    return conversation


def list_conversations(db: Session, limit: int, offset: int) -> Sequence[Conversation]:
    """Return one page of conversations, most recently used first."""
    query = (
        select(Conversation)
        .order_by(Conversation.updated_at.desc(), Conversation.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return db.scalars(query).all()


def get_conversation(db: Session, conversation_id: int) -> Conversation | None:
    return db.get(Conversation, conversation_id)


def delete_conversation(db: Session, conversation: Conversation) -> None:
    db.delete(conversation)
    db.commit()


def list_messages(
    db: Session, conversation: Conversation, limit: int, offset: int
) -> Sequence[Message]:
    """Return one page of messages, oldest first."""
    query = (
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.id)
        .limit(limit)
        .offset(offset)
    )
    return db.scalars(query).all()


def send_message(db: Session, conversation: Conversation, question: str) -> Message:
    """Answer a question using the conversation so far, and save both messages.

    Raises `gemini.AIServiceError`; nothing is saved then, so the client can retry.
    """
    conversation_id = conversation.id
    history = [
        (message.role, message.content)
        for message in _recent_messages(db, conversation_id)
    ]
    # Search needs a question that makes sense alone: "Can I move them?" finds nothing.
    standalone_question = (
        answering.rewrite_question(question, history) if history else question
    )
    reply = answering.answer_question(db, standalone_question, conversation.document_id)

    # The answer took seconds: check the conversation still exists, and lock it so
    # messages sent at the same time are saved one pair after the other.
    locked = db.get(
        Conversation, conversation_id, with_for_update=True, populate_existing=True
    )
    if locked is None:
        raise ConversationNotFoundError("Conversation not found")
    locked.title = locked.title or question[:255]
    locked.updated_at = func.now()
    answer = Message(
        conversation_id=conversation_id,
        role="assistant",
        content=reply.answer,
        found=reply.found,
        sources=[source.model_dump() for source in reply.sources],
    )
    db.add_all(
        [
            Message(
                conversation_id=conversation_id,
                role="user",
                content=question,
                sources=[],
            ),
            answer,
        ]
    )
    db.commit()
    return answer


def _recent_messages(db: Session, conversation_id: int) -> list[Message]:
    """Return the latest messages, oldest first."""
    query = (
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.id.desc())
        .limit(HISTORY_MESSAGES)
    )
    return list(reversed(db.scalars(query).all()))
