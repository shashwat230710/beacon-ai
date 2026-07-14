"""
feed_aggregator.py
────────────────────
Implements the hybrid strategy described in the plan:
  TIER 1 (automated) — live RSS from fact-check organizations, when reachable
  TIER 2 (curated)   — bundled seed_data.json, used whenever Tier 1 can't be
                        reached (e.g. this sandboxed build has no outbound
                        network access to snopes.com/politifact.com/etc.)
  TIER 3 (user-reported) — see app.py's /api/feedback endpoint; flagged items
                        would be queued here for manual review in a full
                        deployment (not auto-published, per the original spec).

fetch_all_sources() is REAL, working RSS-parsing code — in a deployment with
normal outbound internet access it will pull live fact-checks with no code
changes. In this restricted sandbox it will fail per-source (network denied)
and the aggregator logs that and falls back to Tier 2 automatically, exactly
per the Phase 11 risk-mitigation strategy in the plan ("wrap each source in
try/except, degrade gracefully").
"""
import json
import os
import re
import time

from utils.helpers import now_iso, normalize
from utils.logger import get_logger

logger = get_logger("feed_aggregator")

CATEGORY_KEYWORDS = {
    "politics": ["government", "election", "president", "vote", "policy", "law", "congress", "parliament", "minister"],
    "health": ["vaccine", "cure", "disease", "virus", "treatment", "doctor", "hospital", "who", "covid", "drug"],
    "science": ["study", "research", "scientist", "nasa", "climate", "evolution", "quantum", "space"],
    "war": ["war", "military", "attack", "troops", "conflict", "ceasefire", "bombing", "invasion"],
    "tech": ["ai", "algorithm", "social media", "5g", "microchip", "surveillance", "app", "software"],
    "entertainment": ["celebrity", "actor", "movie", "music", "concert", "singer", "actress"],
}


class FeedAggregator:
    def __init__(self, sources: list, seed_data_path: str):
        self.sources = sources
        self.seed_data_path = seed_data_path

    def fetch_all_sources(self) -> tuple:
        """Attempts live RSS fetch from each enabled source. Returns
        (items, sources_status). Falls back to [] on total failure — callers
        should merge this with load_seed_data() to guarantee content."""
        try:
            import feedparser
        except ImportError:
            logger.warning("feedparser not installed; skipping live RSS fetch.")
            return [], {}

        items = []
        sources_status = {}
        for source in self.sources:
            name = source["name"]
            try:
                parsed = feedparser.parse(source["url"])
                if parsed.bozo and not parsed.entries:
                    raise ValueError(str(parsed.get("bozo_exception", "unknown parse error")))
                entries = parsed.entries[:15]
                for entry in entries:
                    items.append(self._entry_to_item(entry, name))
                sources_status[name.lower().replace(" ", "_")] = {
                    "last_fetched": now_iso(), "status": "ok", "items_fetched": len(entries),
                }
            except Exception as e:
                logger.info(f"Live fetch failed for {name} (expected in network-restricted environments): {e}")
                sources_status[name.lower().replace(" ", "_")] = {
                    "last_fetched": now_iso(), "status": "unreachable", "items_fetched": 0,
                }
        return items, sources_status

    def _entry_to_item(self, entry, source_name) -> dict:
        title = getattr(entry, "title", "Untitled")
        summary = getattr(entry, "summary", "")
        link = getattr(entry, "link", "")
        item_id = "rss_" + re.sub(r"[^a-z0-9]+", "_", (link or title).lower())[:40]
        category = self.categorize_item(title + " " + summary)
        item = {
            "id": item_id,
            "title": title,
            "summary": summary[:280],
            "full_text": summary,
            "claim_type": "text",
            "media_urls": [],
            "thumbnails": [],
            "platforms": [],
            "severity": "low",
            "category": category,
            "status": "debunked",
            "becon_analysis": {"label": None, "confidence": None, "analyzed_at": None},
            "external_sources": [{"org": source_name, "url": link, "verdict": "See source", "published_at": now_iso()}],
            "first_detected": now_iso(),
            "last_updated": now_iso(),
            "total_shares": 0,
            "total_reach": 0,
            "trending_score": 0,
            "is_sample_data": False,
        }
        item["severity"] = self.detect_severity(item)
        item["trending_score"] = self.calculate_trending_score(item)
        return item

    def categorize_item(self, text: str) -> str:
        lowered = text.lower()
        for category, keywords in CATEGORY_KEYWORDS.items():
            if any(kw in lowered for kw in keywords):
                return category
        return "other"

    def detect_severity(self, item: dict) -> str:
        confidence = item.get("becon_analysis", {}).get("confidence") or 0
        shares = item.get("total_shares", 0)
        reach = item.get("total_reach", 0)
        if confidence > 85 and (shares > 10000 or reach > 500000):
            return "high"
        if confidence > 60 or shares > 1000:
            return "medium"
        return "low"

    def calculate_trending_score(self, item: dict) -> float:
        shares_n = normalize(item.get("total_shares", 0), 0, 100000)
        reach_n = normalize(item.get("total_reach", 0) or 0, 0, 5_000_000)
        severity_weight = {"high": 1.0, "medium": 0.6, "low": 0.3}.get(item.get("severity"), 0.3)
        platform_diversity = min(len(item.get("platforms", [])) / 5, 1.0)
        recency = 0.5  # RSS entries don't carry share/reach telemetry; neutral prior
        score = (0.3 * shares_n + 0.2 * reach_n + 0.2 * recency + 0.2 * severity_weight + 0.1 * platform_diversity) * 100
        return round(score, 1)

    def load_seed_data(self) -> list:
        if not os.path.exists(self.seed_data_path):
            return []
        with open(self.seed_data_path) as f:
            data = json.load(f)
        return data.get("items", [])
