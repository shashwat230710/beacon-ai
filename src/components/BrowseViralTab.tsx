import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, ExternalLink, Flag, Pause, Play, RefreshCw, Search } from 'lucide-react';
import { LiveNewsItem, ReviewQueueItem, ViralFeedItem } from '../types';
import { fetchHumanReviewQueue, updateReviewItemStatus } from '../services/webVerify';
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
  const [feedMode, setFeedMode] = useState<'live' | 'review' | 'patterns'>('live');
  const [liveQuery, setLiveQuery] = useState('');
  const [liveSourceFilter, setLiveSourceFilter] = useState('');
  const [liveCategoryFilter, setLiveCategoryFilter] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ViralFeedItem | null>(null);

  const [reviewQueue, setReviewQueue] = useState<ReviewQueueItem[]>([]);
  const [reviewLoading, setReviewLoading] = useState(false);

  const loadReviewQueue = async () => {
    setReviewLoading(true);
    try {
      const serverItems = await fetchHumanReviewQueue();
      setReviewQueue(serverItems);
    } finally {
      setReviewLoading(false);
    }
  };

  useEffect(() => {
    void loadReviewQueue();
  }, [feedMode]);

  const handleToggleReviewStatus = async (item: ReviewQueueItem) => {
    const nextStatus = item.status === 'reviewed' ? 'open' : 'reviewed';
    const updated = await updateReviewItemStatus(item.id, nextStatus);
    if (updated) {
      setReviewQueue((prev) => prev.map((r) => (r.id === item.id ? updated : r)));
    } else {
      setReviewQueue((prev) =>
        prev.map((r) => (r.id === item.id ? { ...r, status: nextStatus } : r))
      );
    }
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
      await loadReviewQueue();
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
      if (liveCategoryFilter && item.source_category !== liveCategoryFilter) return false;
      if (q && !`${item.title} ${item.summary} ${item.source}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [liveNewsItems, liveQuery, liveSourceFilter, liveCategoryFilter]);

  const liveStats = useMemo(() => {
    const factChecks = liveNewsItems.filter((i) => i.source_category === 'Fact-Check Desk').length;
    const supported = liveNewsItems.filter((i) => i.pre_scan_label === 'Claim supported').length;
    const pendingReview = reviewQueue.filter((r) => r.status === 'open').length;
    return {
      total: liveNewsItems.length,
      sources: liveActiveSources.length,
      factChecks,
      supported,
      pendingReview,
    };
  }, [liveNewsItems, liveActiveSources, reviewQueue]);

  return (
    <div className="fade-in-panel space-y-6 py-8" id="tab-browse">
      <RevealOnScroll>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <p className="font-mono-tabular text-xs font-medium text-sky-400">
              Real Fact-Checks · Live News Wire · Human Review Queue
            </p>
            <h2 className="font-editorial mt-1 text-3xl font-bold text-slate-50">
              Live Fact-Check Feed &amp; Human Review Queue
            </h2>
            <p className="mt-1 max-w-[68ch] text-sm text-slate-300">
              Built from live RSS fact-checking desks (FactCheck.org, PolitiFact, Snopes) and global wires instead of static seed data — plus a live Human Review Queue for disputed Becon AI results.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${liveAutoUpdate ? 'bg-emerald-400' : 'bg-slate-500'}`}
              />
              {liveAutoUpdate ? `Sync ${liveSecondsUntilNext}s` : 'Paused'}
            </span>
            <button
              type="button"
              onClick={onToggleLiveAutoUpdate}
              className="btn-tactile btn-ghost-glow inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-[#131d31] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white"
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
              onClick={() => void handleRefresh()}
              className="btn-tactile btn-primary-sheen inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              {isRefreshing ? 'Syncing...' : 'Sync Now'}
            </button>
          </div>
        </div>
      </RevealOnScroll>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Feed view mode"
          className="inline-flex flex-wrap rounded-xl border border-slate-800 bg-[#0d1526] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={feedMode === 'live'}
            onClick={() => setFeedMode('live')}
            className={`btn-tactile whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              feedMode === 'live'
                ? 'bg-sky-500/20 text-sky-200'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Live Fact-Checks &amp; Wire ({liveNewsItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={feedMode === 'review'}
            onClick={() => setFeedMode('review')}
            className={`btn-tactile whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              feedMode === 'review'
                ? 'bg-amber-500/20 text-amber-200'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Human Review Queue ({reviewQueue.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={feedMode === 'patterns'}
            onClick={() => setFeedMode('patterns')}
            className={`btn-tactile whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              feedMode === 'patterns'
                ? 'bg-violet-500/20 text-violet-200'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Scam &amp; Hoax Patterns ({items.length})
          </button>
        </div>

        {liveFetchedAt && (
          <p className="font-mono-tabular text-xs text-slate-400">
            Last live sync: {new Date(liveFetchedAt).toLocaleTimeString()}
          </p>
        )}
      </div>

      {/* LIVE FACT-CHECKS & WIRE */}
      {feedMode === 'live' && (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <SpotlightCard accent="blue" className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <p className="font-mono-tabular text-xs text-slate-400">Live Items Synced</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-slate-50">
                {liveStats.total}
              </p>
            </SpotlightCard>
            <SpotlightCard accent="rose" className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <p className="font-mono-tabular text-xs text-slate-400">Fact-Check Desks</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-rose-400">
                {liveStats.factChecks}
              </p>
            </SpotlightCard>
            <SpotlightCard accent="emerald" className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <p className="font-mono-tabular text-xs text-slate-400">Active RSS Feeds</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-emerald-400">
                {liveStats.sources}
              </p>
            </SpotlightCard>
            <SpotlightCard accent="amber" className="rounded-xl border border-slate-800 bg-[#111827] p-4">
              <p className="font-mono-tabular text-xs text-slate-400">Pending Human Reviews</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-amber-400">
                {liveStats.pendingReview}
              </p>
            </SpotlightCard>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <label htmlFor="liveSearch" className="sr-only">
                Search live fact-checks and headlines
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
                placeholder="Search live fact-checks, headlines, or outlets..."
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-[#0d1526] py-2 pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by outlet"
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
              <select
                aria-label="Filter by desk category"
                value={liveCategoryFilter}
                onChange={(e) => setLiveCategoryFilter(e.target.value)}
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-[#0d1526] px-3 py-2 text-sm text-slate-100 focus:border-sky-500"
              >
                <option value="">All Desks</option>
                <option value="Fact-Check Desk">Fact-Check Desks Only</option>
                <option value="Global Wire">Global Wires</option>
                <option value="Public Media">Public Media</option>
                <option value="World Desk">World Desk</option>
              </select>
            </div>
          </div>

          <div className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-[#111827]">
            {liveLoading ? (
              <div className="space-y-4 p-6">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="animate-pulse space-y-2">
                    <div className="h-3 w-1/4 rounded bg-slate-800" />
                    <div className="h-5 w-3/4 rounded bg-slate-800/80" />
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
                  story.source_category === 'Fact-Check Desk' ||
                  story.pre_scan_label === 'Claim contradicted'
                    ? 'text-rose-400'
                    : story.pre_scan_label === 'Claim supported'
                      ? 'text-emerald-400'
                      : 'text-amber-300';

                return (
                  <article key={story.id} className="row-hover-shift p-5 hover:bg-slate-800/35">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-xs text-slate-400">
                      <div>
                        <span className="font-semibold text-sky-400">{story.source}</span>
                        <span aria-hidden="true" className="mx-2">·</span>
                        <span>{story.source_category}</span>
                        <span aria-hidden="true" className="mx-2">·</span>
                        <span className={`font-semibold ${scanColor}`}>
                          {story.source_category === 'Fact-Check Desk'
                            ? 'Published Fact-Check'
                            : story.pre_scan_label}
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
                          className="btn-tactile btn-primary-sheen rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 font-semibold text-white hover:from-blue-500 hover:to-indigo-500"
                        >
                          Verify in Becon 2.0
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
      )}

      {/* HUMAN REVIEW QUEUE (Backed by /v1/feedback) */}
      {feedMode === 'review' && (
        <section className="space-y-4">
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 text-xs leading-relaxed text-amber-100">
            <strong className="font-semibold text-amber-300">Human-in-the-Loop Verification: </strong>
            When users dispute a Becon AI result in the Verify tab, the case appears here for editorial review and calibration.
          </div>

          <div className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-[#111827]">
            {reviewLoading ? (
              <div className="p-6 text-center text-xs text-slate-400">Loading review queue...</div>
            ) : reviewQueue.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                No disputed verdicts in the review queue yet.
              </div>
            ) : (
              reviewQueue.map((item) => (
                <article key={item.id} className="row-hover-shift p-5 hover:bg-slate-800/30">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-xs text-slate-400">
                    <div className="flex flex-wrap items-center gap-2">
                      <Flag className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      <span className="uppercase text-sky-400">{item.input_mode}</span>
                      <span>·</span>
                      <span>Predicted: <strong className="text-slate-100">{item.predicted_label}</strong></span>
                      <span>·</span>
                      <span className={item.correct ? 'text-emerald-400' : 'text-rose-400'}>
                        {item.correct ? 'Confirmed Accurate' : 'Disputed by User'}
                      </span>
                    </div>
                    <span>{getRelativeTime(item.timestamp)}</span>
                  </div>

                  {item.excerpt_preview && (
                    <p className="mt-2 text-sm text-slate-100">"{item.excerpt_preview}"</p>
                  )}
                  {item.notes && (
                    <p className="mt-1 text-xs text-slate-400">Reviewer note: {item.notes}</p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void handleToggleReviewStatus(item)}
                      className={`btn-tactile inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold ${
                        item.status === 'reviewed'
                          ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                          : 'border-amber-500/40 bg-amber-950/30 text-amber-200'
                      }`}
                    >
                      {item.status === 'reviewed' ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Reviewed (Re-open)</span>
                        </>
                      ) : (
                        <>
                          <Clock className="h-3.5 w-3.5" />
                          <span>Open · Mark Reviewed</span>
                        </>
                      )}
                    </button>

                    {onLoadClaimToAnalyze && item.excerpt_preview && (
                      <button
                        type="button"
                        onClick={() => onLoadClaimToAnalyze(item.excerpt_preview!)}
                        className="btn-tactile btn-ghost-glow min-h-[34px] rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-200 hover:text-white"
                      >
                        Re-Check in Verifier
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      )}

      {/* ILLUSTRATIVE SCAM & HOAX PATTERN EXAMPLES */}
      {feedMode === 'patterns' && (
        <section className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4 text-xs text-slate-300">
            <strong className="text-slate-100">Illustrative Pattern Library: </strong>
            These clearly marked examples demonstrate recurring scam and hoax formats (digital arrest, KYC phishing, recycled photos) for training and testing. Live fact-checks are shown in the first tab.
          </div>

          <div className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-[#111827]">
            {items.map((item) => (
              <article key={item.id} className="row-hover-shift p-5 hover:bg-slate-800/35">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-xs text-slate-400">
                  <div>
                    <span className="font-semibold uppercase text-violet-300">Illustrative Pattern</span>
                    <span aria-hidden="true" className="mx-2">·</span>
                    <span className="capitalize">{item.category}</span>
                    <span aria-hidden="true" className="mx-2">·</span>
                    <span className="uppercase">{item.claim_type}</span>
                  </div>
                  <span className="font-semibold text-rose-400">{item.becon_analysis?.label}</span>
                </div>

                <h3 className="font-editorial mt-2 text-lg font-bold text-slate-50">
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="bg-transparent p-0 text-left text-inherit hover:text-sky-400"
                  >
                    {item.title}
                  </button>
                </h3>
                <p className="mt-1.5 max-w-[75ch] text-sm leading-relaxed text-slate-300">
                  {item.summary}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  {onLoadClaimToAnalyze && (
                    <button
                      type="button"
                      onClick={() => onLoadClaimToAnalyze(item.full_text)}
                      className="btn-tactile btn-primary-sheen rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 font-semibold text-white hover:from-blue-500 hover:to-indigo-500"
                    >
                      Test Pattern in Verifier
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="btn-tactile bg-transparent p-0 font-semibold text-sky-400 underline decoration-sky-500/40 underline-offset-4 hover:text-sky-300"
                  >
                    Open Pattern Notes
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <CardDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onInspectInAnalyzer={onLoadClaimToAnalyze}
      />
    </div>
  );
};
