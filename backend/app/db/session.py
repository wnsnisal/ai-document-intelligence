from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

# One engine per process: it owns the connection pool.
engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,  # replace stale connections, e.g. after a DB restart
    connect_args={"connect_timeout": 5},
)

SessionLocal = sessionmaker(bind=engine)


def get_db() -> Generator[Session]:
    """Provide one session per request and always close it afterwards."""
    with SessionLocal() as db:
        yield db
