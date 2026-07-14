"""
app.py — Becon AI Flask entry point
──────────────────────────────────────
Serves the frontend + the full analysis/feed API. See README.md at the
project root for an honest breakdown of what's a real trained/working
pipeline versus a documented stand-in.
"""
import csv
import os
import tempfile
import threading

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

from config import config
from utils.logger import get_logger
from utils.helpers import now_iso
from utils.validators import validate_text_input, validate_url_input, validate_file_present

logger = get_logger("app")

FRONTEND_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend")

app = Flask(__name__, static_folder=FRONTEND_DIR, static_url_path="")
app.config["MAX_CONTENT_LENGTH"] = config.MAX_CONTENT_LENGTH
CORS(app)
limiter = Limiter(app=app, key_func=get_remote_address, default_limits=[])

# ── Load ML pipelines (singletons, at startup) ──────────────────────────────
from ml.text_predictor import TextPredictor
from ml.image_predictor import ImagePredictor
from ml.video_predictor import VideoPredictor
from nlp.highlighter import suspicious_phrase_dictionary
from nlp.summarizer import summarize as summarize_text
from nlp.url_extractor import extract as extract_article

_text_predictor = None
_image_predictor = None
_video_predictor = None


def _ensure_models_loaded():
    global _text_predictor, _image_predictor, _video_predictor
    if _text_predictor is not None:
        return
    if not os.path.exists(config.TEXT_MODEL_PATH):
        raise RuntimeError(
            "Text model not found. Run `python -m ml.generate_dataset && "
            "python -m ml.text_model_trainer` from the backend/ directory first."
        )
    _text_predictor = TextPredictor.load(config.TEXT_MODEL_PATH, config.VECTORIZER_PATH, config.MODEL_METADATA_PATH)
    _image_predictor = ImagePredictor(text_predictor=_text_predictor)
    _video_predictor = VideoPredictor(text_predictor=_text_predictor)
    logger.info("Models loaded.")


# ── Feed system ──────────────────────────────────────────────────────────────
from feed.feed_aggregator import FeedAggregator
from feed.cache_manager import FeedCacheManager
from feed.source_manager import SourceManager
from feed.feed_curator import refresh_feed

_source_manager = SourceManager(config.FEED_SOURCES_PATH)
_feed_aggregator = FeedAggregator(_source_manager.list_sources(), config.SEED_DATA_PATH)
_feed_cache = FeedCacheManager(config.FEED_CACHE_PATH, config.FEED_CACHE_TTL_MINUTES, config.FEED_MAX_ITEMS)


_refresh_lock = threading.Lock()


def _background_feed_refresh():
    if not _refresh_lock.acquire(blocking=False):
        return  # a refresh is already in progress
    try:
        result = refresh_feed(_feed_aggregator, _feed_cache)
        logger.info(f"Feed refreshed: {result}")
    except Exception as e:
        logger.error(f"Feed refresh failed: {e}")
    finally:
        _refresh_lock.release()


# ── Response helpers ─────────────────────────────────────────────────────────
def ok(payload: dict, status: int = 200):
    body = {"success": True}
    body.update(payload)
    return jsonify(body), status


def err(message: str, status: int = 400):
    return jsonify({"success": False, "error": message}), status


