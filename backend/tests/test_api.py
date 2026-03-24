import os
from io import BytesIO

import pytest
from PIL import Image
from fastapi.testclient import TestClient

os.environ.setdefault("LOAD_MODEL_ON_STARTUP", "false")

from app.main import app, model_service, settings


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> TestClient:
    monkeypatch.setattr(model_service, "predict", lambda _: {
        "predicted_label": "Tuberculosis(TB)",
        "predicted_index": 1,
        "probabilities": {"normal": 0.12, "tb": 0.88},
        "confidence": 0.88,
        "model_name": "full_model_EfficientNet-B1.pt",
    })
    monkeypatch.setattr(model_service, "ensure_loaded", lambda: None)
    monkeypatch.setattr(model_service, "_model", object())
    return TestClient(app)


def _make_png_bytes() -> bytes:
    image = Image.new("RGB", (256, 256), color=(120, 120, 120))
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


def test_health_endpoint(client: TestClient) -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    payload = response.json()
    assert "status" in payload
    assert "model_loaded" in payload
    assert "device" in payload


def test_predict_success(client: TestClient) -> None:
    response = client.post(
        "/api/v1/predict",
        files={"image": ("test.png", _make_png_bytes(), "image/png")},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["predicted_label"] == "Tuberculosis(TB)"
    assert payload["predicted_index"] == 1
    assert "probabilities" in payload
    assert "confidence" in payload
    assert "latency_ms" in payload


def test_predict_rejects_invalid_content_type(client: TestClient) -> None:
    response = client.post(
        "/api/v1/predict",
        files={"image": ("bad.png", b"hello", "text/plain")},
    )

    assert response.status_code == 400
    payload = response.json()
    assert payload["error"]["code"] == "invalid_content_type"


def test_predict_rejects_oversized_file(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "max_upload_mb", 0)

    response = client.post(
        "/api/v1/predict",
        files={"image": ("test.png", _make_png_bytes(), "image/png")},
    )

    assert response.status_code == 413
    payload = response.json()
    assert payload["error"]["code"] == "file_too_large"
