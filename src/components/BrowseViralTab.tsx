import React, { useState, useMemo } from 'react';
import { ExternalLink, Pause, Play, RefreshCw, Search } from 'lucide-react';
import { LiveNewsItem, ViralFeedItem } from '../types';
import { CardDetailModal } from './CardDetailModal';
import { RevealOnScroll, SpotlightCard } from './InteractiveEffects';

interface BrowseViralTabProps {
  items: ViralFeedItem[];
  liveNewsItems: LiveNewsItem[];
  liveActiveSources: string[];
  liveFetchedAt: string | null;
  liveLoading: boolean;
  liveAutoUpdate: boolean;
  liveSecondsUntilNext: number;
  onToggleLiveAutoUpdate: () => void;
  onRefreshFeed: () => Promise<void>;
  onLoadClaimToAnalyze?: (text: string) => void;
  onInspectLiveStory?: (story: LiveNewsItem) => void;
}

export const BrowseViralTab: React.FC<BrowseViralTabProps> = ({
  items,
  liveNewsItems,
  liveActiveSources,
  liveFetchedAt,
  liveLoading,
  liveAutoUpdate,
  liveSecondsUntilNext,
  onToggleLiveAutoUpdate,
  onRefreshFeed,
  onLoadClaimToAnalyze,
  onInspectLiveStory,
}) => {
  const [feedMode, setFeedMode] = useState<'live' | 'archive'>('live');

  // Live wire filters
  const [liveQuery, setLiveQuery] = useState('');
  const [liveSourceFilter, setLiveSourceFilter] = useState('');
  const [liveScanFilter, setLiveScanFilter] = useState('');

  // Archive filters
  const [platformFilter, setPlatformFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('latest');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ViralFeedItem | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);

  const formatNumber = (n: number | null | undefined) => {
    if (n === null || n === undefined) return '—';
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(n);
  };

  const getRelativeTime = (isoString: string) => {
    const then = new Date(isoString).getTime();
    if (Number.isNaN(then)) return 'recently';
    const diffSec = Math.max(0, (Date.now() - then) / 1000);
    if (diffSec < 60) return 'just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshFeed();
    } finally {
      setIsRefreshing(false);
    }
  };

  const uniqueLiveSources = useMemo(
    () => Array.from(new Set(liveNewsItems.map((i) => i.source))).sort(),
    [liveNewsItems]
  );

  const filteredLiveItems = useMemo(() => {
    const q = liveQuery.trim().toLowerCase();
    return liveNewsItems.filter((item) => {
      if (liveSourceFilter && item.source !== liveSourceFilter) return false;
      if (liveScanFilter && item.pre_scan_label !== liveScanFilter) return false;
      if (q && !`${item.title} ${item.summary} ${item.source}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [liveNewsItems, liveQuery, liveSourceFilter, liveScanFilter]);

  const filteredArchiveItems = useMemo(() => {
    return items
      .filter((item) => {
        if (platformFilter) {
          const hasPlatform = item.platforms.some(
            (p) =>
              p.icon.toLowerCase() === platformFilter.toLowerCase() ||
              p.name.toLowerCase() === platformFilter.toLowerCase()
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
      })
      .sort((a, b) => {
        if (sortOrder === 'most_shared') return b.total_shares - a.total_shares;
        if (sortOrder === 'severity') {
          const rank = { high: 3, medium: 2, low: 1, unverified: 0 };
          return (rank[b.severity] || 0) - (rank[a.severity] || 0);
        }
        return new Date(b.first_detected).getTime() - new Date(a.first_detected).getTime();
      });
  }, [items, platformFilter, categoryFilter, statusFilter, sortOrder]);

  const displayedArchiveItems = filteredArchiveItems.slice(0, visibleCount);

  const liveStats = useMemo(() => {
    const verified = liveNewsItems.filter((i) => i.pre_scan_label === 'Real').length;
    const review = liveNewsItems.filter((i) => i.pre_scan_label !== 'Real').length;
    return {
      total: liveNewsItems.length,
      sources: liveActiveSources.length,
      verified,
      review,
    };
  }, [liveNewsItems, liveActiveSources]);

  const archiveStats = useMemo(() => {
    const active = items.filter((i) => i.status === 'active' || i.status === 'partly_false').length;
    const debunked = items.filter((i) => i.status === 'debunked').length;
    const totalShares = items.reduce((acc, i) => acc + i.total_shares, 0);
    return {
      active_threats: active,
      debunked_today: debunked,
      total_shares_today: totalShares,
      total_cases: items.length,
    };
  }, [items]);

  return (
    <div className="fade-in-panel space-y-6 py-8" id="tab-browse">
      <RevealOnScroll>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <p className="font-mono-tabular text-xs font-medium text-sky-400">
              Real-Time Newsroom Feed &amp; Threat Registry
            </p>
            <h2 className="font-editorial mt-1 text-3xl font-bold text-slate-50">
              Live News Wire &amp; Misinformation Monitor
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Track live global headlines updating automatically in the background, pre-scored by Becon AI. Send any story straight to the Analyze Engine with one click.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${liveAutoUpdate ? 'bg-emerald-400' : 'bg-slate-500'}`}
              />
              {liveAutoUpdate ? `Next sync in ${liveSecondsUntilNext}s` : 'Auto-sync paused'}
            </span>
            <button
              type="button"
              onClick={onToggleLiveAutoUpdate}
              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-[#131d31] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
            >
              {liveAutoUpdate ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Resume
                </>
              )}
            </button>
            <button
              type="button"
              disabled={isRefreshing}
              onClick={handleRefresh}
              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              {isRefreshing ? 'Syncing...' : 'Sync Now'}
            </button>
          </div>
        </div>
      </RevealOnScroll>

      {/* Mode Switcher: Real-Time Live Wire vs Curated Viral Hoax Archive */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Feed view mode"
          className="inline-flex rounded-xl border border-slate-800 bg-[#0d1526] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={feedMode === 'live'}
            onClick={() => setFeedMode('live')}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              feedMode === 'live'
                ? 'bg-sky-500/20 text-sky-200 shadow-xs'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Live News Wire ({liveNewsItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={feedMode === 'archive'}
            onClick={() => setFeedMode('archive')}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              feedMode === 'archive'
                ? 'bg-rose-500/20 text-rose-200 shadow-xs'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Viral Hoax Case Archive ({items.length})
          </button>
        </div>

        {liveFetchedAt && (
          <p className="font-mono-tabular text-xs text-slate-400">
            Last live sync: {new Date(liveFetchedAt).toLocaleTimeString()}
          </p>
        )}
      </div>

      {feedMode === 'live' ? (
        <>
          {/* Live Wire Summary Strip */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <SpotlightCard accent="blue" className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <p className="font-mono-tabular text-xs text-slate-400">Live Stories Tracked</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-slate-50">
                {liveStats.total}
              </p>
            </SpotlightCard>
            <SpotlightCard accent="violet" className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <p className="font-mono-tabular text-xs text-slate-400">Connected News Wires</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-sky-400">
                {liveStats.sources}
              </p>
            </SpotlightCard>
            <SpotlightCard accent="emerald" className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <p className="font-mono-tabular text-xs text-slate-400">Credible Wire Alignment</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-emerald-400">
                {liveStats.verified}
              </p>
            </SpotlightCard>
            <SpotlightCard accent="amber" className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <p className="font-mono-tabular text-xs text-slate-400">Flagged for Framing Review</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-amber-400">
                {liveStats.review}
              </p>
            </SpotlightCard>
          </div>

          {/* Live Wire Search & Filter Bar */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <label htmlFor="liveSearch" className="sr-only">
                Search live headlines
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="liveSearch"
                type="search"
                value={liveQuery}
                onChange={(e) => setLiveQuery(e.target.value)}
                placeholder="Search live headlines, topics, or outlets..."
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-[#0d1526] py-2 pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="liveSourceFilter" className="sr-only">
                Filter by news outlet
              </label>
              <select
                id="liveSourceFilter"
                value={liveSourceFilter}
                onChange={(e) => setLiveSourceFilter(e.target.value)}
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-[#0d1526] px-3 py-2 text-sm text-slate-100 focus:border-sky-500"
              >
                <option value="">All Outlets ({uniqueLiveSources.length})</option>
                {uniqueLiveSources.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="liveScanFilter" className="sr-only">
                Filter by ML pre-scan status
              </label>
              <select
                id="liveScanFilter"
                value={liveScanFilter}
                onChange={(e) => setLiveScanFilter(e.target.value)}
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-[#0d1526] px-3 py-2 text-sm text-slate-100 focus:border-sky-500"
              >
                <option value="">All Pre-Scan Verdicts</option>
                <option value="Real">Verified Wire</option>
                <option value="Misleading">Review Framing</option>
                <option value="Fake">Elevated Risk</option>
              </select>
            </div>
          </div>

          {/* Live News Dispatch Stream */}
          <div className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-[#111827]">
            {liveLoading ? (
              <div className="space-y-4 p-6">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="animate-pulse space-y-2">
                    <div className="h-3 w-1/4 rounded bg-slate-800" />
                    <div className="h-5 w-3/4 rounded bg-slate-800/80" />
                    <div className="h-3 w-full rounded bg-slate-800/60" />
                  </div>
                ))}
              </div>
            ) : filteredLiveItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                No live wire stories match your current search filters.
              </div>
            ) : (
              filteredLiveItems.map((story) => {
                const scanColor =
                  story.pre_scan_label === 'Fake'
                    ? 'text-rose-400'
                    : story.pre_scan_label === 'Misleading'
                      ? 'text-amber-300'
                      : 'text-emerald-400';

                const scanText =
                  story.pre_scan_label === 'Real'
                    ? 'Verified Wire'
                    : story.pre_scan_label === 'Misleading'
                      ? 'Review Framing'
                      : 'Elevated Risk';

                return (
                  <article key={story.id} className="p-5 transition-colors hover:bg-slate-800/35">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-xs text-slate-400">
                      <div>
                        <span className="font-semibold text-sky-400">{story.source}</span>
                        <span aria-hidden="true" className="mx-2">·</span>
                        <span>{story.source_category}</span>
                        <span aria-hidden="true" className="mx-2">·</span>
                        <span className={`font-semibold ${scanColor}`}>
                          {scanText} ({story.pre_scan_risk_pct}% risk)
                        </span>
                      </div>
                      <span>{getRelativeTime(story.published_at)}</span>
                    </div>

                    <h3 className="font-editorial mt-2 text-lg font-bold text-slate-50">
                      {story.title}
                    </h3>

                    {story.summary && story.summary !== story.title && (
                      <p className="mt-1.5 max-w-[78ch] text-sm leading-relaxed text-slate-300">
                        {story.summary}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
                      {onInspectLiveStory && (
                        <button
                          type="button"
                          onClick={() => onInspectLiveStory(story)}
                          className="rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 font-semibold text-white transition-all hover:from-blue-500 hover:to-indigo-500"
                        >
                          Analyze in Forensic Engine
                        </button>
                      )}
                      <a
                        href={story.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-slate-300 underline decoration-slate-600 underline-offset-4 hover:text-sky-400 hover:decoration-sky-400"
                      >
                        <span>Read Original Source</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </>
      ) : (
        <>
          {/* Compact Tabular Summary Strip for Curated Hoax Archive */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <SpotlightCard accent="blue" className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <p className="font-mono-tabular text-xs text-slate-400">Monitored Cases</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-slate-50">
                {archiveStats.total_cases}
              </p>
            </SpotlightCard>
            <SpotlightCard accent="rose" className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <p className="font-mono-tabular text-xs text-slate-400">Active / Partly False</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-rose-400">
                {archiveStats.active_threats}
              </p>
            </SpotlightCard>
            <SpotlightCard accent="emerald" className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <p className="font-mono-tabular text-xs text-slate-400">Debunked</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-emerald-400">
                {archiveStats.debunked_today}
              </p>
            </SpotlightCard>
            <SpotlightCard accent="violet" className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <p className="font-mono-tabular text-xs text-slate-400">Tracked Shares</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-violet-300">
                {formatNumber(archiveStats.total_shares_today)}
              </p>
            </SpotlightCard>
          </div>

          {/* Archive Filter Bar */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filterPlatform" className="sr-only">
                Filter by platform
              </label>
              <select
                id="filterPlatform"
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value)}
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-[#0d1526] px-3 py-2 text-sm text-slate-100 focus:border-sky-500"
              >
                <option value="">All Platforms</option>
                <option value="twitter">Twitter</option>
                <option value="facebook">Facebook</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="youtube">YouTube</option>
              </select>
            </div>

            <div>
              <label htmlFor="filterCategory" className="sr-only">
                Filter by category
              </label>
              <select
                id="filterCategory"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-[#0d1526] px-3 py-2 text-sm text-slate-100 focus:border-sky-500"
              >
                <option value="">All Categories</option>
                <option value="politics">Politics</option>
                <option value="health">Health</option>
                <option value="science">Science</option>
                <option value="entertainment">Entertainment</option>
                <option value="tech">Tech</option>
              </select>
            </div>

            <div>
              <label htmlFor="filterStatus" className="sr-only">
                Filter by status
              </label>
              <select
                id="filterStatus"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-[#0d1526] px-3 py-2 text-sm text-slate-100 focus:border-sky-500"
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="debunked">Debunked</option>
                <option value="unverified">Unverified</option>
                <option value="partly_false">Partly False</option>
              </select>
            </div>

            <div>
              <label htmlFor="filterSort" className="sr-only">
                Sort feed
              </label>
              <select
                id="filterSort"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-[#0d1526] px-3 py-2 text-sm text-slate-100 focus:border-sky-500"
              >
                <option value="latest">Sort: Latest</option>
                <option value="most_shared">Sort: Most Shared</option>
                <option value="severity">Sort: Severity</option>
              </select>
            </div>
          </div>

          {/* Archive Dispatch List */}
          <div className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-[#111827]">
            {displayedArchiveItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                No threat dispatches match the selected filters.
              </div>
            ) : (
              displayedArchiveItems.map((item) => {
                const statusText =
                  item.status === 'unverified'
                    ? 'Unverified'
                    : item.status === 'debunked'
                      ? 'Debunked'
                      : item.status === 'partly_false'
                        ? 'Partly False'
                        : item.becon_analysis?.label || 'Active';

                const statusColor =
                  item.status === 'debunked'
                    ? 'text-emerald-400'
                    : item.status === 'unverified' || item.status === 'partly_false'
                      ? 'text-amber-300'
                      : 'text-rose-400';

                return (
                  <article key={item.id} className="p-5 transition-colors hover:bg-slate-800/35">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-xs text-slate-400">
                      <div>
                        <span className="font-semibold uppercase text-slate-200">{item.severity} Severity</span>
                        <span aria-hidden="true" className="mx-2">·</span>
                        <span className="capitalize">{item.category}</span>
                        <span aria-hidden="true" className="mx-2">·</span>
                        <span className="uppercase">{item.claim_type}</span>
                      </div>
                      <span>{getRelativeTime(item.first_detected)}</span>
                    </div>

                    <h3 className="font-editorial mt-2 text-lg font-bold text-slate-50">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="bg-transparent p-0 text-left text-inherit transition-colors hover:text-sky-400"
                      >
                        {item.title}
                      </button>
                    </h3>

                    <p className="mt-1.5 max-w-[75ch] text-sm leading-relaxed text-slate-300">
                      {item.summary}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 font-mono-tabular text-xs">
                      <div className="flex flex-wrap items-center gap-2 text-slate-400">
                        <span className={`font-semibold uppercase ${statusColor}`}>{statusText}</span>
                        {item.becon_analysis?.confidence ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Model Confidence {item.becon_analysis.confidence}%</span>
                          </>
                        ) : null}
                        <span aria-hidden="true">·</span>
                        <span>
                          {item.platforms.map((p) => `${p.name} ${formatNumber(p.shares)}`).join(', ')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <strong className="text-slate-100">{formatNumber(item.total_shares)} total shares</strong>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="bg-transparent p-0 font-semibold text-sky-400 underline decoration-sky-500/40 underline-offset-4 hover:text-sky-300 hover:decoration-sky-300"
                      >
                        Open Case Dossier
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {visibleCount < filteredArchiveItems.length && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 12)}
                className="min-h-[40px] rounded-lg border border-slate-700 bg-[#131d31] px-5 py-2 text-xs font-semibold text-slate-100 hover:border-sky-500 hover:text-sky-300"
              >
                Load More Dispatches
              </button>
            </div>
          )}
        </>
      )}

      <CardDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onInspectInAnalyzer={onLoadClaimToAnalyze}
      />
    </div>
  );
};
