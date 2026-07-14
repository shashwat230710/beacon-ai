"""
summarizer.py
──────────────
Simple frequency-based extractive summarizer (a lightweight, dependency-free
stand-in for a transformer summarization model — no network/model download
required, and fast enough to run inline in a request).

Scores each sentence by the sum of its words' frequencies (stopwords
excluded) and returns the top N sentences in their original order.
"""
import re
from collections import Counter

STOPWORDS = set("""
a an the of to and in on for is are was were be been being with as by at
from this that these those it its it's their his her they we you i he she
or but if then than so not no do does did have has had can will would could
should may might must about into over under after before between out up down
""".split())


def _split_sentences(text: str) -> list:
    sentences = re.split(r"(?<=[.!?])\s+", text.strip())
    return [s.strip() for s in sentences if s.strip()]


def _word_frequencies(text: str) -> Counter:
    words = re.findall(r"\b[a-zA-Z']+\b", text.lower())
    words = [w for w in words if w not in STOPWORDS and len(w) > 2]
    return Counter(words)


def summarize(text: str, max_sentences: int = 3) -> str:
    sentences = _split_sentences(text)
    if len(sentences) <= max_sentences:
        return " ".join(sentences)

    freqs = _word_frequencies(text)
    if not freqs:
        return " ".join(sentences[:max_sentences])

    max_freq = max(freqs.values())
    scores = []
    for idx, sentence in enumerate(sentences):
        words = re.findall(r"\b[a-zA-Z']+\b", sentence.lower())
        score = sum(freqs.get(w, 0) / max_freq for w in words)
        # slight preference for earlier sentences (lede bias, like real news writing)
        position_bonus = 1.0 if idx < 3 else 0.0
        scores.append((score + 0.15 * position_bonus, idx, sentence))

    top = sorted(scores, key=lambda x: x[0], reverse=True)[:max_sentences]
    top_in_order = [s for _, _, s in sorted(top, key=lambda x: x[1])]
    return " ".join(top_in_order)
