import pytest

from app.core.config import settings
from app.services import gemini


def test_finds_the_closest_page_first(client, upload):
    upload("Employees get annual leave", "Laptops are replaced often")

    results = client.post("/search", json={"query": "laptops replaced"}).json()

    assert [result["page_number"] for result in results] == [2, 1]
    assert results[0]["text"] == "Laptops are replaced often"
    assert results[0]["score"] > results[1]["score"]


def test_can_search_one_document(client, upload):
    upload("Parking costs five dollars")
    upload("Parking is free")

    results = client.post("/search", json={"query": "parking", "document_id": 1}).json()

    assert [result["document_id"] for result in results] == [1]


def test_limit(client, upload):
    upload("one", "two", "three")

    results = client.post("/search", json={"query": "one", "limit": 2}).json()

    assert len(results) == 2


def test_every_chunk_keeps_its_own_vector_across_batches(client, upload):
    upload(*[f"topic{number}" for number in range(1, 121)])

    for number in (1, 50, 51, 77, 120):
        [result] = client.post(
            "/search", json={"query": f"topic{number}", "limit": 1}
        ).json()
        assert result["page_number"] == number


def test_indexing_again_replaces_the_chunks(client, upload):
    upload("one", "two")

    assert client.post("/documents/1/index").json()["chunk_count"] == 2
    assert client.get("/documents/1").json()["chunk_count"] == 2


def test_failed_reindex_keeps_the_old_chunks(client, upload, fake_gemini):
    upload("one", "two")
    fake_gemini.will_fail(500)

    assert client.post("/documents/1/index").status_code == 503
    assert client.get("/documents/1").json()["chunk_count"] == 2


def test_document_without_text_cannot_be_indexed(client):
    client.post("/documents", json={"title": "No file"})

    assert client.post("/documents/1/index").status_code == 422


@pytest.mark.parametrize(
    ("code", "message"), [(429, "rate limit"), (500, "could not process")]
)
def test_gemini_errors_become_503(client, fake_gemini, code, message):
    fake_gemini.will_fail(code)

    response = client.post("/search", json={"query": "x"})

    assert response.status_code == 503
    assert message in response.json()["detail"]
    assert "fake error" not in response.text  # internal details stay in the log


def test_missing_api_key_is_reported(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", None)
    gemini.get_client.cache_clear()

    with pytest.raises(gemini.AIServiceError, match="not configured"):
        gemini.get_client()


def test_blank_query_is_rejected(client):
    assert client.post("/search", json={"query": "  "}).status_code == 422
