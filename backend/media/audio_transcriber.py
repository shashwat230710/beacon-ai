"""
audio_transcriber.py
──────────────────────
Wraps OpenAI Whisper for speech-to-text on a video's audio track, per the
original spec (model size "base").

HONESTY NOTE: Whisper needs to download ~74MB of model weights from
OpenAI's CDN on first use. In a network-restricted deployment (like this
sandboxed build environment) that download will fail, so this module is
written to detect that up front and degrade gracefully — the rest of the
video pipeline (frame-based visual analysis) continues to work with
audio_analysis reported as unavailable rather than crashing the request.

In a normal deployment with outbound internet access, just:
    pip install openai-whisper
and this module will pick it up automatically — no code changes needed.
"""
import os

_model = None
_load_attempted = False
_available = False


def _try_load_model():
    global _model, _load_attempted, _available
    if _load_attempted:
        return
    _load_attempted = True
    try:
        import whisper  # noqa: local import, optional dependency
        _model = whisper.load_model("base")
        _available = True
    except Exception:
        _model = None
        _available = False


def is_available() -> bool:
    _try_load_model()
    return _available


def transcribe(audio_path: str, language: str = "en") -> dict:
    """Returns {text, language, word_count, segments} or an
    {'unavailable': True, 'reason': ...} dict if Whisper couldn't be loaded."""
    if not is_available():
        return {
            "unavailable": True,
            "reason": "Speech-to-text model isn't available in this environment "
                      "(requires network access to download model weights on first run).",
        }
    try:
        result = _model.transcribe(audio_path, language=language, fp16=False,
                                    condition_on_previous_text=False)
        text = result.get("text", "").strip()
        segments = [
            {"start": s["start"], "end": s["end"], "text": s["text"].strip()}
            for s in result.get("segments", [])
        ]
        return {
            "unavailable": False,
            "text": text,
            "language": result.get("language", language),
            "word_count": len(text.split()),
            "segments": segments,
        }
    except Exception as e:
        return {"unavailable": True, "reason": f"Transcription failed: {e}"}


def extract_audio_track(video_path: str, output_wav_path: str) -> bool:
    """Extracts the audio track to a 16kHz mono WAV using OpenCV/ffmpeg if present."""
    import subprocess
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-i", video_path, "-ar", "16000", "-ac", "1", output_wav_path],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True, timeout=120,
        )
        return os.path.exists(output_wav_path)
    except Exception:
        return False
