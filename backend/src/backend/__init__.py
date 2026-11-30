import os

import uvicorn


def main() -> None:
    """Start the FastAPI application with Uvicorn."""
    port = int(os.getenv("BACKEND_PORT", "8000"))
    uvicorn.run("backend.main:app", host="0.0.0.0", port=port)
