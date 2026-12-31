from collections.abc import Sequence
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status

from app.models.conversation import Conversation, Message
from app.routers.dependencies import DbSession
from app.schemas.common import MAX_INT
from app.schemas.conversation import (
    ConversationCreate,
    ConversationRead,
    MessageCreate,
    MessageRead,
)
from app.services import conversation as conversation_service
from app.services.conversation import ConversationNotFoundError, DocumentNotFoundError
from app.services.gemini import AIServiceError

router = APIRouter(prefix="/conversations", tags=["conversations"])


def get_conversation_or_404(
    conversation_id: Annotated[int, Path(ge=1, le=MAX_INT)], db: DbSession
) -> Conversation:
    conversation = conversation_service.get_conversation(db, conversation_id)
    if conversation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found"
        )
    return conversation


ExistingConversation = Annotated[Conversation, Depends(get_conversation_or_404)]


@router.post("", response_model=ConversationRead, status_code=status.HTTP_201_CREATED)
def create_conversation(payload: ConversationCreate, db: DbSession) -> Conversation:
    """Start a conversation about one document, or about all of them."""
    try:
        return conversation_service.create_conversation(db, payload.document_id)
    except DocumentNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc


@router.get("", response_model=list[ConversationRead])
def list_conversations(
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0, le=MAX_INT)] = 0,
) -> Sequence[Conversation]:
    return conversation_service.list_conversations(db, limit, offset)


@router.get("/{conversation_id}", response_model=ConversationRead)
def get_conversation(conversation: ExistingConversation) -> Conversation:
    return conversation


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(conversation: ExistingConversation, db: DbSession) -> None:
    conversation_service.delete_conversation(db, conversation)


@router.get("/{conversation_id}/messages", response_model=list[MessageRead])
def list_messages(
    conversation: ExistingConversation,
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0, le=MAX_INT)] = 0,
) -> Sequence[Message]:
    return conversation_service.list_messages(db, conversation, limit, offset)


@router.post(
    "/{conversation_id}/messages",
    response_model=MessageRead,
    status_code=status.HTTP_201_CREATED,
)
def send_message(
    payload: MessageCreate, conversation: ExistingConversation, db: DbSession
) -> Message:
    """Ask a question. Returns the answer; both messages are saved."""
    try:
        return conversation_service.send_message(db, conversation, payload.question)
    except ConversationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except AIServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
