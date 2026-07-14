"""
image_forensics.py
────────────────────
HONESTY NOTE: the original plan calls for a custom CNN trained on ~20,000
labeled real/manipulated images (CASIA, DFDC, NIST MFC, Reuters/AP/Getty).
That dataset isn't available in this environment, and training a CNN from
random weights on zero data would not produce a meaningful "AI" model — it
would just be theater. Rather than fake it, this module implements two
well-established, explainable classical image-forensics techniques that
run immediately, with no training data required:

1. Error Level Analysis (ELA) — recompresses the image at a known JPEG
   quality and diffs it against the original. Regions that were edited or
   composited after the original compression tend to "error" at a different
   rate than untouched regions, showing up as bright patches in the ELA map.
   This is a widely used, real forensic technique (not novel research, but
   genuinely informative — and it's exactly what many production
   fake-image checkers use as a first-pass signal).

2. Noise-consistency analysis — splices/composites often stitch together
   regions captured by different cameras/settings, which have different
   sensor-noise signatures. We estimate local noise variance across a grid
   and flag high inconsistency between regions.

The combined score is a *manipulation-likelihood heuristic*, not a
calibrated probability from a trained classifier. See README.md for the
CNN architecture from the original spec and how to swap it in once you have
a labeled dataset — image_predictor.py's interface (predict() -> dict) is
already CNN-drop-in-compatible.
"""
import io
import numpy as np
from PIL import Image, ImageChops, ImageEnhance


def error_level_analysis(image: Image.Image, quality: int = 90) -> tuple:
    """Returns (ela_image, ela_score 0-100, heatmap_array uint8 HxW)."""
    buf = io.BytesIO()
    image.convert("RGB").save(buf, "JPEG", quality=quality)
    buf.seek(0)
    resaved = Image.open(buf)

    diff = ImageChops.difference(image.convert("RGB"), resaved)
    diff_arr = np.asarray(diff).astype("float32")

    # Amplify for visualization
    max_diff = diff_arr.max() or 1.0
    scale = 255.0 / max_diff
    ela_display = Image.fromarray((diff_arr * scale).clip(0, 255).astype("uint8"))
    ela_display = ImageEnhance.Brightness(ela_display).enhance(1.0)

    gray_diff = diff_arr.mean(axis=2)
    # A handful of very hot pixels vs. a broadly hot region tell different stories;
    # use a high percentile so localized edits dominate the score.
    hot = np.percentile(gray_diff, 95)
    overall = gray_diff.mean()
    score = float(np.clip((0.6 * hot + 0.4 * overall) / 12.0, 0, 1))  # empirically-scaled 0..1

    heatmap = (gray_diff / (gray_diff.max() or 1) * 255).astype("uint8")
    return ela_display, score, heatmap


def noise_consistency(image: Image.Image, grid: int = 8) -> float:
    """Estimate inconsistency in local noise variance across an image grid.
    Returns a 0..1 score where higher = more inconsistent (more suspicious)."""
    import cv2
    gray = np.asarray(image.convert("L")).astype("float32")
    h, w = gray.shape
    gh, gw = max(h // grid, 1), max(w // grid, 1)

    # High-pass filter to isolate noise-like high-frequency content
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    residual = gray - blurred

    variances = []
    for i in range(0, h - gh + 1, gh):
        for j in range(0, w - gw + 1, gw):
            block = residual[i:i + gh, j:j + gw]
            if block.size > 0:
                variances.append(block.var())

    if len(variances) < 2:
        return 0.0

    variances = np.array(variances)
    mean_v = variances.mean() or 1e-6
    # Coefficient of variation across blocks — spliced images tend to have
    # much higher spread than a single-source photo.
    cv_score = variances.std() / mean_v
    return float(np.clip(cv_score / 3.0, 0, 1))


def analyze(image: Image.Image) -> dict:
    """Runs the full classical forensics suite and returns a combined score
    plus the artifacts needed for the heatmap overlay."""
    ela_display, ela_score, heatmap = error_level_analysis(image)
    noise_score = noise_consistency(image)

    combined = float(np.clip(0.65 * ela_score + 0.35 * noise_score, 0, 1))

    findings = []
    if ela_score > 0.5:
        findings.append("Elevated compression-error levels in localized regions (possible splicing/overlay)")
    if noise_score > 0.5:
        findings.append("Inconsistent sensor-noise pattern across regions (possible composite from multiple sources)")
    if not findings:
        findings.append("No strong compression or noise-inconsistency artifacts detected")

    return {
        "manipulation_score": combined,
        "ela_score": ela_score,
        "noise_score": noise_score,
        "findings": findings,
        "heatmap_array": heatmap,
        "ela_display": ela_display,
    }
