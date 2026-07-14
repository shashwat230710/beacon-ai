"""
image_preprocessor.py
───────────────────────
Validation + preprocessing for the image pipeline. Implements the
`validate()` and `preprocess_for_ocr()` methods from the original spec.
(`preprocess_for_model()` — resizing to 224x224 for a trained CNN — is kept
here too so the module is drop-in ready if you later plug in a real trained
model per README.md; today's forensics-based predictor does not need it.)
"""
import io
import numpy as np
from PIL import Image, ImageOps

ALLOWED_TYPES = {"jpg", "jpeg", "png", "webp"}


class ImagePreprocessor:
    def __init__(self, min_dim=50, max_dim=4096, max_size_bytes=10 * 1024 * 1024):
        self.min_dim = min_dim
        self.max_dim = max_dim
        self.max_size_bytes = max_size_bytes

    def validate(self, file_bytes: bytes, filename: str) -> dict:
        ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
        if ext not in ALLOWED_TYPES:
            return {"valid": False, "error": f"Invalid file type. Supported: {', '.join(sorted(ALLOWED_TYPES))}", "metadata": None}

        if len(file_bytes) > self.max_size_bytes:
            return {"valid": False, "error": f"File too large. Maximum size: {self.max_size_bytes // (1024*1024)}MB", "metadata": None}

        try:
            img = Image.open(io.BytesIO(file_bytes))
            img.verify()
            # re-open after verify() (which invalidates the file pointer state)
            img = Image.open(io.BytesIO(file_bytes))
        except Exception:
            return {"valid": False, "error": "File could not be read as an image.", "metadata": None}

        if getattr(img, "is_animated", False):
            return {"valid": False, "error": "Animated images (e.g. GIFs) are not supported.", "metadata": None}

        width, height = img.size
        if width < self.min_dim or height < self.min_dim:
            return {"valid": False, "error": f"Image too small. Minimum {self.min_dim}x{self.min_dim}px.", "metadata": None}
        if width > self.max_dim or height > self.max_dim:
            return {"valid": False, "error": f"Image too large. Maximum {self.max_dim}x{self.max_dim}px.", "metadata": None}

        metadata = {
            "width": width,
            "height": height,
            "format": img.format,
            "size_kb": round(len(file_bytes) / 1024, 1),
            "has_exif": bool(getattr(img, "_getexif", lambda: None)()),
        }
        return {"valid": True, "error": None, "metadata": metadata}

    def load_rgb(self, file_bytes: bytes) -> Image.Image:
        img = Image.open(io.BytesIO(file_bytes))
        img = ImageOps.exif_transpose(img)  # respect camera rotation
        return img.convert("RGB")

    def preprocess_for_model(self, image: Image.Image) -> np.ndarray:
        """Resize/normalize to the (1, 224, 224, 3) shape a CNN would expect."""
        resized = image.resize((224, 224), Image.LANCZOS)
        arr = np.asarray(resized).astype("float32") / 255.0
        return np.expand_dims(arr, axis=0)

    def preprocess_for_ocr(self, image: Image.Image) -> np.ndarray:
        """Grayscale + contrast boost + binarize, tuned for Tesseract."""
        import cv2
        arr = np.asarray(image.convert("L"))
        if arr.shape[1] < 800:
            scale = 800 / arr.shape[1]
            arr = cv2.resize(arr, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        arr = clahe.apply(arr)
        _, arr = cv2.threshold(arr, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        return arr
