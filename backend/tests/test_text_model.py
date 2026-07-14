import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from config import config
from ml.text_predictor import TextPredictor

MODEL_EXISTS = os.path.exists(config.TEXT_MODEL_PATH)

pytestmark = pytest.mark.skipif(
    not MODEL_EXISTS,
    reason="Text model not trained yet — run `python -m ml.generate_dataset && python -m ml.text_model_trainer` first.",
)


@pytest.fixture(scope="module")
def predictor():
    return TextPredictor.load(config.TEXT_MODEL_PATH, config.VECTORIZER_PATH, config.MODEL_METADATA_PATH)


def test_predict_returns_expected_keys(predictor):
    result = predictor.predict("According to a report released Tuesday, the agency will review the budget.")
    for key in ["label", "confidence", "probability_fake", "probability_real",
                "suspicious_phrases", "text_stats", "explanation", "top_features"]:
        assert key in result


def test_predict_flags_sensational_style_as_fake(predictor):
    result = predictor.predict(
        "BREAKING: Scientists secretly plan to poison the water supply on purpose! "
        "Share before its deleted!!! Experts say this is happening right now."
    )
    assert result["label"] == "Fake"
    assert result["confidence"] > 50


def test_predict_flags_measured_style_as_real(predictor):
    result = predictor.predict(
        "According to a report released Tuesday, the agency will review the proposed "
        "budget for next year. The full report is available on the agency's website."
    )
    assert result["label"] == "Real"
    assert result["confidence"] > 50


def test_top_features_nonempty_for_matched_terms(predictor):
    result = predictor.predict(
        "BREAKING: insiders confirm shocking secret cover-up! Share before its deleted!!!"
    )
    assert len(result["top_features"]) > 0