# ── Static frontend ──────────────────────────────────────────────────────────
# Note: Flask's built-in static handler (registered automatically because
# static_url_path="") already serves everything under frontend/ — css/js/
# assets requests resolve there directly. We only need an explicit route for
# "/" itself, since Flask's static route requires a non-empty path segment.
@app.route("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


# ── Health / info ────────────────────────────────────────────────────────────
@app.route("/api")
def api_info():
    return ok({
        "name": "Becon AI",
        "version": config.MODEL_VERSION,
        "status": "operational",
        "capabilities": ["text", "image", "video", "url", "feed"],
    })


# ── Text prediction ──────────────────────────────────────────────────────────
@app.route("/api/predict/text", methods=["POST"])
@limiter.limit(config.RATE_LIMIT_TEXT)
def predict_text():
    _ensure_models_loaded()
    payload = request.get_json(silent=True) or {}
    validation = validate_text_input(payload)
    if not validation["valid"]:
        return err(validation["error"], validation["status"])
    result = _text_predictor.predict(payload["text"])
    return ok({"result": result, "meta": {"model_version": config.MODEL_VERSION, "timestamp": now_iso()}})


# ── Image prediction ─────────────────────────────────────────────────────────
@app.route("/api/predict/image", methods=["POST"])
@limiter.limit(config.RATE_LIMIT_IMAGE)
def predict_image():
    _ensure_models_loaded()
    file_check = validate_file_present(request.files, "file")
    if not file_check["valid"]:
        return err(file_check["error"], file_check["status"])

    file = request.files["file"]
    file_bytes = file.read()
    result = _image_predictor.predict(file_bytes, file.filename)
    if "error" in result:
        return err(result["error"], 400)
    return ok({"result": result, "meta": {"model_version": config.MODEL_VERSION, "timestamp": now_iso()}})


# ── Video prediction (file upload) ──────────────────────────────────────────
@app.route("/api/predict/video", methods=["POST"])
@limiter.limit(config.RATE_LIMIT_VIDEO)
def predict_video():
    _ensure_models_loaded()
    file_check = validate_file_present(request.files, "file")
    if not file_check["valid"]:
        return err(file_check["error"], file_check["status"])

    file = request.files["file"]
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in config.ALLOWED_VIDEO_EXTENSIONS:
        return err(f"Invalid video format. Supported: {', '.join(sorted(config.ALLOWED_VIDEO_EXTENSIONS))}", 400)

    file.seek(0, os.SEEK_END)
    size = file.tell()
    file.seek(0)
    if size > config.MAX_VIDEO_SIZE:
        return err(f"Video too large. Maximum: {config.MAX_VIDEO_SIZE // (1024*1024)}MB", 400)

    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=f".{ext}", delete=False) as tmp:
            file.save(tmp)
            tmp_path = tmp.name
        result = _video_predictor.predict(tmp_path)
        return ok({"result": result, "meta": {"model_version": config.MODEL_VERSION, "timestamp": now_iso()}})
    except ValueError as e:
        return err(str(e), 400)
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.unlink(tmp_path)


# ── Video prediction (URL) — architecturally present, network-limited here ──
@app.route("/api/predict/video-url", methods=["POST"])
@limiter.limit(config.RATE_LIMIT_VIDEO)
def predict_video_url():
    payload = request.get_json(silent=True) or {}
    url_check = validate_url_input(payload)
    if not url_check["valid"]:
        return err(url_check["error"], url_check["status"])
    try:
        import yt_dlp  # noqa: optional dependency, not installed by default
    except ImportError:
        return err(
            "Video-URL download requires the optional 'yt-dlp' package and outbound "
            "network access to the video platform, which isn't available in this "
            "environment. Upload a video file directly to /api/predict/video instead, "
            "or install yt-dlp and see media/video_downloader.py for the integration point.",
            501,
        )
    return err("Video URL download is not enabled in this deployment.", 501)


# ── URL (article) prediction ─────────────────────────────────────────────────
@app.route("/api/predict/url", methods=["POST"])
@limiter.limit(config.RATE_LIMIT_URL)
def predict_url():
    _ensure_models_loaded()
    payload = request.get_json(silent=True) or {}
    validation = validate_url_input(payload)
    if not validation["valid"]:
        return err(validation["error"], validation["status"])

    extraction = extract_article(payload["url"])
    if "error" in extraction:
        return err(extraction["error"], 422)

    result = _text_predictor.predict(extraction["text"])
    result["extraction"] = {
        "title": extraction.get("title"),
        "author": extraction.get("author"),
        "published": extraction.get("published"),
        "source_domain": extraction.get("source_domain"),
    }
    return ok({"result": result, "meta": {"model_version": config.MODEL_VERSION, "timestamp": now_iso()}})


# ── Summarize ────────────────────────────────────────────────────────────────
@app.route("/api/summarize", methods=["POST"])
def summarize_endpoint():
    payload = request.get_json(silent=True) or {}
    validation = validate_text_input(payload)
    if not validation["valid"]:
        return err(validation["error"], validation["status"])
    summary = summarize_text(payload["text"], max_sentences=payload.get("max_sentences", 3))
    return ok({"summary": summary})


