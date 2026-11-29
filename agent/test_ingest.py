"""Checks the chunker without calling any API. Run: python test_ingest.py"""
from ingest import chunk_by_heading, parse_post

post = """---
title: "Test"
tags: ["a"]
---
Intro text.

## First
One.

```python
## not a heading, just a code comment
```

## Second
Two.
"""

meta, body = parse_post(post)
assert meta == {"title": "Test", "tags": ["a"]}

chunks = chunk_by_heading(body)
assert len(chunks) == 3, chunks
assert chunks[0] == "Intro text."
assert chunks[1].startswith("## First") and "not a heading" in chunks[1]
assert chunks[2] == "## Second\nTwo."

from ingest import profile_chunks

profile = {"skills": [{"a": 1}, {"b": 2}], "experiences": [{"role": "X"}, {"role": "Y"}]}
keys = [key for key, _ in profile_chunks(profile)]
assert keys == ["skills", "experiences", "experiences"], keys  # one chunk per job, one per other section
print("ok")
