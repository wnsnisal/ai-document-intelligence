import logging
from functools import lru_cache

import httpx
from google import genai
from google.genai import errors, types

from app.core.config import settings
from app.models.document import EMBEDDING_DIMENSIONS

logger = logging.getLogger(__name__)

# Vectors from different models cannot be compared: after changing the model,
# every document must be indexed again.
MODEL = "gemini-embedding-2"
BATCH_SIZE = 50


class EmbeddingError(Exception):
    """Embeddings are not available. The message is safe to show to the client."""


def embed_chunks(title: str, chunks: list[str]) -> list[list[float]]:
    """Return one vector per chunk, in the same order."""
    texts = [f"title: {title} | text: {chunk}" for chunk in chunks]
    vectors = []
    for start in range(0, len(texts), BATCH_SIZE):
        vectors.extend(_embed(texts[start : start + BATCH_SIZE]))
    return vectors


def embed_query(query: str) -> list[float]:
    return _embed([f"task: search result | query: {query}"])[0]


@lru_cache
def _get_client() -> genai.Client:
    if not settings.gemini_api_key:
        raise EmbeddingError("GEMINI_API_KEY is not configured")
    return genai.Client(
        api_key=settings.gemini_api_key.get_secret_value(),
        http_options=types.HttpOptions(
            timeout=30_000,  # milliseconds
            # IPv4 only: httpx tries addresses one by one, so on a network with broken
            # IPv6 every address waits for the full timeout first.
            client_args={"transport": httpx.HTTPTransport(local_address="0.0.0.0")},
            retry_options=types.HttpRetryOptions(attempts=3),
        ),
    )


def _embed(texts: list[str]) -> list[list[float]]:
    client = _get_client()
    try:
        response = client.models.embed_content(
            model=MODEL,
            # One Content per text: plain strings would be merged into one vector.
            contents=[types.Content(parts=[types.Part(text=text)]) for text in texts],
            config=types.EmbedContentConfig(output_dimensionality=EMBEDDING_DIMENSIONS),
        )
    except errors.APIError as exc:
        logger.warning("Gemini embedding request failed: %s", exc)
        if exc.code == 429:
            raise EmbeddingError("Embedding rate limit reached, try later") from exc
        raise EmbeddingError("Embedding service rejected the request") from exc
    except httpx.HTTPError as exc:
        logger.warning("Could not reach Gemini: %s", exc)
        raise EmbeddingError("Embedding service is unreachable") from exc

    vectors = [embedding.values or [] for embedding in response.embeddings or []]
    if len(vectors) != len(texts) or any(
        len(vector) != EMBEDDING_DIMENSIONS for vector in vectors
    ):
        logger.error(
            "Gemini returned %d vectors for %d texts", len(vectors), len(texts)
        )
        raise EmbeddingError("Embedding service returned an unexpected response")
    return vectors
