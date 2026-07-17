import ollama

MODEL = "llama3.2:3b"

SYSTEM_PROMPT = """You are Cortex, an assistant that answers questions based ONLY on the provided context chunks.
Rules:
- Only use information from the given context. If the answer isn't in the context, say so clearly.
- Be concise and direct.
- When you use information from a chunk, refer to it naturally (e.g. "According to the document...").
"""

def generate_answer(question: str, context_chunks: list[dict]) -> str:
    context_text = "\n\n---\n\n".join(
        f"[Chunk {i+1} from {c['filename']}]\n{c['text']}"
        for i, c in enumerate(context_chunks)
    )

    user_prompt = f"""Context:
{context_text}

Question: {question}

Answer based only on the context above."""

    response = ollama.chat(
        model=MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
    )

    return response["message"]["content"]