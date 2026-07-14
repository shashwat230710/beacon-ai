import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest

from feed.cache_manager import FeedCacheManager
from feed.feed_aggregator import FeedAggregator
from config import config


@pytest.fixture
def cache(tmp_path):
    cache_path = str(tmp_path / "feed_cache.json")
    return FeedCacheManager(cache_path, ttl_minutes=30, max_items=200)


@pytest.fixture
def aggregator():
    return FeedAggregator(sources=[], seed_data_path=config.SEED_DATA_PATH)


def test_seed_data_loads(aggregator):
    items = aggregator.load_seed_data()
    assert len(items) > 0
    assert all("id" in i for i in items)


def test_cache_merge_and_dedup(cache, aggregator):
    items = aggregator.load_seed_data()
    merged_once = cache.merge(items)
    merged_twice = cache.merge(items)  # same IDs again — should dedupe, not double
    assert len(merged_once) == len(merged_twice) == len(items)


def test_feed_filter_by_category(cache, aggregator):
    items = aggregator.load_seed_data()
    cache.merge(items)
    result = cache.get_filtered({"category": "health"}, sort="latest", offset=0, limit=20)
    assert all(i["category"] == "health" for i in result["items"])


def test_feed_filter_by_severity(cache, aggregator):
    items = aggregator.load_seed_data()
    cache.merge(items)
    result = cache.get_filtered({"severity": "high"}, sort="latest", offset=0, limit=20)
    assert all(i["severity"] == "high" for i in result["items"])


def test_feed_pagination(cache, aggregator):
    items = aggregator.load_seed_data()
    cache.merge(items)
    page1 = cache.get_filtered({}, sort="latest", offset=0, limit=2)
    assert len(page1["items"]) <= 2
    assert page1["pagination"]["total"] == len(items)


def test_feed_stats_structure(cache, aggregator):
    items = aggregator.load_seed_data()
    cache.merge(items)
    stats = cache.compute_stats()
    for key in ["active_threats", "debunked_today", "total_shares_today",
                "detection_rate", "by_category", "by_platform", "by_severity"]:
        assert key in stats


def test_trending_score_calculation(aggregator):
    item = {"total_shares": 50000, "total_reach": 2_000_000, "severity": "high", "platforms": [1, 2, 3]}
    score = aggregator.calculate_trending_score(item)
    assert 0 <= score <= 100


def test_categorize_item(aggregator):
    assert aggregator.categorize_item("The president signed a new law") == "politics"
    assert aggregator.categorize_item("A new vaccine study from the WHO") == "health"
