"""The web server: POST /chat, the chat widget script, and a test page.

Run: uvicorn app:app --reload   then open http://localhost:8000
"""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from answer import answer

PUBLIC = Path(__file__).parent / "public"  # on Vercel this folder is served by the CDN; locally by the routes below
app = FastAPI()

# the blog lives on another domain, so the browser needs permission to call this API from there
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:4321,https://bharathshiva83.github.io").split(","),
    allow_methods=["POST"],
    allow_headers=["Content-Type"],
)


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(max_length=2000)


class ChatRequest(BaseModel):
    # trust boundary: reject empty or huge input before it costs an LLM call
    question: str = Field(min_length=1, max_length=500)
    history: list[Turn] = Field(default=[], max_length=10)


@app.post("/chat")
def chat(req: ChatRequest, request: Request):
    reply, sources = answer(req.question, [t.model_dump() for t in req.history])
    # visitor log: shows up in the host's runtime logs (Vercel > Logs). Visitors are anonymous; this is all we can know.
    # shortcut: stdout only, lost after the host's retention window; store in a DB if you want long-term history
    h = request.headers
    print(json.dumps({
        "t": datetime.now(timezone.utc).isoformat(),
        "ip": h.get("x-forwarded-for", request.client.host if request.client else "").split(",")[0].strip(),
        "country": h.get("x-vercel-ip-country", ""),
        "city": h.get("x-vercel-ip-city", ""),
        "ua": h.get("user-agent", "")[:120],
        "q": req.question,
        "reply": reply[:300],
    }), flush=True)
    return {"reply": reply, "sources": [{"title": t, "url": u} for t, u in sources]}


@app.get("/widget.js")
def widget():
    return FileResponse(PUBLIC / "widget.js", media_type="text/javascript")


@app.get("/")
def page():
    return FileResponse(PUBLIC / "index.html")
