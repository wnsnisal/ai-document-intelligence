import pytest
from sqlalchemy import func, select

from app.core.config import settings
from app.models import DocumentChunk, DocumentPage
from app.services import document as document_service
from tests.helpers import make_pdf


def count(db, model) -> int:
    return db.scalar(select(func.count()).select_from(model))


def stored_files(upload_dir) -> list:
    return list(upload_dir.iterdir()) if upload_dir.exists() else []


# --- create, read, update, delete


def test_create_and_get(client):
    created = client.post(
        "/documents", json={"title": "  Invoice ", "description": "January"}
    )

    assert created.status_code == 201
    body = created.json()
    assert body["title"] == "Invoice"
    assert body["description"] == "January"
    assert body["chunk_count"] == 0
    assert client.get(f"/documents/{body['id']}").json() == body


@pytest.mark.parametrize("title", ["", "   ", "x" * 256, None])
def test_create_rejects_a_bad_title(client, title):
    assert client.post("/documents", json={"title": title}).status_code == 422


def test_list_is_newest_first_and_paged(client):
    for title in ("one", "two", "three"):
        client.post("/documents", json={"title": title})

    def titles(query: str) -> list[str]:
        return [item["title"] for item in client.get(f"/documents{query}").json()]

    assert titles("") == ["three", "two", "one"]
    assert titles("?limit=2") == ["three", "two"]
    assert titles("?limit=2&offset=2") == ["one"]


@pytest.mark.parametrize("query", ["limit=0", "limit=101", "offset=-1"])
def test_list_rejects_bad_paging(client, query):
    assert client.get(f"/documents?{query}").status_code == 422


def test_update_changes_only_the_sent_fields(client):
    client.post("/documents", json={"title": "Old", "description": "Keep me"})

    updated = client.patch("/documents/1", json={"title": "New"}).json()
    assert (updated["title"], updated["description"]) == ("New", "Keep me")
    assert updated["updated_at"] > updated["created_at"]

    cleared = client.patch("/documents/1", json={"description": None}).json()
    assert (cleared["title"], cleared["description"]) == ("New", None)


def test_update_rejects_a_null_title(client):
    client.post("/documents", json={"title": "Old"})

    assert client.patch("/documents/1", json={"title": None}).status_code == 422


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("GET", "/documents/99"),
        ("DELETE", "/documents/99"),
        ("GET", "/documents/99/pages"),
        ("POST", "/documents/99/index"),
    ],
)
def test_missing_document_is_404(client, method, path):
    assert client.request(method, path).status_code == 404


@pytest.mark.parametrize("document_id", ["0", "abc", "99999999999"])
def test_invalid_id_is_422(client, document_id):
    assert client.get(f"/documents/{document_id}").status_code == 422


# --- upload


def test_upload_stores_the_file_the_pages_and_the_index(client, upload, upload_dir):
    response = upload("Hello page one", "", "Total is 500", filename="invoice.pdf")

    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "invoice"
    assert body["original_filename"] == "invoice.pdf"
    assert body["page_count"] == 3
    assert body["chunk_count"] == 2  # the empty page has nothing to index
    assert client.get("/documents/1/pages").json() == [
        {"page_number": 1, "text": "Hello page one"},
        {"page_number": 2, "text": ""},
        {"page_number": 3, "text": "Total is 500"},
    ]
    [stored] = stored_files(upload_dir)
    assert stored.stat().st_size == body["file_size"]


def test_upload_uses_the_given_title(upload):
    body = upload("text", title="  My title ", description=" About ").json()

    assert (body["title"], body["description"]) == ("My title", "About")


def test_upload_never_uses_the_client_file_name_on_disk(upload, upload_dir):
    assert upload("text", filename="../../evil.pdf").status_code == 201

    [stored] = stored_files(upload_dir)
    assert "evil" not in stored.name


def test_upload_rejects_a_file_that_is_not_a_pdf(client, db, upload_dir):
    response = client.post("/documents/upload", files={"file": ("a.pdf", b"text")})

    assert response.status_code == 422
    assert response.json()["detail"] == "File is not a PDF"
    assert client.get("/documents").json() == []
    assert stored_files(upload_dir) == []


def test_upload_rejects_a_large_file(client, monkeypatch, upload_dir):
    monkeypatch.setattr(settings, "max_upload_size_mb", 1)
    content = b"%PDF-1.7" + b"0" * 1024 * 1024

    response = client.post("/documents/upload", files={"file": ("a.pdf", content)})

    assert response.status_code == 413
    assert stored_files(upload_dir) == []


def test_upload_is_kept_when_indexing_fails(client, upload, fake_gemini):
    fake_gemini.will_fail(500)
    response = upload("Hello")
    assert response.status_code == 201
    assert response.json()["chunk_count"] == 0

    fake_gemini.error = None
    assert client.post("/documents/1/index").json()["chunk_count"] == 1
    assert client.get("/documents/1").json()["chunk_count"] == 1


def test_file_is_removed_when_the_database_fails(db, monkeypatch, upload_dir, tmp_path):
    source = tmp_path / "a.pdf"
    source.write_bytes(make_pdf("text"))

    def failing_commit():
        assert len(stored_files(upload_dir)) == 1  # the file was already written
        raise RuntimeError("database is down")

    monkeypatch.setattr(db, "commit", failing_commit)

    with source.open("rb") as file, pytest.raises(RuntimeError):
        document_service.create_document_from_pdf(db, file, filename="a.pdf")
    assert stored_files(upload_dir) == []


def test_delete_removes_the_file_pages_and_chunks(client, db, upload, upload_dir):
    upload("Hello")
    assert (count(db, DocumentPage), count(db, DocumentChunk)) == (1, 1)

    assert client.delete("/documents/1").status_code == 204

    assert client.get("/documents/1").status_code == 404
    assert (count(db, DocumentPage), count(db, DocumentChunk)) == (0, 0)
    assert stored_files(upload_dir) == []
