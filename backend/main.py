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


# The backend now serves only API endpoints. Static frontend hosting is handled separately.
