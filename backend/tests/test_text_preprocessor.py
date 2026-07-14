import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ml.text_preprocessor import TextPreprocessor
from nlp.highlighter import find_suspicious_phrases, text_stats


def test_basic_clean_strips_html_and_urls():
    pre = TextPreprocessor()
    out = pre.basic_clean("<b>Hello</b> visit https://example.com now")
    assert "<b>" not in out
    assert "https://" not in out


def test_clean_for_model_lowercases_and_keeps_punctuation_signal():
    pre = TextPreprocessor()
    out = pre.clean_for_model("BREAKING NEWS!!!")
    assert out == out.lower()
    assert "!" in out


def test_validate_length_bounds():
    pre = TextPreprocessor()
    assert pre.validate_length("short", 20, 100)["valid"] is False
    assert pre.validate_length("x" * 30, 20, 100)["valid"] is True
    assert pre.validate_length("x" * 200, 20, 100)["valid"] is False


def test_suspicious_phrase_detection():
    phrases = find_suspicious_phrases("BREAKING: experts say this is shocking")
    categories = {p["category"] for p in phrases}
    assert "Sensationalism" in categories
    assert "Vague Authority" in categories


def test_text_stats_counts_exclamations():
    stats = text_stats("This is bad! Really bad!! Very bad!!!")
    assert stats["exclamation_marks"] == 6
    assert stats["word_count"] > 0
