"""
frame_extractor.py
────────────────────
Extracts evenly-spaced key frames from an uploaded video file using OpenCV
(no moviepy/ffmpeg-CLI dependency required, which keeps the install light
and avoids network calls). Frames that are near-duplicates of the previous
kept frame are skipped using a cheap mean-squared-difference check (a
lightweight stand-in for the SSIM comparison in the original spec).
"""
import cv2
import numpy as np
from PIL import Image


def _frame_diff(a: np.ndarray, b: np.ndarray) -> float:
    """0..1 normalized difference between two same-shaped grayscale frames."""
    if a.shape != b.shape:
        return 1.0
    diff = np.abs(a.astype("float32") - b.astype("float32"))
    return float(diff.mean() / 255.0)


def get_video_info(path: str) -> dict:
    cap = cv2.VideoCapture(path)
    if not cap.isOpened():
        raise ValueError("Could not open video file.")
    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    frame_count = cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0
    duration = frame_count / fps if fps else 0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    cap.release()
    return {"duration_seconds": duration, "fps": fps, "width": width, "height": height}


def extract_frames(path: str, max_frames: int = 12) -> list:
    """Returns a list of {image: PIL.Image, timestamp: float, timestamp_str: str}."""
    info = get_video_info(path)
    duration = info["duration_seconds"] or 1.0
    n_targets = max(1, min(max_frames, int(duration) or 1))
    timestamps = np.linspace(0, max(duration - 0.1, 0), n_targets)

    cap = cv2.VideoCapture(path)
    fps = info["fps"]
    results = []
    prev_gray = None

    for ts in timestamps:
        frame_idx = int(ts * fps)
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
        ok, frame = cap.read()
        if not ok:
            continue
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        if prev_gray is not None and _frame_diff(gray, prev_gray) < 0.02:
            continue  # too similar to the previous kept frame — skip
        prev_gray = gray

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        pil_img = Image.fromarray(rgb)
        minutes, seconds = divmod(int(ts), 60)
        results.append({
            "image": pil_img,
            "timestamp": float(ts),
            "timestamp_str": f"{minutes}:{seconds:02d}",
        })

    cap.release()
    return results
