import pytest

from app.services.pdf import InvalidPdfError, extract_page_texts
from tests.helpers import make_pdf


def test_returns_the_text_of_each_page():
    assert extract_page_texts(make_pdf("First", "", "Third")) == ["First", "", "Third"]


@pytest.mark.parametrize(
    ("content", "message"),
    [
        (b"", "not a PDF"),
        (b"just text", "not a PDF"),
        (b"%PDF-1.7\ngarbage", "damaged"),
        (make_pdf("secret", password="pw"), "password protected"),
        (make_pdf("", ""), "no text"),
    ],
    ids=["empty", "not-pdf", "damaged", "password", "no-text"],
)
def test_rejects_unusable_files(content, message):
    with pytest.raises(InvalidPdfError, match=message):
        extract_page_texts(content)
