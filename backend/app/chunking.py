import tiktoken

encoding = tiktoken.get_encoding("cl100k_base")

def chunk_text(text: str, max_tokens: int = 300, overlap: int = 50) -> list[str]:
    """
    Splits text into overlapping chunks by token count.
    Overlap keeps context from getting cut off mid-thought at chunk boundaries.
    """
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]

    chunks = []
    current_chunk = []
    current_tokens = 0

    for para in paragraphs:
        para_tokens = len(encoding.encode(para))

        if current_tokens + para_tokens > max_tokens and current_chunk:
            chunks.append("\n\n".join(current_chunk))
            # keep last paragraph for overlap continuity
            current_chunk = current_chunk[-1:] if overlap > 0 else []
            current_tokens = len(encoding.encode(current_chunk[0])) if current_chunk else 0

        current_chunk.append(para)
        current_tokens += para_tokens

    if current_chunk:
        chunks.append("\n\n".join(current_chunk))

    return chunks