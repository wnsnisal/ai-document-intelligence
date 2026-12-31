from fastapi import APIRouter, HTTPException, status

from app.routers.dependencies import DbSession
from app.schemas.search import SearchRequest, SearchResult
from app.services import search as search_service
from app.services.gemini import AIServiceError

router = APIRouter(prefix="/search", tags=["search"])


@router.post("")
def search(payload: SearchRequest, db: DbSession) -> list[SearchResult]:
    """Find the indexed text closest in meaning to the query."""
    try:
        return search_service.search_chunks(
            db, payload.query, payload.limit, payload.document_id
        )
    except AIServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
