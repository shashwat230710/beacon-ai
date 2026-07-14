"""
ocr_extractor.py
──────────────────
Wraps pytesseract for extracting embedded text from images (screenshots,
memes with text overlays, captioned photos). Degrades gracefully if the
Tesseract binary isn't installed on the host — the rest of the image
pipeline (forensics analysis) still works without it.
"""
import numpy as np

try:
    import pytesseract
    _TESSERACT_AVAILABLE = True
except ImportError:
    _TESSERACT_AVAILABLE = False


def is_available() -> bool:
    if not _TESSERACT_AVAILABLE:
        return False
    try:
        pytesseract.get_tesseract_version()
        return True
    except Exception:
        return False


def extract_text(preprocessed_array: np.ndarray) -> str:
    """Runs Tesseract on an already-preprocessed (grayscale, binarized) array.
    Returns an empty string if OCR isn't available or nothing was found."""
    if not is_available():
        return ""
    try:
        text = pytesseract.image_to_string(preprocessed_array)
        return text.strip()
    except Exception:
        return ""
