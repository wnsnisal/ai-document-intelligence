MAX_CHARS = 1000
OVERLAP_CHARS = 150


def split_text(
    text: str, max_chars: int = MAX_CHARS, overlap: int = OVERLAP_CHARS
) -> list[str]:
    """Split text into overlapping chunks, preferring natural break points.

    The overlap keeps a sentence that crosses a boundary searchable.
    """
    if not 0 <= overlap < max_chars // 2:
        raise ValueError("overlap must be less than half of max_chars")

    chunks = []
    start = 0
    while start < len(text):
        end = _find_break(text, start, max_chars)
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end == len(text):
            break
        start = _next_word(text, end - overlap, end)
    return chunks


def _find_break(text: str, start: int, max_chars: int) -> int:
    end = start + max_chars
    if end >= len(text):
        return len(text)
    # Best break first. Never shorter than half a chunk.
    for separator in ("\n\n", "\n", ". ", " "):
        position = text.rfind(separator, start + max_chars // 2, end)
        if position != -1:
            return position + len(separator)
    return end


def _next_word(text: str, position: int, limit: int) -> int:
    """Move forward to the start of a word, so a chunk does not begin mid-word."""
    for index in range(position, limit):
        if text[index].isspace():
            return index + 1
    return position
