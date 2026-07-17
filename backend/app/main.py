from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uuid

from app.chunking import chunk_text
from app.pdf_utils import extract_text_from_pdf
from app.vector_store import embed_and_store, search
from app.llm import generate_answer

app = FastAPI(title="Cortex API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class AskRequest(BaseModel):
    question: str
    top_k: int = 4


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported right now")

    file_bytes = await file.read()
    text = extract_text_from_pdf(file_bytes)

    if not text.strip():
        raise HTTPException(status_code=400, detail="Couldn't extract any text from this PDF")

    chunks = chunk_text(text)
    doc_id = str(uuid.uuid4())

    embed_and_store(doc_id, file.filename, chunks)

    return {
        "doc_id": doc_id,
        "filename": file.filename,
        "num_chunks": len(chunks),
    }


@app.post("/ask")
async def ask_question(request: AskRequest):
    retrieved_chunks = search(request.question, top_k=request.top_k)

    if not retrieved_chunks:
        raise HTTPException(status_code=404, detail="No documents found. Upload something first.")

    answer = generate_answer(request.question, retrieved_chunks)

    return {
        "answer": answer,
        "sources": retrieved_chunks,
    }