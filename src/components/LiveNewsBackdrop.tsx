import React from 'react';
import { Pause, Play, RefreshCw } from 'lucide-react';
import { LiveNewsItem } from '../types';

interface LiveWireRibbonProps {
  items: LiveNewsItem[];
  loading: boolean;
  refreshing: boolean;
  autoUpdate: boolean;
  secondsUntilNext: number;
  error: string | null;
  onToggleAutoUpdate: () => void;
  onRefreshNow: () => void;
  onInspectItem: (item: LiveNewsItem) => void;
}

export const LiveWireRibbon: React.FC<LiveWireRibbonProps> = ({
  items,
  loading,
  refreshing,
  autoUpdate,
  secondsUntilNext,
  error,
  onToggleAutoUpdate,
  onRefreshNow,
  onInspectItem,
}) => {
  const tickerItems = items.slice(0, 14);
  const doubled = tickerItems.length > 0 ? [...tickerItems, ...tickerItems] : [];

  return (
    <div
      role="region"
      aria-label="Live updating news wire"
      className="border-b border-slate-800/90 bg-[#080d1a] text-slate-100"
    >
      <div className="mx-auto flex max-w-[1220px] items-center gap-4 px-6 py-2">
        {/* Live stream indicator (real live RSS polling) */}
        <div className="flex shrink-0 items-center gap-2 font-mono-tabular text-[11px] font-medium text-slate-200">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${
              error
                ? 'bg-amber-400'
                : autoUpdate
                  ? 'bg-emerald-400'
                  : 'bg-slate-500'
            }`}
          />
          <span className="whitespace-nowrap">
            {loading ? 'Connecting Wire' : error ? 'Wire Offline' : autoUpdate ? 'Live News' : 'Wire Paused'}
          </span>
        </div>

        {/* Smooth scrolling real news headlines (click any to analyze) */}
        <div className="live-wire-container relative min-w-0 flex-1 overflow-hidden">
          {loading ? (
            <p className="truncate font-mono-tabular text-xs text-slate-400">
              Fetching live global newsroom dispatches from BBC World, NPR, The Guardian, and FactCheck.org...
            </p>
          ) : error && doubled.length === 0 ? (
            <p className="truncate font-mono-tabular text-xs text-amber-300">{error}</p>
          ) : (
            <div className={`live-wire-track items-center gap-8 ${!autoUpdate ? 'live-wire-paused' : ''}`}>
              {doubled.map((story, idx) => (
                <button
                  key={`${story.id}_${idx}`}
                  type="button"
                  onClick={() => onInspectItem(story)}
                  title={`Click to analyze: ${story.title}`}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap bg-transparent p-0 text-left text-xs text-slate-200 transition-colors hover:text-sky-300"
                >
                  <span className="font-mono-tabular text-[11px] font-semibold text-sky-400">
                    {story.source}
                  </span>
                  <span className="max-w-[340px] truncate">{story.title}</span>
                  <span
                    className={`font-mono-tabular text-[10px] ${
                      story.pre_scan_label === 'Fake'
                        ? 'text-rose-400'
                        : story.pre_scan_label === 'Misleading'
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                    }`}
                  >
                    · {story.pre_scan_label === 'Real' ? 'Verified Wire' : story.pre_scan_label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Live Polling Controls */}
        <div className="hidden shrink-0 items-center gap-2 font-mono-tabular text-[11px] text-slate-400 sm:flex">
          {autoUpdate && !loading && (
            <span className="whitespace-nowrap">{secondsUntilNext}s</span>
          )}
          <button
            type="button"
            onClick={onToggleAutoUpdate}
            aria-label={autoUpdate ? 'Pause live news updates' : 'Resume live news updates'}
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-200 transition-colors hover:border-sky-500/60 hover:text-white"
          >
            {autoUpdate ? <Pause className="h-3 w-3" aria-hidden="true" /> : <Play className="h-3 w-3" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={onRefreshNow}
            disabled={refreshing}
            aria-label="Refresh live news wire now"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-200 transition-colors hover:border-sky-500/60 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface AmbientNewsBackgroundProps {
  items: LiveNewsItem[];
  paused: boolean;
}

/**
 * Subtle dark luminous ambient background wire gently drifting across the hero canvas.
 */
export const AmbientNewsBackground: React.FC<AmbientNewsBackgroundProps> = ({ items, paused }) => {
  if (items.length < 4) return null;

  const rowA = [...items.slice(0, 8), ...items.slice(0, 8)];
  const rowB = [...items.slice(8, 16), ...items.slice(8, 16)];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none opacity-[0.09]"
    >
      <div className="flex h-full flex-col justify-around py-6">
        <div className={`live-wire-track gap-6 ${paused ? 'live-wire-paused' : ''}`}>
          {rowA.map((story, idx) => (
            <div
              key={`bg_a_${story.id}_${idx}`}
              className="flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg border border-sky-300/40 bg-slate-900/40 px-4 py-2 font-mono-tabular text-xs text-sky-100"
            >
              <span className="font-semibold text-sky-300">{story.source}</span>
              <span>·</span>
              <span className="max-w-[320px] truncate">{story.title}</span>
            </div>
          ))}
        </div>

        <div className={`live-wire-track-reverse gap-6 ${paused ? 'live-wire-paused' : ''}`}>
          {rowB.map((story, idx) => (
            <div
              key={`bg_b_${story.id}_${idx}`}
              className="flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg border border-violet-300/40 bg-slate-900/40 px-4 py-2 font-mono-tabular text-xs text-violet-100"
            >
              <span className="font-semibold text-violet-300">{story.source}</span>
              <span>·</span>
              <span className="max-w-[320px] truncate">{story.title}</span>
            </div>
          ))}
        </div>

        <div className={`live-wire-track gap-6 ${paused ? 'live-wire-paused' : ''}`}>
          {rowA.map((story, idx) => (
            <div
              key={`bg_c_${story.id}_${idx}`}
              className="flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg border border-emerald-300/40 bg-slate-900/40 px-4 py-2 font-mono-tabular text-xs text-emerald-100"
            >
              <span className="font-semibold text-emerald-300">{story.source}</span>
              <span>·</span>
              <span className="max-w-[320px] truncate">{story.title}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
