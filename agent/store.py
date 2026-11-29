"""Shared pieces used by every step: the Gemini embedder and the Qdrant vector store."""
import os

from dotenv import load_dotenv
from google import genai
from google.genai import types
from qdrant_client import QdrantClient

load_dotenv()

COLLECTION = "blog"
EMBED_MODEL = os.getenv("EMBED_MODEL", "gemini-embedding-001")
EMBED_DIM = 768  # smaller than the 3072 default: cheaper to store, nearly as accurate


def embed(texts, task):
    """Turn texts into vectors. task is RETRIEVAL_DOCUMENT for blog chunks, RETRIEVAL_QUERY for questions."""
    client = genai.Client()  # reads GEMINI_API_KEY from the environment
    result = client.models.embed_content(
        model=EMBED_MODEL,
        contents=texts,
        config=types.EmbedContentConfig(task_type=task, output_dimensionality=EMBED_DIM),
    )
    return [e.values for e in result.embeddings]


def get_qdrant():
    """Qdrant Cloud when QDRANT_URL is set (deploy), otherwise a local folder (development)."""
    url = os.getenv("QDRANT_URL")
    if url:
        return QdrantClient(url=url, api_key=os.getenv("QDRANT_API_KEY"))
    return QdrantClient(path=os.path.join(os.path.dirname(__file__), "qdrant_data"))
