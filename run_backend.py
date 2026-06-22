"""Run the backend API server from the project root."""
import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "backend.main:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        reload_dirs=["backend"],
        reload_excludes=["venv", ".venv"],
        workers=1,
    )
