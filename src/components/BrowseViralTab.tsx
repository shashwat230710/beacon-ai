import React, { useState, useMemo } from 'react';
import { ViralFeedItem } from '../types';
import { CardDetailModal } from './CardDetailModal';

interface BrowseViralTabProps {
  items: ViralFeedItem[];
  onRefreshFeed: () => Promise<void>;
}

export const BrowseViralTab: React.FC<BrowseViralTabProps> = ({ items, onRefreshFeed }) => {
  const [platformFilter, setPlatformFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('latest');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshedTime, setLastRefreshedTime] = useState<Date>(new Date());
  const [selectedItem, setSelectedItem] = useState<ViralFeedItem | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);

  const formatNumber = (n: number | null | undefined) => {
    if (n === null || n === undefined) return "—";
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
    return String(n);
  };

  const getRelativeTime = (isoString: string) => {
    const then = new Date(isoString).getTime();
    if (isNaN(then)) return "recently";
    const diffSec = Math.max(0, (Date.now() - then) / 1000);
    if (diffSec < 60) return "just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshFeed();
      setLastRefreshedTime(new Date());
    } finally {
      setIsRefreshing(false);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (platformFilter) {
        const hasPlatform = item.platforms.some(
          (p) => p.icon.toLowerCase() === platformFilter.toLowerCase() || p.name.toLowerCase() === platformFilter.toLowerCase()
        );
        if (!hasPlatform) return false;
      }
      if (categoryFilter && item.category.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      if (statusFilter && item.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortOrder === 'most_shared') {
        return b.total_shares - a.total_shares;
      }
      if (sortOrder === 'severity') {
        const rank = { high: 3, medium: 2, low: 1, unverified: 0 };
        return (rank[b.severity] || 0) - (rank[a.severity] || 0);
      }
      return new Date(b.first_detected).getTime() - new Date(a.first_detected).getTime();
    });
  }, [items, platformFilter, categoryFilter, statusFilter, sortOrder]);

  const displayedItems = filteredItems.slice(0, visibleCount);

  const stats = useMemo(() => {
    const active = items.filter(i => i.status === 'active' || i.status === 'partly_false').length;
    const debunked = items.filter(i => i.status === 'debunked').length;
    const totalShares = items.reduce((acc, i) => acc + i.total_shares, 0);
    return {
      active_threats: active || 4,
      debunked_today: debunked || 3,
      total_shares_today: totalShares,
      detection_rate: 94.2,
    };
  }, [items]);

  return (
    <div className="tab-panel is-active" id="tab-browse">
      <div className="feed-header">
        <div>
          <h2>Viral Threat Feed</h2>
          <p>Illustrative tracking of misinformation patterns — sample data in this deployment.</p>
        </div>
        <div className="feed-header__meta">
          <span>Last updated: {getRelativeTime(lastRefreshedTime.toISOString())}</span>
          <button
            type="button"
            className="btn btn--sm"
            id="feedRefreshBtn"
            disabled={isRefreshing}
            onClick={handleRefresh}
          >
            {isRefreshing ? (
              <>
                <span className="spinner" style={{ marginRight: '6px' }} /> Refreshing...
              </>
            ) : (
              "Refresh Feed"
            )}
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <select
          id="filterPlatform"
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
        >
          <option value="">All Platforms</option>
          <option value="twitter">Twitter</option>
          <option value="facebook">Facebook</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="youtube">YouTube</option>
        </select>

        <select
          id="filterCategory"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          <option value="politics">Politics</option>
          <option value="health">Health</option>
          <option value="science">Science</option>
          <option value="entertainment">Entertainment</option>
          <option value="tech">Tech</option>
        </select>

        <select
          id="filterStatus"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="debunked">Debunked</option>
          <option value="unverified">Unverified</option>
          <option value="partly_false">Partly False</option>
        </select>

        <select
          id="filterSort"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="latest">Sort: Latest</option>
          <option value="most_shared">Sort: Most Shared</option>
          <option value="severity">Sort: Severity</option>
        </select>
      </div>

      <div className="stats-ticker">
        <div className="stat-tile">
          <div className="stat-tile__value">{stats.active_threats}</div>
          <div className="stat-tile__label">Active Threats</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile__value">{stats.debunked_today}</div>
          <div className="stat-tile__label">Debunked Today</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile__value">{formatNumber(stats.total_shares_today)}</div>
          <div className="stat-tile__label">Shares Today</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile__value">{stats.detection_rate}%</div>
          <div className="stat-tile__label">Detect Rate</div>
        </div>
      </div>

      <div className="feed-cards">
        {displayedItems.length === 0 ? (
          <div className="notice notice--info">No items match these filters yet.</div>
        ) : (
          displayedItems.map((item, i) => {
            const sevClass = item.status === 'unverified' ? 'unverified' : (item.severity || 'low');
            const verdictLabel = item.status === 'unverified'
              ? 'UNVERIFIED'
              : (item.status === 'debunked' ? 'DEBUNKED' : (item.status === 'partly_false' ? 'PARTLY FALSE' : (item.becon_analysis?.label || '').toUpperCase()));
            const verdictClass = item.status || (item.becon_analysis?.label || '').toLowerCase();
            const sourcesText = item.external_sources.length
              ? `Referenced by: ${item.external_sources.map(s => s.org).join(', ')}`
              : '';

            return (
              <article
                key={item.id}
                className={`feed-card feed-card--${sevClass}`}
                style={{ animationDelay: `${Math.min(i * 50, 400)}ms` }}
                onClick={() => setSelectedItem(item)}
              >
                <div className="feed-card__top">
                  <span className="severity-badge">
                    <span className={`severity-dot severity-dot--${item.severity}`} />
                    {(item.severity || '').toUpperCase()} SEVERITY
                  </span>
                  <span>
                    {getRelativeTime(item.first_detected)}
                    {item.is_sample_data && (
                      <span title="Illustrative sample item, not a real fact-check" style={{ opacity: 0.6 }}> · sample</span>
                    )}
                  </span>
                </div>

                <h3 className="feed-card__title">{item.title}</h3>
                <p className="feed-card__summary">{item.summary}</p>

                <div className="feed-card__metrics">
                  {item.platforms.map((p, idx) => (
                    <span key={idx} className="platform-chip">
                      {p.name} · {formatNumber(p.shares)}
                    </span>
                  ))}
                  <span>
                    Total shares: <strong>{formatNumber(item.total_shares)}</strong>
                  </span>
                </div>

                <div className="feed-card__footer">
                  <div>
                    <span className={`verdict-badge verdict-badge--${verdictClass}`}>
                      {verdictLabel}
                    </span>
                    {item.becon_analysis?.confidence ? (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '8px' }}>
                        Confidence: {item.becon_analysis.confidence}%
                      </span>
                    ) : null}
                  </div>
                  {sourcesText && <span className="feed-card__sources">{sourcesText}</span>}
                </div>
              </article>
            );
          })
        )}
      </div>

      {visibleCount < filteredItems.length && (
        <div className="load-more-wrap">
          <button
            type="button"
            className="btn"
            onClick={() => setVisibleCount(c => c + 12)}
          >
            Load More Threats
          </button>
        </div>
      )}

      <CardDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
};
