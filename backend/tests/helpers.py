import re
from io import BytesIO
from types import SimpleNamespace

from google.genai import errors
from pypdf import PdfWriter
from pypdf.generic import DictionaryObject, NameObject, StreamObject

from app.models.document import EMBEDDING_DIMENSIONS


def make_pdf(*pages: str, password: str | None = None) -> bytes:
    """Build a real PDF with one line of text per page."""
    writer = PdfWriter()
    for text in pages:
        page = writer.add_blank_page(width=595, height=842)
        font = DictionaryObject(
            {
                NameObject("/Type"): NameObject("/Font"),
                NameObject("/Subtype"): NameObject("/Type1"),
                NameObject("/BaseFont"): NameObject("/Helvetica"),
            }
        )
        fonts = DictionaryObject({NameObject("/F1"): font})
        page[NameObject("/Resources")] = DictionaryObject({NameObject("/Font"): fonts})
        content = StreamObject()
        content.set_data(f"BT /F1 12 Tf 50 780 Td ({text}) Tj ET".encode())
        page[NameObject("/Contents")] = writer._add_object(content)
    if password:
        writer.encrypt(password, algorithm="AES-256")
    buffer = BytesIO()
    writer.write(buffer)
    return buffer.getvalue()


class FakeGemini:
    """Replaces the Gemini client.

    Embeddings count words, so texts that share words are close to each other.
    Text replies are queued with `will_reply`, in the order they will be asked for.
    """

    def __init__(self) -> None:
        self.models = self  # the real client is used as `client.models.<method>()`
        self.prompts: list[str] = []
        self.embedded: list[str] = []
        self.error: Exception | None = None
        self._replies: list[str] = []
        self._words: dict[str, int] = {}

    def will_reply(self, *replies: str) -> None:
        self._replies.extend(replies)

    def will_fail(self, code: int) -> None:
        self.error = errors.APIError(code, {"error": {"message": "fake error"}})

    def embed_content(self, *, model, contents, config):
        if self.error:
            raise self.error
        texts = [content.parts[0].text for content in contents]
        self.embedded.extend(texts)
        return SimpleNamespace(
            embeddings=[SimpleNamespace(values=self._vector(text)) for text in texts]
        )

    def generate_content(self, *, model, contents, config):
        if self.error:
            raise self.error
        self.prompts.append(contents)
        return SimpleNamespace(text=self._replies.pop(0))

    def _vector(self, text: str) -> list[float]:
        # Skip the "title: ... | text: " or "task: ... | query: " label.
        words = re.findall(r"\w+", re.split(r"\| (?:text|query): ", text)[-1].lower())
        vector = [0.001] * EMBEDDING_DIMENSIONS
        for word in words:
            # Every new word gets its own position, so words never collide.
            vector[self._words.setdefault(word, len(self._words))] += 1
        return vector
