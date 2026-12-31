import logging

from google.genai import types

from app.models.document import EMBEDDING_DIMENSIONS
from app.services import gemini

logger = logging.getLogger(__name__)

# Vectors from different models cannot be compared: after changing the model,
# every document must be indexed again.
MODEL = "gemini-embedding-2"
BATCH_SIZE = 50


def embed_chunks(title: str, chunks: list[str]) -> list[list[float]]:
    """Return one vector per chunk, in the same order."""
    texts = [f"title: {title} | text: {chunk}" for chunk in chunks]
    vectors = []
    for start in range(0, len(texts), BATCH_SIZE):
        vectors.extend(_embed(texts[start : start + BATCH_SIZE]))
    return vectors


def embed_query(query: str) -> list[float]:
    return _embed([f"task: search result | query: {query}"])[0]


def _embed(texts: list[str]) -> list[list[float]]:
    client = gemini.get_client()
    with gemini.translate_errors():
        response = client.models.embed_content(
            model=MODEL,
            # One Content per text: plain strings would be merged into one vector.
            contents=[types.Content(parts=[types.Part(text=text)]) for text in texts],
            config=types.EmbedContentConfig(output_dimensionality=EMBEDDING_DIMENSIONS),
        )

    vectors = [embedding.values or [] for embedding in response.embeddings or []]
    if len(vectors) != len(texts) or any(
        len(vector) != EMBEDDING_DIMENSIONS for vector in vectors
    ):
        logger.error(
            "Gemini returned %d vectors for %d texts", len(vectors), len(texts)
        )
        raise gemini.AIServiceError("AI service returned an unexpected response")
    return vectors
