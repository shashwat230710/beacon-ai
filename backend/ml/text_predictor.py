"""
text_predictor.py
───────────────────
Loads the trained TF-IDF + LinearSVC(calibrated) model and serves predictions,
combining the model's probability with the rule-based suspicious-phrase
highlighter to build the human-readable analysis report.
"""
import os
import sys
import time

import joblib

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from ml.text_preprocessor import TextPreprocessor
from nlp.highlighter import find_suspicious_phrases, text_stats


class TextPredictor:
    def __init__(self, model, vectorizer, metadata=None):
        self.model = model
        self.vectorizer = vectorizer
        self.metadata = metadata or {}
        self.preprocessor = TextPreprocessor()

    @classmethod
    def load(cls, model_path: str, vectorizer_path: str, metadata_path: str = None):
        model = joblib.load(model_path)
        vectorizer = joblib.load(vectorizer_path)
        metadata = {}
        if metadata_path and os.path.exists(metadata_path):
            import json
            with open(metadata_path) as f:
                metadata = json.load(f)
        return cls(model, vectorizer, metadata)

    def _averaged_coefficients(self):
        """CalibratedClassifierCV(LinearSVC, cv=3) fits 3 LinearSVC folds; we
        average their coef_ vectors to get one global weight per TF-IDF
        feature. Real coefficients from the real trained model — not a
        fabricated importance score."""
        if getattr(self, "_coef_cache", None) is not None:
            return self._coef_cache
        coefs = []
        for calibrated in self.model.calibrated_classifiers_:
            estimator = getattr(calibrated, "estimator", None) or getattr(calibrated, "base_estimator", None)
            if estimator is not None and hasattr(estimator, "coef_"):
                coefs.append(estimator.coef_[0])
        self._coef_cache = sum(coefs) / len(coefs) if coefs else None
        return self._coef_cache

    def top_features(self, text: str, top_n: int = 15) -> list:
        """Returns the top contributing n-grams for THIS specific input,
        signed positive (pushes toward Fake) or negative (pushes toward Real)."""
        coef = self._averaged_coefficients()
        if coef is None:
            return []
        cleaned = self.preprocessor.clean_for_model(text)
        vec = self.vectorizer.transform([cleaned])
        feature_names = self.vectorizer.get_feature_names_out()
        contributions = []
        for idx in vec.nonzero()[1]:
            contribution = float(vec[0, idx] * coef[idx])
            contributions.append({"term": feature_names[idx], "contribution": contribution})
        contributions.sort(key=lambda x: abs(x["contribution"]), reverse=True)
        return contributions[:top_n]

    def predict(self, text: str) -> dict:
        t0 = time.time()
        cleaned_model_input = self.preprocessor.clean_for_model(text)
        vec = self.vectorizer.transform([cleaned_model_input])

        proba = self.model.predict_proba(vec)[0]  # [P(real), P(fake)]
        p_real, p_fake = float(proba[0]), float(proba[1])

        label = "Fake" if p_fake >= p_real else "Real"
        confidence = round(max(p_fake, p_real) * 100, 1)

        phrases = find_suspicious_phrases(text)
        stats = text_stats(text)

        explanation = self._build_explanation(label, confidence, phrases, stats)

        return {
            "label": label,
            "confidence": confidence,
            "probability_fake": round(p_fake * 100, 1),
            "probability_real": round(p_real * 100, 1),
            "suspicious_phrases": phrases,
            "text_stats": stats,
            "explanation": explanation,
            "top_features": self.top_features(text),
            "processing_time_ms": round((time.time() - t0) * 1000, 1),
        }

    def _build_explanation(self, label, confidence, phrases, stats) -> str:
        if label == "Fake":
            base = (
                f"This text shows a {confidence}% match to stylistic patterns commonly "
                f"seen in misinformation."
            )
            if phrases:
                cats = sorted({p["category"] for p in phrases})
                base += f" Detected indicators: {', '.join(cats)}."
            if stats["exclamation_marks"] >= 3 or stats["uppercase_word_ratio_pct"] > 15:
                base += " The text also relies heavily on emphasis (capitalization/punctuation) rather than sourced detail."
            base += " This is a stylistic pattern match, not a fact-check — verify claims against primary sources."
            return base
        else:
            base = (
                f"This text reads as {confidence}% consistent with measured, sourced reporting style."
            )
            if not phrases:
                base += " No strong sensationalism, vague-authority, or urgency markers were detected."
            base += " Style alone doesn't guarantee accuracy — cross-check with primary sources when it matters."
            return base


def load_default() -> "TextPredictor":
    from config import config
    return TextPredictor.load(config.TEXT_MODEL_PATH, config.VECTORIZER_PATH, config.MODEL_METADATA_PATH)
