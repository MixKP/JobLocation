import os

import psycopg
from fastapi import FastAPI, HTTPException

app = FastAPI(title="Job Location API", root_path="/api")


def get_database_url() -> str:
    """Return the PostgreSQL connection string from the environment."""
    url = os.getenv("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL environment variable is not set")
    return url


@app.get("/health")
def health() -> dict[str, str]:
    """Check API and PostgreSQL database connectivity."""
    try:
        with psycopg.connect(get_database_url(), connect_timeout=3) as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1")
                cur.fetchone()
        return {"status": "ok", "database": "connected"}
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Database connection failed: {exc}",
        ) from exc
