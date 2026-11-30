from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)


def test_health_ok() -> None:
    """Health endpoint returns ok when database query succeeds."""
    mock_cursor = MagicMock()
    mock_conn = MagicMock()
    mock_conn.cursor.return_value.__enter__.return_value = mock_cursor

    with patch("backend.main.get_connection") as mock_get_conn:
        mock_get_conn.return_value.__enter__.return_value = mock_conn
        response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}


def test_create_job_validation_error_invalid_latitude() -> None:
    """Invalid latitude returns 422 validation error."""
    response = client.post(
        "/jobs",
        json={
            "title": "Engineer",
            "company": "Acme",
            "location_name": "Bangkok",
            "latitude": 999.0,
            "longitude": 100.5,
            "work_mode": "Hybrid",
        },
    )
    assert response.status_code == 422


def test_create_job_validation_error_blank_title() -> None:
    """Whitespace-only required fields return 422 validation error."""
    response = client.post(
        "/jobs",
        json={
            "title": "   ",
            "company": "Acme",
            "location_name": "Bangkok",
            "latitude": 13.75,
            "longitude": 100.5,
            "work_mode": "Hybrid",
        },
    )
    assert response.status_code == 422
