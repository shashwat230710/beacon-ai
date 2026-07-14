"""
feed_curator.py
─────────────────
Orchestrates a full feed refresh: try live RSS (Tier 1), always merge in the
curated seed set (Tier 2) so the feed is never empty, cache the result, and
return fresh stats.
"""
from utils.logger import get_logger

logger = get_logger("feed_curator")


def refresh_feed(aggregator, cache_manager) -> dict:
    live_items, sources_status = aggregator.fetch_all_sources()
    seed_items = aggregator.load_seed_data()

    all_items = live_items + seed_items
    if not all_items:
        logger.warning("No feed items available from any source (live or seed).")

    merged = cache_manager.merge(all_items, sources_status=sources_status)
    return {"total_items": len(merged), "live_items": len(live_items), "seed_items": len(seed_items)}
