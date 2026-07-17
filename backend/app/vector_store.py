import chromadb
from sentence_transformers import SentenceTransformer

# Load once at startup — this model turns text into vectors we can search over
embedder = SentenceTransformer("all-MiniLM-L6-v2")

# Persistent local Chroma store — writes to disk so data survives restarts
chroma_client = chromadb.PersistentClient(path="./chroma_db")
collection = chroma_client.get_or_create_collection(name="documents")


def embed_and_store(doc_id: str, filename: str, chunks: list[str]):
    """Embeds each chunk and stores it in Chroma, tagged with source filename + chunk index."""
    embeddings = embedder.encode(chunks).tolist()

    ids = [f"{doc_id}_{i}" for i in range(len(chunks))]
    metadatas = [{"filename": filename, "chunk_index": i} for i in range(len(chunks))]

    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=chunks,
        metadatas=metadatas,
    )


def search(query: str, top_k: int = 4):
    """Embeds the query and returns the top_k most similar chunks."""
    query_embedding = embedder.encode([query]).tolist()

    results = collection.query(
        query_embeddings=query_embedding,
        n_results=top_k,
    )

    return [
        {
            "text": doc,
            "filename": meta["filename"],
            "chunk_index": meta["chunk_index"],
        }
        for doc, meta in zip(results["documents"][0], results["metadatas"][0])
    ]