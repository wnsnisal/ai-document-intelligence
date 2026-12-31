from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import MAX_INT


class IndexResult(BaseModel):
    document_id: int
    chunk_count: int


class SearchRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    query: str = Field(min_length=1, max_length=1000)
    limit: int = Field(default=5, ge=1, le=20)
    document_id: int | None = Field(
        default=None, ge=1, le=MAX_INT, description="Search only this document"
    )


class SearchResult(BaseModel):
    document_id: int
    document_title: str
    page_number: int
    text: str
    score: float = Field(description="Cosine similarity: higher is closer in meaning")
