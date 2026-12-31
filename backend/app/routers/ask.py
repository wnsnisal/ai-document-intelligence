from fastapi import APIRouter, HTTPException, status

from app.routers.dependencies import DbSession
from app.schemas.ask import AskRequest, AskResponse
from app.services import answering
from app.services.gemini import AIServiceError

router = APIRouter(prefix="/ask", tags=["ask"])


@router.post("")
def ask(payload: AskRequest, db: DbSession) -> AskResponse:
    """Answer a question from the indexed documents, with the sources used."""
    try:
        return answering.answer_question(db, payload.question, payload.document_id)
    except AIServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
