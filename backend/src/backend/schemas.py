import math
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator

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

    @field_validator("title", "company", "location_name", mode="before")
    @classmethod
    def strip_required_text(cls, value: object) -> object:
        """Strip whitespace so blank strings fail min_length validation."""
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("salary_range", mode="before")
    @classmethod
    def normalize_optional_text(cls, value: object) -> object:
        """Strip whitespace and convert empty salary_range to None."""
        if isinstance(value, str):
            stripped = value.strip()
            return stripped or None
        return value

    @field_validator("latitude", "longitude")
    @classmethod
    def validate_finite_coord(cls, value: float) -> float:
        """Ensure coordinates are finite numbers."""
        if not math.isfinite(value):
            raise ValueError("Coordinate must be a finite number")
        return value


class JobOut(JobCreate):
    """Job location record returned by the API."""

    id: int
    created_at: datetime
