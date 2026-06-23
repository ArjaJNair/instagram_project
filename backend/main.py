"""
main.py — FastAPI application entry point.
"""
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from .api import router

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(
    title="Instagram Clone API",
    version="2.0",
    description=(
        "A fully async Instagram-clone REST API built with FastAPI + SQLAlchemy. "
        "Supports users, posts, stories, reels, comments, likes, hashtags, "
        "follows, notifications, and JWT authentication."
    ),
    contact={"name": "ArjaJNair"},
    license_info={"name": "MIT"},
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)

FRONTEND_DIR = BASE_DIR.parent / "frontend"


@app.get("/", tags=["UI"], include_in_schema=False)
async def home():
    index_file = FRONTEND_DIR / "index.html"
    if not index_file.exists():
        raise HTTPException(status_code=404, detail="Frontend index.html not found")
    return FileResponse(index_file)


@app.get("/{full_path:path}", tags=["UI"], include_in_schema=False)
async def serve_static(full_path: str):
    file_path = FRONTEND_DIR / full_path
    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path)


# The backend now serves API endpoints and frontend static files from the root.
