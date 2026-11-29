"""Ask a question and see which blog chunks are closest, with their similarity scores.

Run: python search.py "what is a circuit breaker?"
"""
import sys

from store import COLLECTION, embed, get_qdrant


def search(question, limit=3):
    vector = embed([question], "RETRIEVAL_QUERY")[0]
    return get_qdrant().query_points(COLLECTION, query=vector, limit=limit).points


if __name__ == "__main__":
    question = " ".join(sys.argv[1:]) or "What is a circuit breaker?"
    print(f"Q: {question}\n")
    for hit in search(question):
        print(f"{hit.score:.3f}  {hit.payload['title']}\n       {hit.payload['url']}")
        print("      ", hit.payload["text"][:160].replace("\n", " "), "...\n")
