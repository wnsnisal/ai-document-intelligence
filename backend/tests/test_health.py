from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.main import app


def test_health(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_database_health(client):
    assert client.get("/health/db").json() == {"database": "ok"}


def test_database_health_when_the_database_is_down(client, monkeypatch):
    # Port 1 is never a Postgres server, so the connection is refused.
    broken = create_engine("postgresql+psycopg://u:p@127.0.0.1:1/x")

    def broken_db():
        with Session(broken) as session:
            yield session

    monkeypatch.setitem(app.dependency_overrides, get_db, broken_db)

    assert client.get("/health/db").status_code == 503
    assert client.get("/health").status_code == 200
