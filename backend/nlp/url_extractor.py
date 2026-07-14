"""
url_extractor.py
──────────────────
Fetches a news article/social post URL and extracts the main text.

Uses requests + BeautifulSoup with a heuristic "largest cluster of <p> tags"
approach rather than newspaper3k (which pulls in a large, less-maintained
dependency tree with lxml version conflicts). This is the same basic
approach most lightweight readability tools use.
"""
import re

import requests
from bs4 import BeautifulSoup

USER_AGENT = "Mozilla/5.0 (compatible; BeconAI/2.0; +https://example.invalid/bot)"
TIMEOUT_SECONDS = 10


def validate_url(url: str) -> dict:
    if not re.match(r"^https?://", url or "", re.IGNORECASE):
        return {"valid": False, "error": "Invalid URL format. Must start with http:// or https://"}
    return {"valid": True, "error": None}


def extract(url: str) -> dict:
    validation = validate_url(url)
    if not validation["valid"]:
        return {"error": validation["error"]}

    try:
        resp = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=TIMEOUT_SECONDS)
        resp.raise_for_status()
    except requests.exceptions.Timeout:
        return {"error": "The request to that URL timed out."}
    except requests.exceptions.RequestException as e:
        return {"error": f"Could not fetch that URL: {e}"}

    soup = BeautifulSoup(resp.text, "html.parser")

    title = None
    if soup.title and soup.title.string:
        title = soup.title.string.strip()
    og_title = soup.find("meta", property="og:title")
    if og_title and og_title.get("content"):
        title = og_title["content"].strip()

    author = None
    meta_author = soup.find("meta", attrs={"name": "author"})
    if meta_author and meta_author.get("content"):
        author = meta_author["content"].strip()

    published = None
    meta_time = soup.find("meta", property="article:published_time")
    if meta_time and meta_time.get("content"):
        published = meta_time["content"].strip()

    # Heuristic body extraction: find the <article> or the div containing
    # the most cumulative <p> text, then join its paragraphs.
    candidates = soup.find_all("article") or [soup]
    best_text = ""
    for candidate in candidates:
        paragraphs = candidate.find_all("p")
        text = " ".join(p.get_text(" ", strip=True) for p in paragraphs)
        if len(text) > len(best_text):
            best_text = text

    if len(best_text) < 200:
        # Fall back to the whole page's paragraphs if <article> didn't yield much
        paragraphs = soup.find_all("p")
        best_text = " ".join(p.get_text(" ", strip=True) for p in paragraphs)

    best_text = re.sub(r"\s+", " ", best_text).strip()

    if len(best_text) < 50:
        return {"error": "Could not extract readable article text from that URL."}

    domain = re.sub(r"^https?://(www\.)?", "", url).split("/")[0]

    return {
        "text": best_text,
        "title": title,
        "author": author,
        "published": published,
        "source_domain": domain,
        "url": url,
    }
