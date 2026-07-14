"""
highlighter.py
───────────────
Rule-based detector for stylistic markers commonly associated with
misinformation: sensationalism, vague-authority appeals, and emotional
manipulation/urgency language. This runs independently of the ML model and
powers the "SUSPICIOUS INDICATORS DETECTED" section of the analysis report
and the text-stats evidence panel.

This is intentionally transparent (a keyword/pattern matcher, not a black
box) so the UI's explanations stay honest about how a phrase was flagged.
"""
import re

SENSATIONAL_PHRASES = [
    "breaking", "shocking", "you won't believe", "exposed", "urgent",
    "this will change everything", "leaked", "the truth they don't want",
    "secretly", "cover-up", "collapse", "erase the evidence", "wake up",
]

VAGUE_AUTHORITY_PHRASES = [
    "experts say", "scientists agree", "insiders confirm", "sources close to",
    "anonymous officials", "many people are saying", "a doctor who wishes to remain anonymous",
    "studies show", "it is widely believed",
]

EMOTIONAL_PHRASES = [
    "share before it's deleted", "everyone needs to see this", "this is terrifying",
    "pass this along", "act now", "before it's too late", "they don't want you to know",
]

CATEGORY_MAP = {
    "sensational": ("Sensationalism", SENSATIONAL_PHRASES),
    "authority": ("Vague Authority", VAGUE_AUTHORITY_PHRASES),
    "emotional": ("Emotional Manipulation", EMOTIONAL_PHRASES),
}


def find_suspicious_phrases(text: str) -> list:
    """Returns a list of {phrase, category} dicts for every match found."""
    lowered = text.lower()
    found = []
    for _, (category_label, phrases) in CATEGORY_MAP.items():
        for phrase in phrases:
            if phrase in lowered:
                found.append({"phrase": phrase, "category": category_label})
    return found


def text_stats(text: str) -> dict:
    """Surface-level stylistic statistics used in the evidence panel."""
    words = re.findall(r"\b\w+\b", text)
    sentences = [s for s in re.split(r"[.!?]+", text) if s.strip()]
    n_words = len(words) or 1
    n_upper_words = sum(1 for w in words if w.isupper() and len(w) > 1)
    exclamations = text.count("!")
    questions = text.count("?")
    avg_sentence_len = round(n_words / len(sentences), 1) if sentences else 0.0
    uppercase_ratio = round(100 * n_upper_words / n_words, 1)
    return {
        "word_count": len(words),
        "sentence_count": len(sentences),
        "avg_sentence_length": avg_sentence_len,
        "exclamation_marks": exclamations,
        "question_marks": questions,
        "uppercase_word_ratio_pct": uppercase_ratio,
    }


def suspicious_phrase_dictionary() -> dict:
    """Exposes the full tracked phrase dictionary (for the /api/suspicious-phrases endpoint)."""
    return {
        key: {"label": label, "phrases": phrases}
        for key, (label, phrases) in CATEGORY_MAP.items()
    }
