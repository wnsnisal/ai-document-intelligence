"""Shared fixtures: a separate Postgres database and a fake Gemini."""

import os

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, make_url, text

from app.core.config import BASE_DIR, settings

# Point the app at the test database. This must run before `app.db.session` is
# imported, because the engine is created at import time.
_dev_url = make_url(settings.database_url)
TEST_URL = make_url(
    os.environ.get("TEST_DATABASE_URL")
    or _dev_url.set(database=f"{_dev_url.database}_test")
)
if not (TEST_URL.database or "").endswith("_test"):
    raise RuntimeError("Tests erase all data: the database name must end in _test")
settings.database_url = TEST_URL.render_as_string(hide_password=False)
settings.gemini_api_key = None  # a test must never call the real API

from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.main import app
from app.services import gemini
from tests.helpers import FakeGemini, make_pdf


@pytest.fixture(scope="session")
def alembic_config() -> Config:
    return Config(BASE_DIR / "alembic.ini")


@pytest.fixture(scope="session")
def _database(alembic_config):
    """Create the test database if needed and bring it to the latest migration."""
    admin = create_engine(
        TEST_URL.set(database="postgres"),
        isolation_level="AUTOCOMMIT",
        connect_args={"connect_timeout": 5},
    )
    with admin.connect() as connection:
        exists = connection.scalar(
            text("SELECT 1 FROM pg_database WHERE datname = :name"),
            {"name": TEST_URL.database},
        )
        if not exists:
            connection.execute(text(f'CREATE DATABASE "{TEST_URL.database}"'))
    admin.dispose()
    command.upgrade(alembic_config, "head")


def _erase_all_rows() -> None:
    tables = ", ".join(table.name for table in Base.metadata.sorted_tables)
    with engine.begin() as connection:
        connection.execute(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))


@pytest.fixture
def db(_database):
    """A session on an empty database."""
    _erase_all_rows()
    with SessionLocal() as session:
        yield session


@pytest.fixture
def fake_gemini(monkeypatch) -> FakeGemini:
    fake = FakeGemini()
    monkeypatch.setattr(gemini, "get_client", lambda: fake)
    return fake


@pytest.fixture
def upload_dir(tmp_path, monkeypatch):
    path = tmp_path / "uploads"
    monkeypatch.setattr(settings, "upload_dir", path)
    return path


@pytest.fixture
def client(db, fake_gemini, upload_dir) -> TestClient:
    return TestClient(app)


@pytest.fixture
def upload(client):
    """Upload a PDF with the given page texts and return the response."""

    def _upload(*pages: str, filename: str = "sample.pdf", **form: str):
        return client.post(
            "/documents/upload",
            files={"file": (filename, make_pdf(*pages), "application/pdf")},
            data=form,
        )

    return _upload
