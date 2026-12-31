import pytest

from app.services.chunking import split_text


@pytest.mark.parametrize("text", ["", "   \n  "])
def test_empty_text_has_no_chunks(text):
    assert split_text(text) == []


def test_short_text_is_one_chunk():
    assert split_text("  Hello world.  ") == ["Hello world."]


@pytest.mark.parametrize(
    "text",
    [
        "One sentence here. " * 200,
        "word " * 1000,
        "\n\n".join(f"Paragraph {n}. " * 10 for n in range(40)),
        "මේක සිංහල වාක්‍යයක්. " * 200,
    ],
)
def test_long_text_keeps_every_word_within_the_limit(text):
    chunks = split_text(text)

    assert len(chunks) > 1
    assert all(len(chunk) <= 1000 for chunk in chunks)
    assert set(text.split()) == {word for chunk in chunks for word in chunk.split()}


def test_text_without_spaces_is_still_split():
    chunks = split_text("x" * 2500)

    assert all(len(chunk) <= 1000 for chunk in chunks)
    assert sum(len(chunk) for chunk in chunks) >= 2500


def test_neighbouring_chunks_overlap():
    first, second = split_text(" ".join(f"w{n}" for n in range(300)))[:2]

    assert second.split()[0] in first.split()


def test_prefers_to_break_between_paragraphs():
    text = "a" * 700 + "\n\n" + "b" * 700

    assert split_text(text)[0] == "a" * 700


def test_overlap_must_be_smaller_than_half_a_chunk():
    with pytest.raises(ValueError, match="overlap"):
        split_text("text", max_chars=100, overlap=50)
