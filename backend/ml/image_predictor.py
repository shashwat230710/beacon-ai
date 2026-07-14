"""
image_predictor.py
────────────────────
Orchestrates the image-analysis pipeline:
  validate -> classical forensics (ELA + noise) -> OCR -> (optional) text
  model on OCR'd text -> fuse -> explanation -> base64 heatmap for the UI.

Interface mirrors the original spec's predict() contract so a real trained
CNN could be substituted later without changing app.py.
"""
import base64
import io
import time

import numpy as np
from PIL import Image

from ml.image_preprocessor import ImagePreprocessor
from ml.image_forensics import analyze as forensics_analyze
from nlp.ocr_extractor import extract_text, is_available as ocr_available


def _array_to_base64_png(arr: np.ndarray) -> str:
    img = Image.fromarray(arr)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    encoded = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def _apply_heat_colormap(gray_heatmap: np.ndarray) -> np.ndarray:
    """Maps a grayscale 0-255 heat array to a red/amber/black heat palette
    without pulling in an extra dependency for colormaps."""
    h = gray_heatmap.astype("float32") / 255.0
    r = np.clip(255 * (0.4 + 0.6 * h), 0, 255)
    g = np.clip(255 * (0.5 * h ** 2), 0, 255)
    b = np.clip(40 * (1 - h), 0, 255)
    rgb = np.stack([r, g, b], axis=-1).astype("uint8")
    return rgb


class ImagePredictor:
    def __init__(self, text_predictor=None):
        self.preprocessor = ImagePreprocessor()
        self.text_predictor = text_predictor  # optional TextPredictor instance

    def predict(self, file_bytes: bytes, filename: str) -> dict:
        t0 = time.time()

        validation = self.preprocessor.validate(file_bytes, filename)
        if not validation["valid"]:
            return {"error": validation["error"]}

        image = self.preprocessor.load_rgb(file_bytes)

        # --- Path A: classical forensics (stand-in for the CNN) ---
        forensics = forensics_analyze(image)
        visual_score = forensics["manipulation_score"]

        # --- Path B: OCR ---
        has_ocr_text = False
        ocr_text = None
        text_score = None
        text_result = None
        if ocr_available():
            ocr_arr = self.preprocessor.preprocess_for_ocr(image)
            extracted = extract_text(ocr_arr)
            if extracted and len(extracted) > 20:
                has_ocr_text = True
                ocr_text = extracted
                if self.text_predictor is not None:
                    text_result = self.text_predictor.predict(extracted)
                    text_score = text_result["probability_fake"] / 100.0

        # --- Fusion ---
        if text_score is not None:
            final_score = 0.5 * visual_score + 0.5 * text_score
        else:
            final_score = visual_score

        label = "Fake" if final_score >= 0.5 else "Real"
        confidence = round(max(final_score, 1 - final_score) * 100, 1)

        heatmap_rgb = _apply_heat_colormap(forensics["heatmap_array"])
        heatmap_b64 = _array_to_base64_png(heatmap_rgb)

        explanation = self._build_explanation(label, confidence, forensics, has_ocr_text, text_result)

        return {
            "label": label,
            "confidence": confidence,
            "visual_score": round(visual_score * 100, 1),
            "text_score": round(text_score * 100, 1) if text_score is not None else None,
            "has_ocr_text": has_ocr_text,
            "ocr_text": ocr_text,
            "ocr_available": ocr_available(),
            "forensic_findings": forensics["findings"],
            "heatmap_base64": heatmap_b64,
            "explanation": explanation,
            "image_metadata": validation["metadata"],
            "processing_time_ms": round((time.time() - t0) * 1000, 1),
        }

    def _build_explanation(self, label, confidence, forensics, has_ocr_text, text_result) -> str:
        parts = []
        if label == "Fake":
            parts.append(
                f"Visual analysis flagged a {confidence}% manipulation likelihood based on "
                f"compression-error and noise-consistency artifacts."
            )
        else:
            parts.append(
                f"Visual analysis found the image consistent with an unedited photo "
                f"({confidence}% confidence)."
            )
        parts.append(" ".join(forensics["findings"]) + ".")
        if has_ocr_text and text_result:
            parts.append(
                f"Embedded text was detected and separately analyzed as "
                f"{text_result['label']} ({text_result['confidence']}% confidence), "
                f"contributing to the combined score."
            )
        elif has_ocr_text:
            parts.append("Embedded text was detected but could not be separately scored.")
        return " ".join(parts)
