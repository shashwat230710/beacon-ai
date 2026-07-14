import io
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from PIL import Image


def _jpeg_bytes():
    img = Image.new("RGB", (300, 200), (60, 60, 60))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def test_api_health(client):
    r = client.get("/api")
    assert r.status_code == 200
    assert r.get_json()["success"] is True


def test_predict_text_valid(client):
    r = client.post("/api/predict/text", json={
        "text": "According to a report released Tuesday, the agency will review the budget for next year."
    })
    assert r.status_code == 200
    body = r.get_json()
    assert body["result"]["label"] in ("Fake", "Real")


def test_predict_text_too_short(client):
    r = client.post("/api/predict/text", json={"text": "short"})
    assert r.status_code == 400


def test_predict_text_missing_field(client):
    r = client.post("/api/predict/text", json={})
    assert r.status_code == 422


def test_predict_image_missing_file(client):
    r = client.post("/api/predict/image")
    assert r.status_code == 422


def test_predict_image_valid(client):
    data = {"file": (io.BytesIO(_jpeg_bytes()), "test.jpg")}
    r = client.post("/api/predict/image", data=data, content_type="multipart/form-data")
    assert r.status_code == 200
    assert r.get_json()["result"]["label"] in ("Fake", "Real")


def test_predict_image_bad_extension(client):
    data = {"file": (io.BytesIO(b"not an image"), "test.txt")}
    r = client.post("/api/predict/image", data=data, content_type="multipart/form-data")
    assert r.status_code == 400


def test_feed_endpoint(client):
    r = client.get("/api/feed?limit=3")
    assert r.status_code == 200
    body = r.get_json()
    assert "items" in body and "pagination" in body


def test_feed_stats_endpoint(client):
    r = client.get("/api/feed/stats")
    assert r.status_code == 200
    assert "stats" in r.get_json()


def test_model_info_endpoint(client):
    r = client.get("/api/model/info")
    assert r.status_code == 200


def test_suspicious_phrases_endpoint(client):
    r = client.get("/api/suspicious-phrases")
    assert r.status_code == 200
    assert "phrases" in r.get_json()


def test_feedback_endpoint(client):
    r = client.post("/api/feedback", json={"correct": True, "input_mode": "text", "predicted_label": "Fake"})
    assert r.status_code == 200


def test_feedback_missing_field(client):
    r = client.post("/api/feedback", json={})
    assert r.status_code == 422


def test_video_url_returns_not_implemented_without_ytdlp(client):
    r = client.post("/api/predict/video-url", json={"url": "https://youtube.com/watch?v=abc123"})
    assert r.status_code in (501,)
