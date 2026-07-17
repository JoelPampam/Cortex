# Cortex

Ask questions about a document and get answers grounded in cited source passages — not a black box, you can see exactly which chunk of text backed each claim.

## How it works

1. **Upload** — a PDF is parsed and split into overlapping chunks, split by paragraph boundaries rather than a fixed character count, so ideas aren't cut off mid-sentence.
2. **Embed** — each chunk is embedded locally with `sentence-transformers` and stored in a Chroma vector database.
3. **Ask** — a question is embedded the same way, the most similar chunks are retrieved, and a locally-running LLM (via Ollama) generates an answer using only that retrieved context.
4. **Cite** — every answer links back to the exact source chunk it was drawn from.

## Why these choices

- **Local embeddings + local inference (Ollama)** — no per-request API cost, no external latency, and the whole pipeline runs offline after setup.
- **Paragraph-based chunking with overlap** — preserves semantic boundaries instead of splitting mid-thought, which measurably improves retrieval quality over naive fixed-size chunking.
- **Source citations in the UI** — retrieval-augmented generation is only trustworthy if you can verify it; showing the retrieved chunk next to the answer makes that verification a first-class part of the UX.

## Stack

- **Backend:** FastAPI, ChromaDB, sentence-transformers, Ollama
- **Frontend:** Next.js, TypeScript, Tailwind CSS

## Running locally

**Backend**
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

Requires [Ollama](https://ollama.com) running locally with `llama3.2:3b` pulled.

## Screenshot

![Cortex UI](./Cortex.png)