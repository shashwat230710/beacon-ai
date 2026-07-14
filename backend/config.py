"""
Becon AI — Configuration
All environment-tunable settings live here so app.py stays clean.
"""
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


class Config:
    # --- General ---
    ENV = os.environ.get("BECON_ENV", "development")
    DEBUG = ENV != "production"
    SECRET_KEY = os.environ.get("BECON_SECRET_KEY", "dev-secret-change-me")

    # --- Uploads ---
    MAX_CONTENT_LENGTH = 110 * 1024 * 1024  # 110MB hard ceiling (Flask-level)
    ALLOWED_IMAGE_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}
    ALLOWED_VIDEO_EXTENSIONS = {"mp4", "mov", "webm", "mkv"}
    MAX_IMAGE_SIZE = 10 * 1024 * 1024   # 10MB
    MAX_VIDEO_SIZE = 100 * 1024 * 1024  # 100MB
    MAX_VIDEO_DURATION_SECONDS = 600    # 10 minutes
    MIN_IMAGE_DIM = 50
    MAX_IMAGE_DIM = 4096

    # --- Text limits ---
    MIN_TEXT_LENGTH = 20
    MAX_TEXT_LENGTH = 50_000

    # --- Paths ---
    DATA_DIR = os.path.join(BASE_DIR, "data")
    MODELS_DIR = os.path.join(DATA_DIR, "models")
    FEEDBACK_DIR = os.path.join(DATA_DIR, "feedback")
    VIRAL_FEED_DIR = os.path.join(DATA_DIR, "viral_feed")

    TEXT_MODEL_PATH = os.path.join(MODELS_DIR, "text_model.pkl")
    VECTORIZER_PATH = os.path.join(MODELS_DIR, "tfidf_vectorizer.pkl")
    MODEL_METADATA_PATH = os.path.join(MODELS_DIR, "model_metadata.json")

    FEED_CACHE_PATH = os.path.join(VIRAL_FEED_DIR, "feed_cache.json")
    FEED_SOURCES_PATH = os.path.join(VIRAL_FEED_DIR, "sources.json")
    SEED_DATA_PATH = os.path.join(VIRAL_FEED_DIR, "seed_data.json")

    FEEDBACK_CSV_PATH = os.path.join(FEEDBACK_DIR, "feedback.csv")

    # --- Feed refresh ---
    FEED_CACHE_TTL_MINUTES = 30
    FEED_MAX_ITEMS = 200

    # --- Rate limits (per-endpoint, applied in app.py) ---
    RATE_LIMIT_TEXT = "30/minute"
    RATE_LIMIT_IMAGE = "15/minute"
    RATE_LIMIT_VIDEO = "5/minute"
    RATE_LIMIT_URL = "20/minute"
    RATE_LIMIT_FEED = "60/minute"
    RATE_LIMIT_REFRESH = "5/minute"

    # --- Model info ---
    MODEL_VERSION = "2.0.0-demo"


config = Config()
