from io import BytesIO

from fastapi.testclient import TestClient
from PIL import Image

from backend.app.main import app

client = TestClient(app)


def make_png() -> bytes:
    image = Image.new("RGB", (4, 4), color="green")
    output = BytesIO()
    image.save(output, format="PNG")
    return output.getvalue()


def test_predict_returns_explicit_mock_result() -> None:
    response = client.post(
        "/api/predict",
        files={"file": ("sample.png", make_png(), "image/png")},
    )

    assert response.status_code == 200
    result = response.json()
    assert result["label"] == "Recyclable"
    assert 0 <= result["confidence"] <= 100
    assert result["is_mock"] is True
    assert result["suggestion"]


def test_predict_rejects_unsupported_content_type() -> None:
    response = client.post(
        "/api/predict",
        files={"file": ("notes.txt", b"not an image", "text/plain")},
    )

    assert response.status_code == 415


def test_predict_rejects_invalid_image_bytes() -> None:
    response = client.post(
        "/api/predict",
        files={"file": ("broken.png", b"not a png", "image/png")},
    )

    assert response.status_code == 400


def test_predict_rejects_empty_file() -> None:
    response = client.post(
        "/api/predict",
        files={"file": ("empty.png", b"", "image/png")},
    )

    assert response.status_code == 400


def test_predict_rejects_oversized_file() -> None:
    response = client.post(
        "/api/predict",
        files={"file": ("large.png", b"x" * (10 * 1024 * 1024 + 1), "image/png")},
    )

    assert response.status_code == 413
