"""Step 1: read the blog posts and the profile/resume, split them into chunks, embed them, store them in Qdrant.

Run: python ingest.py
"""
import json
import subprocess
import uuid
from pathlib import Path

import yaml
from qdrant_client.models import Distance, PointStruct, VectorParams

from store import COLLECTION, EMBED_DIM, embed, get_qdrant

ROOT = Path(__file__).resolve().parent.parent
BLOG_DIR = ROOT / "src" / "content" / "blog"
PROFILE = ROOT / "src" / "data" / "profile.ts"
SITE_URL = "https://bharathshiva83.github.io/Bharath-Blog"
PAGE_FOR = {"personalInfo": "about", "projects": "projects"}  # every other profile section is on /resume/


def parse_post(text):
    """Split a Markdown file into its frontmatter (dict) and body (str)."""
    _, frontmatter, body = text.split("---", 2)
    return yaml.safe_load(frontmatter), body.strip()


def chunk_by_heading(body):
    """One chunk per '## ' section. The intro before the first heading is its own chunk."""
    # shortcut: no size cap per section, fine for short posts; split by paragraph if a section passes ~2000 chars
    chunks, current, in_code = [], [], False
    for line in body.splitlines():
        if line.startswith("```"):
            in_code = not in_code  # a '## ' inside a code block is not a heading
        if line.startswith("## ") and not in_code and current:
            chunks.append("\n".join(current).strip())
            current = []
        current.append(line)
    chunks.append("\n".join(current).strip())
    return [c for c in chunks if c]


def load_profile():
    """Read profile.ts through Node (the blog already needs it), so Python gets plain JSON."""
    js = f"import('{PROFILE.as_uri()}').then(m => console.log(JSON.stringify(m)))"
    out = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", "-e", js],
                         capture_output=True, text=True, encoding="utf-8", check=True)
    profile = json.loads(out.stdout)
    profile["personalInfo"].pop("phone", None)  # public chatbot: share email/LinkedIn, not the phone number
    return profile


def profile_chunks(profile):
    """One chunk per profile section, except experiences: one chunk per job, so each job is found on its own."""
    for key, value in profile.items():
        for item in (value if key == "experiences" else [value]):
            yield key, f"# Bharath's {key}\n\n" + yaml.safe_dump(item, sort_keys=False, allow_unicode=True)


def make_point(key, text, title, url):
    # same key -> same id, so re-running ingest overwrites instead of duplicating
    return {"id": str(uuid.uuid5(uuid.NAMESPACE_URL, key)), "text": text, "title": title, "url": url}


def main():
    points = []
    for path in sorted(BLOG_DIR.glob("*.md*")):
        meta, body = parse_post(path.read_text(encoding="utf-8"))
        for i, chunk in enumerate(chunk_by_heading(body)):
            # the title goes in the text so a section like "Pitfalls" still knows what post it is from
            points.append(make_point(f"{path.stem}#{i}", f"# {meta['title']}\n\n{chunk}",
                                     meta["title"], f"{SITE_URL}/blog/{path.stem}/"))

    for i, (key, text) in enumerate(profile_chunks(load_profile())):
        page = PAGE_FOR.get(key, "resume")
        points.append(make_point(f"profile:{key}#{i}", text, f"Bharath's {page.title()} page", f"{SITE_URL}/{page}/"))

    # shortcut: one embed call, Gemini takes up to 100 texts per call; batch when the blog passes ~100 chunks
    vectors = embed([p["text"] for p in points], "RETRIEVAL_DOCUMENT")

    db = get_qdrant()
    if db.collection_exists(COLLECTION):
        db.delete_collection(COLLECTION)  # start clean each run; step 4 (freshness) makes this incremental
    db.create_collection(COLLECTION, vectors_config=VectorParams(size=EMBED_DIM, distance=Distance.COSINE))
    db.upsert(COLLECTION, points=[
        PointStruct(id=p["id"], vector=v, payload={"text": p["text"], "title": p["title"], "url": p["url"]})
        for p, v in zip(points, vectors)
    ])
    print(f"Stored {len(points)} chunks from {len({p['url'] for p in points})} pages in '{COLLECTION}'.")


if __name__ == "__main__":
    main()
