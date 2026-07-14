"""
feature_extractor.py
─────────────────────
Thin wrapper around scikit-learn's TfidfVectorizer so training and inference
code share one construction path (and so the vectorizer's hyperparameters
live in one place).
"""
from sklearn.feature_extraction.text import TfidfVectorizer
import joblib


def build_vectorizer() -> TfidfVectorizer:
    return TfidfVectorizer(
        ngram_range=(1, 2),
        min_df=2,
        max_df=0.9,
        sublinear_tf=True,
        strip_accents="unicode",
    )


def save_vectorizer(vectorizer, path: str) -> None:
    joblib.dump(vectorizer, path)


def load_vectorizer(path: str):
    return joblib.load(path)
