"""Shared Gemini client and error handling."""

import logging
from collections.abc import Generator
from contextlib import contextmanager
from functools import lru_cache

import httpx
from google import genai
from google.genai import errors, types

from app.core.config import settings

logger = logging.getLogger(__name__)


class AIServiceError(Exception):
    """The AI service cannot be used. The message is safe to show to the client."""


@lru_cache
def get_client() -> genai.Client:
    if not settings.gemini_api_key:
        raise AIServiceError("GEMINI_API_KEY is not configured")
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


@contextmanager
def translate_errors() -> Generator[None]:
    """Turn Gemini and network errors into `AIServiceError`."""
    try:
        yield
    except errors.APIError as exc:
        logger.warning("Gemini request failed: %s", exc)
        if exc.code == 429:
            raise AIServiceError("AI service rate limit reached, try later") from exc
        raise AIServiceError("AI service could not process the request") from exc
    except httpx.HTTPError as exc:
        logger.warning("Could not reach Gemini: %s", exc)
        raise AIServiceError("AI service is unreachable") from exc
