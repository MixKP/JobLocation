from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

WorkMode = Literal["Onsite", "Hybrid", "Remote"]


class JobCreate(BaseModel):
    """Payload for creating a new job location."""

    title: str = Field(..., min_length=1, max_length=120)
    company: str = Field(..., min_length=1, max_length=120)
    location_name: str = Field(..., min_length=1, max_length=120)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    work_mode: WorkMode
    salary_range: str | None = Field(default=None, max_length=80)


class JobOut(JobCreate):
    """Job location record returned by the API."""

    id: int
    created_at: datetime
