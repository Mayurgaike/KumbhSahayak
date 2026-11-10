import pytest
from fastapi.testclient import TestClient
import numpy as np
import cv2
import io
import os

from app.main import app, INTERNAL_SERVICE_KEY

client = TestClient(app)

def create_synthetic_image(width=100, height=100, color=(128, 128, 128)):
    """Creates a synthetic PNG image buffer."""
    img = np.full((height, width, 3), color, dtype=np.uint8)
    success, buffer = cv2.imencode('.png', img)
    return io.BytesIO(buffer.tobytes())

def test_health_check_public():
    """Health check must be accessible without S2S authentication."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["version"] == "2.0.0"

def test_s2s_auth_rejection():
    """Endpoints must reject requests without valid X-Service-Key."""
    # No header
    resp1 = client.post("/api/v1/faces/compare", json={"probe_embedding": [], "candidates": []})
    assert resp1.status_code == 401

    # Invalid header
    resp2 = client.post(
        "/api/v1/faces/compare",
        headers={"X-Service-Key": "wrong_key"},
        json={"probe_embedding": [], "candidates": []}
    )
    assert resp2.status_code == 401

def test_face_quality_check_no_face():
    """Quality check rejects blank image with NO_FACE_DETECTED."""
    img_buf = create_synthetic_image(150, 150, (120, 120, 120))
    files = {"photo": ("blank.png", img_buf, "image/png")}
    response = client.post(
        "/api/v1/faces/quality-check",
        headers={"X-Service-Key": INTERNAL_SERVICE_KEY},
        files=files
    )
    assert response.status_code == 200
    data = response.json()
    assert data["is_acceptable"] is False
    assert data["face_count"] == 0
    assert data["error_code"] == "NO_FACE_DETECTED"

def test_face_quality_check_too_dark():
    """Quality check flags very dark images."""
    dark_buf = create_synthetic_image(100, 100, (10, 10, 10))
    files = {"photo": ("dark.png", dark_buf, "image/png")}
    response = client.post(
        "/api/v1/faces/quality-check",
        headers={"X-Service-Key": INTERNAL_SERVICE_KEY},
        files=files
    )
    assert response.status_code == 200
    data = response.json()
    assert data["is_acceptable"] is False
    assert data["brightness_score"] < 40.0

def test_compare_embeddings_calibration_and_bands():
    """Tests 128D embedding vector distance and band classification."""
    probe = [0.1] * 128

    # Identical candidate (distance 0 -> confidence 100%, HIGH)
    cand_identical = {"id": "case_exact", "embedding": [0.1] * 128}

    # Close candidate (distance approx 0.35 -> confidence > 80%, HIGH)
    cand_close_emb = [0.1] * 128
    cand_close_emb[0] = 0.45
    cand_close = {"id": "case_close", "embedding": cand_close_emb}

    # Moderate candidate (distance approx 0.60 -> confidence 75%, WEAK)
    cand_mid_emb = [0.1] * 128
    for i in range(10):
        cand_mid_emb[i] = 0.28
    cand_mid = {"id": "case_mid", "embedding": cand_mid_emb}

    # Distant candidate (large distance -> LOW)
    cand_far = {"id": "case_far", "embedding": [-0.5] * 128}

    payload = {
        "probe_embedding": probe,
        "candidates": [cand_identical, cand_close, cand_mid, cand_far],
        "high_threshold": 80.0,
        "low_threshold": 60.0
    }

    response = client.post(
        "/api/v1/faces/compare",
        headers={"X-Service-Key": INTERNAL_SERVICE_KEY},
        json=payload
    )
    assert response.status_code == 200
    data = response.json()
    matches = data["matches"]
    assert len(matches) == 4

    # Verification: identical match is 100% confidence
    assert matches[0]["id"] == "case_exact"
    assert matches[0]["confidence"] == 100.0
    assert matches[0]["band"] == "HIGH"

    # Close match is HIGH
    assert matches[1]["id"] == "case_close"
    assert matches[1]["band"] == "HIGH"

    # Far match is LOW
    assert matches[3]["id"] == "case_far"
    assert matches[3]["band"] == "LOW"

def test_camera_sighting_contract():
    """Verifies the camera sighting adapter contract."""
    valid_payload = {
        "camera_id": "CAM_RAM_GHAT_01",
        "timestamp": "2027-02-15T10:00:00Z",
        "face_crop": "/api/photos/dummy_photo_123",
        "embedding": [0.05] * 128
    }

    response = client.post(
        "/api/v1/sighting-sources/camera",
        headers={"X-Service-Key": INTERNAL_SERVICE_KEY},
        json=valid_payload
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["sighting"]["sourceType"] == "camera"
    assert data["sighting"]["status"] == "ready_for_matching"

def test_camera_sighting_invalid_embedding_dimensions():
    """Rejects camera sighting if embedding dimensions != 128."""
    invalid_payload = {
        "camera_id": "CAM_RAM_GHAT_01",
        "timestamp": "2027-02-15T10:00:00Z",
        "face_crop": "/api/photos/dummy_photo_123",
        "embedding": [0.05] * 64 # Invalid: only 64 dimensions!
    }

    response = client.post(
        "/api/v1/sighting-sources/camera",
        headers={"X-Service-Key": INTERNAL_SERVICE_KEY},
        json=invalid_payload
    )
    assert response.status_code == 400