# ── Viral feed ────────────────────────────────────────────────────────────────
@app.route("/api/feed", methods=["GET"])
@limiter.limit(config.RATE_LIMIT_FEED)
def get_feed():
    if not _feed_cache.is_fresh():
        threading.Thread(target=_background_feed_refresh, daemon=True).start()
        if not os.path.exists(config.FEED_CACHE_PATH):
            _background_feed_refresh()  # first-ever load: block so we don't return empty

    filters = {
        "platform": request.args.get("platform"),
        "category": request.args.get("category"),
        "status": request.args.get("status"),
        "severity": request.args.get("severity"),
    }
    sort = request.args.get("sort", "latest")
    offset = int(request.args.get("offset", 0))
    limit = min(int(request.args.get("limit", 20)), 50)

    result = _feed_cache.get_filtered(filters, sort=sort, offset=offset, limit=limit)
    data = _feed_cache.load()
    cache_age_minutes = None
    if os.path.exists(config.FEED_CACHE_PATH):
        import time as _time
        cache_age_minutes = round((_time.time() - os.path.getmtime(config.FEED_CACHE_PATH)) / 60, 1)

    return ok({
        "items": result["items"],
        "pagination": result["pagination"],
        "filters_applied": {**filters, "sort": sort},
        "meta": {"last_refresh": data.get("last_updated"), "cache_age_minutes": cache_age_minutes},
    })


@app.route("/api/feed/stats", methods=["GET"])
def get_feed_stats():
    if not os.path.exists(config.FEED_CACHE_PATH):
        _background_feed_refresh()
    stats = _feed_cache.compute_stats()
    data = _feed_cache.load()
    return ok({"stats": stats, "last_updated": data.get("last_updated")})


@app.route("/api/feed/refresh", methods=["POST"])
@limiter.limit(config.RATE_LIMIT_REFRESH)
def refresh_feed_endpoint():
    result = refresh_feed(_feed_aggregator, _feed_cache)
    return ok({"refreshed": result})


@app.route("/api/feed/sources", methods=["GET"])
def get_feed_sources():
    data = _feed_cache.load()
    return ok({"sources": _source_manager.list_sources(), "status": data.get("sources_status", {})})


# ── Model / phrase metadata ──────────────────────────────────────────────────
@app.route("/api/model/info", methods=["GET"])
def model_info():
    _ensure_models_loaded()
    return ok({"text_model": _text_predictor.metadata, "version": config.MODEL_VERSION})


@app.route("/api/suspicious-phrases", methods=["GET"])
def suspicious_phrases_endpoint():
    return ok({"phrases": suspicious_phrase_dictionary()})


# ── Feedback ──────────────────────────────────────────────────────────────────
@app.route("/api/feedback", methods=["POST"])
def feedback_endpoint():
    payload = request.get_json(silent=True) or {}
    if "correct" not in payload:
        return err("Missing 'correct' field (true/false).", 422)

    os.makedirs(config.FEEDBACK_DIR, exist_ok=True)
    is_new = not os.path.exists(config.FEEDBACK_CSV_PATH)
    with open(config.FEEDBACK_CSV_PATH, "a", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        if is_new:
            writer.writerow(["timestamp", "correct", "input_mode", "predicted_label", "notes"])
        writer.writerow([
            now_iso(),
            payload.get("correct"),
            payload.get("input_mode", ""),
            payload.get("predicted_label", ""),
            (payload.get("notes") or "").replace("\n", " "),
        ])
    return ok({"message": "Feedback recorded."})


# ── Error handlers ───────────────────────────────────────────────────────────
@app.errorhandler(400)
def handle_400(e):
    return err("Bad request.", 400)


@app.errorhandler(404)
def handle_404(e):
    return err("Not found.", 404)


@app.errorhandler(413)
def handle_413(e):
    return err("Payload too large.", 413)


@app.errorhandler(429)
def handle_429(e):
    return err("Rate limit exceeded. Please slow down.", 429)


@app.errorhandler(500)
def handle_500(e):
    logger.exception("Internal server error")
    return err("Internal server error.", 500)


# ── Startup ──────────────────────────────────────────────────────────────────
def _startup():
    _ensure_models_loaded()
    if not _feed_cache.is_fresh():
        _background_feed_refresh()


_startup()

if __name__ == "__main__":
    # use_reloader=False: the reloader watches the whole working directory,
    # including data/viral_feed/feed_cache.json, which the background feed
    # refresh writes to — that would otherwise trigger restart loops.
    app.run(host="0.0.0.0", port=5000, debug=config.DEBUG, use_reloader=False)
