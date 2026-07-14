"""
cache_manager.py
──────────────────
JSON-file-backed cache for viral feed items, with TTL freshness checks,
dedup-on-merge, and filter/sort/paginate for the /api/feed endpoint.
"""
import json
import os
import time

from utils.helpers import now_iso


class FeedCacheManager:
    def __init__(self, cache_path: str, ttl_minutes: int = 30, max_items: int = 200):
        self.cache_path = cache_path
        self.ttl_minutes = ttl_minutes
        self.max_items = max_items

    def load(self) -> dict:
        if not os.path.exists(self.cache_path):
            return {"last_updated": None, "items": [], "sources_status": {}}
        try:
            with open(self.cache_path) as f:
                return json.load(f)
        except (json.JSONDecodeError, OSError):
            return {"last_updated": None, "items": [], "sources_status": {}}

    def save(self, data: dict) -> None:
        os.makedirs(os.path.dirname(self.cache_path), exist_ok=True)
        tmp_path = self.cache_path + ".tmp"
        with open(tmp_path, "w") as f:
            json.dump(data, f, indent=2)
        os.replace(tmp_path, self.cache_path)

    def is_fresh(self) -> bool:
        if not os.path.exists(self.cache_path):
            return False
        age_minutes = (time.time() - os.path.getmtime(self.cache_path)) / 60
        return age_minutes < self.ttl_minutes

    def merge(self, new_items: list, sources_status: dict = None) -> list:
        data = self.load()
        by_id = {item["id"]: item for item in data.get("items", [])}
        for item in new_items:
            by_id[item["id"]] = item
        merged = sorted(by_id.values(), key=lambda x: x.get("trending_score", 0), reverse=True)
        merged = merged[: self.max_items]

        data["items"] = merged
        data["last_updated"] = now_iso()
        if sources_status:
            data["sources_status"] = sources_status
        self.save(data)
        return merged

    def get_filtered(self, filters: dict, sort: str = "latest", offset: int = 0, limit: int = 20) -> dict:
        data = self.load()
        items = data.get("items", [])

        if filters.get("platform"):
            wanted = filters["platform"].lower()
            items = [i for i in items if any(p["name"].lower() == wanted for p in i.get("platforms", []))]
        if filters.get("category"):
            items = [i for i in items if i.get("category") == filters["category"].lower()]
        if filters.get("status"):
            items = [i for i in items if i.get("status") == filters["status"].lower()]
        if filters.get("severity"):
            items = [i for i in items if i.get("severity") == filters["severity"].lower()]

        if sort == "most_shared":
            items = sorted(items, key=lambda x: x.get("total_shares", 0), reverse=True)
        elif sort == "severity":
            order = {"high": 0, "medium": 1, "low": 2}
            items = sorted(items, key=lambda x: order.get(x.get("severity"), 3))
        else:  # latest
            items = sorted(items, key=lambda x: x.get("last_updated", ""), reverse=True)

        total = len(items)
        page = items[offset: offset + limit]
        return {
            "items": page,
            "pagination": {
                "offset": offset, "limit": limit, "total": total,
                "has_more": offset + limit < total,
            },
        }

    def compute_stats(self) -> dict:
        data = self.load()
        items = data.get("items", [])
        by_category, by_platform, by_severity = {}, {}, {}
        debunked_today = 0
        total_shares_today = 0

        for item in items:
            cat = item.get("category", "other")
            by_category[cat] = by_category.get(cat, 0) + 1
            sev = item.get("severity", "low")
            by_severity[sev] = by_severity.get(sev, 0) + 1
            for p in item.get("platforms", []):
                name = p["name"].lower()
                by_platform[name] = by_platform.get(name, 0) + 1
            if item.get("status") == "debunked":
                debunked_today += 1
            total_shares_today += item.get("total_shares", 0)

        active_threats = sum(1 for i in items if i.get("status") == "active")
        analyzed = [i for i in items if i.get("becon_analysis", {}).get("confidence")]
        detection_rate = (
            round(sum(1 for i in analyzed if i["becon_analysis"]["label"] == "Fake") / len(analyzed) * 100, 1)
            if analyzed else 0.0
        )

        return {
            "active_threats": active_threats,
            "debunked_today": debunked_today,
            "total_shares_today": total_shares_today,
            "detection_rate": detection_rate,
            "by_category": by_category,
            "by_platform": by_platform,
            "by_severity": by_severity,
        }
