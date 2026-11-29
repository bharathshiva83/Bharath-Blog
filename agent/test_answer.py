"""Checks citation parsing without calling any API. Run: python test_answer.py"""
from answer import pick_sources

payloads = [
    {"title": "A", "url": "/a/"},
    {"title": "A", "url": "/a/"},  # two chunks from the same post
    {"title": "B", "url": "/b/"},
]

assert pick_sources("Fact [1]. Another [2]. More [3].", payloads) == [("A", "/a/"), ("B", "/b/")]
assert pick_sources("Grouped [1, 3].", payloads) == [("A", "/a/"), ("B", "/b/")]
assert pick_sources("Bad citation [7] and [0].", payloads) == []  # out-of-range numbers are dropped
assert pick_sources("I don't know. That isn't covered in the blog.", payloads) == []
print("ok")
