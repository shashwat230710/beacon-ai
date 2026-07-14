FROM python:3.11-slim

WORKDIR /app

# System dependencies:
#   tesseract-ocr → OCR text extraction from images
#   ffmpeg        → audio extraction for the video pipeline (optional Whisper step)
#   libgl1        → required by opencv-python-headless on some base images
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc g++ \
    tesseract-ocr \
    ffmpeg \
    libgl1 \
    && rm -rf /var/lib/apt/lists/*

# Python dependencies
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Application code
COPY backend/ ./backend/
COPY frontend/ ./frontend/

WORKDIR /app/backend

# Train the demo text model at build time so the image is ready to serve
# immediately (swap this for your own dataset — see README.md).
RUN python -m ml.generate_dataset && python -m ml.text_model_trainer

RUN mkdir -p /tmp/becon_uploads

EXPOSE 5000

CMD ["gunicorn", "--bind", "0.0.0.0:5000", \
     "--workers", "2", \
     "--timeout", "120", \
     "--worker-class", "gthread", \
     "--threads", "4", \
     "--max-requests", "1000", \
     "--max-requests-jitter", "100", \
     "app:app"]
