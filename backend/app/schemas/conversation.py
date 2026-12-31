from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import MAX_INT
from app.schemas.search import SearchResult


class ConversationCreate(BaseModel):
    document_id: int | None = Field(
        default=None, ge=1, le=MAX_INT, description="Talk about only this document"
    )


class ConversationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str | None
    document_id: int | None
    created_at: datetime
    updated_at: datetime


class MessageCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    question: str = Field(min_length=1, max_length=1000)


class MessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: Literal["user", "assistant"]
    content: str
    found: bool | None
    sources: list[SearchResult]
    created_at: datetime
