import logging

from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)


def is_database_available(db: Session) -> bool:
    try:
        db.execute(text("SELECT 1"))
    except OperationalError as exc:
        logger.warning("Database health check failed: %s", exc)
        return False
    return True
