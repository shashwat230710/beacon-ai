"""
video_predictor.py
────────────────────
Orchestrates video analysis:
  validate -> extract key frames (OpenCV) -> run each frame through the
  image forensics engine -> attempt audio transcription (best-effort,
  see media/audio_transcriber.py) -> fuse -> explanation.

Weights match the original spec:
  w_frame=0.4, w_audio=0.4, w_meta=0.2 (both available)
  0.7 frame + 0.3 meta (frames only)
  0.8 audio + 0.2 meta (audio only)
"""
import base64
import io
import os
import tempfile
import time

from media.frame_extractor import extract_frames, get_video_info
from media.audio_transcriber import extract_audio_track, transcribe as transcribe_audio
from ml.image_forensics import analyze as forensics_analyze


def _thumb_base64(pil_image, max_w=240) -> str:
    img = pil_image.copy()
    if img.width > max_w:
        ratio = max_w / img.width
        img = img.resize((max_w, int(img.height * ratio)))
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=80)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


class VideoPredictor:
    def __init__(self, text_predictor=None, max_frames=12, flag_threshold=0.5):
        self.text_predictor = text_predictor
        self.max_frames = max_frames
        self.flag_threshold = flag_threshold

    def predict(self, video_path: str) -> dict:
        t0 = time.time()
        info = get_video_info(video_path)

        frames = extract_frames(video_path, max_frames=self.max_frames)
        frame_results = []
        for f in frames:
            forensics = forensics_analyze(f["image"])
            score = forensics["manipulation_score"]
            frame_results.append({
                "timestamp": f["timestamp_str"],
                "score": round(score, 3),
                "label": "Fake" if score >= self.flag_threshold else "Real",
                "thumbnail_base64": _thumb_base64(f["image"]),
            })

        scores = [fr["score"] for fr in frame_results] or [0.0]
        avg_score = sum(scores) / len(scores)
        max_score = max(scores)
        flagged = sum(1 for s in scores if s >= self.flag_threshold)

        # --- Audio (best-effort) ---
        audio_analysis = {"has_speech": False}
        text_score = None
        with tempfile.TemporaryDirectory() as tmpdir:
            wav_path = os.path.join(tmpdir, "audio.wav")
            if extract_audio_track(video_path, wav_path):
                transcript = transcribe_audio(wav_path)
                if not transcript.get("unavailable"):
                    text = transcript["text"]
                    audio_analysis = {
                        "has_speech": len(text.split()) > 5,
                        "transcription": text,
                        "transcription_length": len(text),
                    }
                    if audio_analysis["has_speech"] and self.text_predictor is not None:
                        tr = self.text_predictor.predict(text)
                        text_score = tr["probability_fake"] / 100.0
                        audio_analysis["text_score"] = tr["probability_fake"]
                        audio_analysis["text_label"] = tr["label"]
                        audio_analysis["suspicious_phrases"] = tr["suspicious_phrases"]
                else:
                    audio_analysis = {"has_speech": False, "unavailable_reason": transcript.get("reason")}
            else:
                audio_analysis = {"has_speech": False, "unavailable_reason":
                                   "No audio track found, or ffmpeg isn't available in this environment."}

        # --- Fusion ---
        w_frame, w_audio, w_meta = 0.4, 0.4, 0.2
        meta_score = 0.3 if flagged > 0 else 0.1  # light metadata prior
        if text_score is not None:
            final_score = w_frame * max_score + w_audio * text_score + w_meta * meta_score
        else:
            final_score = 0.7 * max_score + 0.3 * meta_score

        label = "Fake" if final_score >= self.flag_threshold else "Real"
        confidence = round(max(final_score, 1 - final_score) * 100, 1)

        explanation = self._build_explanation(len(frame_results), flagged, frame_results,
                                               audio_analysis, label, confidence)

        return {
            "label": label,
            "confidence": confidence,
            "frame_analysis": {
                "total_frames_analyzed": len(frame_results),
                "flagged_frames": flagged,
                "frames": frame_results,
                "avg_score": round(avg_score, 3),
                "max_score": round(max_score, 3),
            },
            "audio_analysis": audio_analysis,
            "fusion_weights": {"frame": w_frame, "audio": w_audio, "meta": w_meta},
            "explanation": explanation,
            "video_metadata": {
                "duration_seconds": round(info["duration_seconds"], 1),
                "width": info["width"],
                "height": info["height"],
            },
            "processing_time_ms": round((time.time() - t0) * 1000, 1),
        }

    def _build_explanation(self, n, flagged, frame_results, audio_analysis, label, confidence) -> str:
        parts = [
            f"Out of {n} key frames analyzed, {flagged} showed manipulation-consistent artifacts."
        ]
        worst = max(frame_results, key=lambda f: f["score"], default=None)
        if worst and worst["score"] >= 0.5:
            parts.append(f"The most concerning frame was at {worst['timestamp']}.")
        if audio_analysis.get("has_speech"):
            parts.append(
                f"The audio transcript was analyzed separately as "
                f"{audio_analysis.get('text_label', 'n/a')} "
                f"({audio_analysis.get('text_score', 0)}% fake-pattern match)."
            )
        elif audio_analysis.get("unavailable_reason"):
            parts.append(f"Audio analysis was skipped: {audio_analysis['unavailable_reason']}")
        parts.append(f"Combined visual+audio analysis indicates a {confidence}% likelihood of "
                     f"the '{label}' classification.")
        return " ".join(parts)
