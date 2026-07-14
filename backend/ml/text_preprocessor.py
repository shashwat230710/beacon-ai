"""
text_preprocessor.py
─────────────────────
Cleaning pipeline shared by training and inference. Keeping this identical
between train/predict paths is the #1 way real projects avoid train/serve
skew, so both text_model_trainer.py and text_predictor.py import THIS module
rather than rolling their own cleaning.
"""
import re
import string

_WHITESPACE_RE = re.compile(r"\s+")
_URL_RE = re.compile(r"https?://\S+|www\.\S+")
_HTML_TAG_RE = re.compile(r"<[^>]+>")


class TextPreprocessor:
    """Cleans raw text while preserving the stylistic signals (caps, punctuation)
    that the classifier and the suspicious-phrase highlighter both rely on."""

    def __init__(self, lowercase_for_model=True):
        self.lowercase_for_model = lowercase_for_model

    def basic_clean(self, text: str) -> str:
        """Strip HTML/URLs and normalize whitespace, but keep case/punctuation —
        used for display and for the stylistic feature extractors."""
        if not text:
            return ""
        text = _HTML_TAG_RE.sub(" ", text)
        text = _URL_RE.sub(" ", text)
        text = text.replace("\u200b", "")
        text = _WHITESPACE_RE.sub(" ", text).strip()
        return text

    def clean_for_model(self, text: str) -> str:
        """Aggressive cleaning fed into the TF-IDF vectorizer."""
        text = self.basic_clean(text)
        if self.lowercase_for_model:
            text = text.lower()
        # Keep basic punctuation like ! and ? since they carry signal for this
        # task, but drop the rest.
        keep = set("!?'" + string.ascii_lowercase + string.digits + " ")
        text = "".join(ch if ch in keep else " " for ch in text)
        text = _WHITESPACE_RE.sub(" ", text).strip()
        return text

    def word_count(self, text: str) -> int:
        text = self.basic_clean(text)
        return len(text.split()) if text else 0

    def sentence_count(self, text: str) -> int:
        text = self.basic_clean(text)
        if not text:
            return 0
        parts = re.split(r"[.!?]+", text)
        return len([p for p in parts if p.strip()])

    def validate_length(self, text: str, min_len: int, max_len: int) -> dict:
        cleaned = self.basic_clean(text)
        n = len(cleaned)
        if n < min_len:
            return {"valid": False, "error": f"Text too short. Minimum {min_len} characters."}
        if n > max_len:
            return {"valid": False, "error": f"Text too long. Maximum {max_len} characters."}
        return {"valid": True, "error": None}
