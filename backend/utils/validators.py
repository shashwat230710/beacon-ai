from config import config


def validate_text_input(payload: dict) -> dict:
    if not payload or "text" not in payload:
        return {"valid": False, "error": "Missing 'text' field.", "status": 422}
    text = payload["text"]
    if not isinstance(text, str):
        return {"valid": False, "error": "'text' must be a string.", "status": 400}
    stripped = text.strip()
    if len(stripped) < config.MIN_TEXT_LENGTH:
        return {"valid": False, "error": f"Text too short. Minimum {config.MIN_TEXT_LENGTH} characters.", "status": 400}
    if len(stripped) > config.MAX_TEXT_LENGTH:
        return {"valid": False, "error": f"Text too long. Maximum {config.MAX_TEXT_LENGTH} characters.", "status": 400}
    return {"valid": True, "error": None, "status": 200}


def validate_url_input(payload: dict) -> dict:
    if not payload or "url" not in payload or not payload["url"].strip():
        return {"valid": False, "error": "Missing 'url' field.", "status": 422}
    return {"valid": True, "error": None, "status": 200}


def validate_file_present(files, field="file") -> dict:
    if field not in files or files[field].filename == "":
        return {"valid": False, "error": "No file provided.", "status": 422}
    return {"valid": True, "error": None, "status": 200}
