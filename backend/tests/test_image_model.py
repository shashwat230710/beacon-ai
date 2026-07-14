import io
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from PIL import Image

from ml.image_preprocessor import ImagePreprocessor
from ml.image_predictor import ImagePredictor


def _make_jpeg_bytes(size=(300, 200), color=(50, 50, 50)):
    img = Image.new("RGB", size, color)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=85)
    return buf.getvalue()


def test_validate_accepts_valid_jpg():
    pre = ImagePreprocessor()
    result = pre.validate(_make_jpeg_bytes(), "photo.jpg")
    assert result["valid"] is True
    assert result["metadata"]["width"] == 300


def test_validate_rejects_bad_extension():
    pre = ImagePreprocessor()
    result = pre.validate(_make_jpeg_bytes(), "photo.pdf")
    assert result["valid"] is False


def test_validate_rejects_undersized_image():
    pre = ImagePreprocessor()
    result = pre.validate(_make_jpeg_bytes(size=(10, 10)), "tiny.jpg")
    assert result["valid"] is False


def test_preprocess_for_model_shape_and_range():
    pre = ImagePreprocessor()
    img = Image.open(io.BytesIO(_make_jpeg_bytes())).convert("RGB")
    arr = pre.preprocess_for_model(img)
    assert arr.shape == (1, 224, 224, 3)
    assert arr.min() >= 0.0 and arr.max() <= 1.0


def test_image_predictor_returns_expected_keys():
    predictor = ImagePredictor()
    result = predictor.predict(_make_jpeg_bytes(), "photo.jpg")
    for key in ["label", "confidence", "visual_score", "heatmap_base64", "explanation"]:
        assert key in result
    assert result["label"] in ("Fake", "Real")
