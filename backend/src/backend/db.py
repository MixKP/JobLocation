import os
from collections.abc import Iterator
from contextlib import contextmanager

import psycopg
from psycopg.rows import dict_row

SEED_JOBS = [
    (
        "Backend Engineer (FastAPI)",
        "Siam Tech Labs",
        "Bangkok - Sukhumvit",
        13.7367,
        100.5608,
        "Hybrid",
        "65,000 - 95,000 THB",
    ),
    (
        "Frontend Developer (React)",
        "Lanna Digital",
        "Chiang Mai - Nimman",
        18.7983,
        98.9675,
        "Onsite",
        "45,000 - 70,000 THB",
    ),
    (
        "Full-Stack Engineer",
        "Andaman Cloud",
        "Phuket - Mueang",
        7.8804,
        98.3923,
        "Remote",
        "60,000 - 90,000 THB",
    ),
    (
        "Data & GIS Analyst",
        "Isan GeoTech",
        "Khon Kaen - Mueang",
        16.4419,
        102.8359,
        "Hybrid",
        "40,000 - 65,000 THB",
    ),
    (
        "DevOps / Infrastructure Engineer",
        "EEC Robotics",
        "Rayong - Map Ta Phut",
        12.7086,
        101.1479,
        "Onsite",
        "70,000 - 110,000 THB",
    ),
]


def get_database_url() -> str:
    """Return the PostgreSQL connection string from the environment."""
    url = os.getenv("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL environment variable is not set")
    return url


@contextmanager
def get_connection() -> Iterator[psycopg.Connection]:
    """Yield a PostgreSQL connection with dict row factory."""
    with psycopg.connect(
        get_database_url(),
        connect_timeout=5,
        row_factory=dict_row,
    ) as conn:
        yield conn


def init_db() -> None:
    """Create the jobs table and seed sample data if empty."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS jobs (
                    id SERIAL PRIMARY KEY,
                    title TEXT NOT NULL,
                    company TEXT NOT NULL,
                    location_name TEXT NOT NULL,
                    latitude DOUBLE PRECISION NOT NULL,
                    longitude DOUBLE PRECISION NOT NULL,
                    work_mode TEXT NOT NULL,
                    salary_range TEXT,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
            cur.execute("SELECT COUNT(*) AS count FROM jobs")
            row = cur.fetchone()
            if row and row["count"] == 0:
                cur.executemany(
                    """
                    INSERT INTO jobs (
                        title, company, location_name,
                        latitude, longitude, work_mode, salary_range
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """,
                    SEED_JOBS,
                )
        conn.commit()
