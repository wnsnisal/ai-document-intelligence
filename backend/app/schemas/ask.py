from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import MAX_INT
from app.schemas.search import SearchResult


class AskRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    question: str = Field(min_length=1, max_length=1000)
    document_id: int | None = Field(
        default=None, ge=1, le=MAX_INT, description="Use only this document"
    )


class AskResponse(BaseModel):
    answer: str
    found: bool = Field(description="False if the documents do not hold the answer")
    sources: list[SearchResult] = Field(description="The text the answer is based on")
