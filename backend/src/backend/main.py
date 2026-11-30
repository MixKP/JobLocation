from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query, Response, status

from backend.db import get_connection, init_db
from backend.schemas import JobCreate, JobOut, WorkMode


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Initialize database schema and seed data on startup."""
    init_db()
    yield


app = FastAPI(title="Job Location API", root_path="/api", lifespan=lifespan)


@app.get("/health")
def health() -> dict[str, str]:
    """Check API and PostgreSQL database connectivity."""
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1")
                cur.fetchone()
        return {"status": "ok", "database": "connected"}
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database connection failed: {exc}",
        ) from exc


@app.get("/jobs", response_model=list[JobOut])
def list_jobs(
    q: str | None = Query(default=None, description="Search title, company, or location"),
    work_mode: WorkMode | None = Query(default=None, description="Filter by work mode"),
) -> list[JobOut]:
    """List job locations ordered by newest first."""
    clauses: list[str] = []
    params: list[object] = []

    if q:
        pattern = f"%{q.strip()}%"
        clauses.append("(title ILIKE %s OR company ILIKE %s OR location_name ILIKE %s)")
        params.extend([pattern, pattern, pattern])

    if work_mode:
        clauses.append("work_mode = %s")
        params.append(work_mode)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    query = f"""
        SELECT id, title, company, location_name, latitude, longitude,
               work_mode, salary_range, created_at
        FROM jobs
        {where_sql}
        ORDER BY id DESC
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, params)
            rows = cur.fetchall()
    return [JobOut(**row) for row in rows]


@app.post("/jobs", response_model=JobOut, status_code=status.HTTP_201_CREATED)
def create_job(payload: JobCreate) -> JobOut:
    """Create a new job location."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO jobs (
                    title, company, location_name,
                    latitude, longitude, work_mode, salary_range
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING id, title, company, location_name,
                          latitude, longitude, work_mode, salary_range, created_at
                """,
                (
                    payload.title.strip(),
                    payload.company.strip(),
                    payload.location_name.strip(),
                    payload.latitude,
                    payload.longitude,
                    payload.work_mode,
                    payload.salary_range.strip() if payload.salary_range else None,
                ),
            )
            row = cur.fetchone()
        conn.commit()
    return JobOut(**row)


@app.delete("/jobs/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(job_id: int) -> Response:
    """Delete a job location by ID."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM jobs WHERE id = %s RETURNING id", (job_id,))
            deleted = cur.fetchone()
        conn.commit()
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
