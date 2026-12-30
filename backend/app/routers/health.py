from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.services import health as health_service

router = APIRouter(prefix="/health", tags=["health"])


@router.get("")
async def health_check():
    return {"status": "ok"}


# Plain `def`: the DB driver is synchronous, so FastAPI runs this in a threadpool
# instead of blocking the event loop.
@router.get("/db")
def database_health_check(db: Annotated[Session, Depends(get_db)]) -> dict[str, str]:
    if not health_service.is_database_available(db):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database unavailable",
        )
    return {"database": "ok"}
