import React, { useState } from 'react';
import { ArrowRight, ExternalLink, Pause, Play, RefreshCw } from 'lucide-react';
import heroNewsroomImg from '../assets/images/hero_newsroom_command_1797388465587.jpg';
import { LiveNewsItem, UiLanguage } from '../types';
import { UI_TRANSLATIONS } from '../i18n/translations';
import { AmbientNewsBackground } from './LiveNewsBackdrop';
import { HeroParallaxLayer, SpotlightCard } from './InteractiveEffects';

interface HeroProps {
  lang: UiLanguage;
  onBeginClick: () => void;
  onStudyClick: () => void;
  onOpenLiveWire: () => void;
  onInspectLiveStory: (item: LiveNewsItem) => void;
  liveItems: LiveNewsItem[];
  activeSources: string[];
  fetchedAt: string | null;
  loading: boolean;
  refreshing: boolean;
  autoUpdate: boolean;
  secondsUntilNext: number;
  error: string | null;
  onToggleAutoUpdate: () => void;
  onRefreshNow: () => void;
}

function formatRelativeTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(ms) || ms < 60_000) return 'just now';
  const mins = Math.floor(ms / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export const Hero: React.FC<HeroProps> = ({
  lang,
  onBeginClick,
  onStudyClick,
  onOpenLiveWire,
  onInspectLiveStory,
  liveItems,
  activeSources,
  fetchedAt,
  loading,
  refreshing,
  autoUpdate,
  secondsUntilNext,
  error,
  onToggleAutoUpdate,
  onRefreshNow,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);
  const featuredStories = liveItems.slice(0, 4);
  const t = UI_TRANSLATIONS[lang];

  return (
    <section className="relative overflow-hidden border-b border-slate-800/90 bg-[#0b1120]">
      {!heroImgError && (
        <HeroParallaxLayer
          speed={0.14}
          className="pointer-events-none absolute inset-0"
        >
          <img
            src={heroNewsroomImg}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="h-full w-full object-cover object-center opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0b1120] via-[#0b1120]/88 to-[#0b1120]/75" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120] via-transparent to-[#0b1120]/50" />
        </HeroParallaxLayer>
      )}

      <div aria-hidden="true" className="hero-ambient-mesh pointer-events-none absolute inset-0" />
      <AmbientNewsBackground items={liveItems} paused={!autoUpdate} />

      <div className="relative z-10 mx-auto max-w-[1220px] px-6 py-11 lg:py-14">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Becon AI 2.0 Two-Question Verification Mission */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="font-mono-tabular mb-3 text-xs font-medium text-sky-400">
                {t.heroKicker}
              </p>

              <h1 className="font-editorial m-0 text-[clamp(2.1rem,3.6vw,3.15rem)] font-bold leading-[1.12] tracking-tight text-white">
                {t.heroTitleStart}{' '}
                <span className="bg-gradient-to-r from-sky-400 via-violet-400 to-emerald-400 bg-clip-text text-transparent">
                  {t.heroTitleAccent}
                </span>
              </h1>

              <p className="mt-4 max-w-[54ch] text-[15.5px] leading-relaxed text-slate-300">
                {t.heroSubtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onBeginClick}
                  className="btn-tactile btn-primary-sheen min-h-[44px] whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-blue-500 hover:to-indigo-500"
                >
                  {t.heroPrimaryCta}
                </button>
                <button
                  type="button"
                  onClick={onStudyClick}
                  className="btn-tactile btn-ghost-glow min-h-[44px] whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900/70 px-5 py-2.5 text-sm font-semibold text-slate-100 backdrop-blur-sm"
                >
                  {t.heroSecondaryCta}
                </button>
              </div>
            </div>

            <div className="mt-8 border-t border-slate-800 pt-4 text-xs text-slate-400">
              <span className="font-semibold text-slate-200">Live fact-check &amp; news feeds:</span>{' '}
              <span>
                {activeSources.length > 0
                  ? activeSources.join(' · ')
                  : 'FactCheck.org · PolitiFact · Snopes · BBC World · NPR News'}
              </span>
            </div>
          </div>

          {/* Right Column: Interactive Dark Glass Live Newsroom & Fact-Check Wire */}
          <div className="flex flex-col lg:col-span-6">
            <SpotlightCard
              tone="blue"
              className="flex h-full flex-col justify-between rounded-xl border border-slate-700/80 bg-[#111827]/88 p-5 backdrop-blur-md"
            >
              <div>
                <div className="flex flex-col gap-2.5 border-b border-slate-800 pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        error ? 'bg-amber-400' : autoUpdate ? 'bg-emerald-400' : 'bg-slate-500'
                      }`}
                    />
                    <h2 className="font-editorial text-sm font-bold text-slate-50">
                      Live Fact-Check &amp; Newsroom Wire
                    </h2>
                    <span className="font-mono-tabular whitespace-nowrap text-[11px] text-slate-400">
                      · {autoUpdate ? `Sync ${secondsUntilNext}s` : 'Paused'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleAutoUpdate}
                      aria-label={autoUpdate ? 'Pause background news updates' : 'Resume background news updates'}
                      className="btn-tactile btn-ghost-glow inline-flex h-7 items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 font-mono-tabular text-[11px] font-medium text-slate-300 hover:text-white"
                    >
                      {autoUpdate ? (
                        <>
                          <Pause className="h-3 w-3" aria-hidden="true" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3" aria-hidden="true" />
                          <span>Resume</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={onRefreshNow}
                      disabled={refreshing}
                      aria-label="Refresh live wire"
                      className="btn-tactile btn-ghost-glow inline-flex h-7 items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 font-mono-tabular text-[11px] font-medium text-slate-300 hover:text-white disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
                      <span>Sync</span>
                    </button>
                  </div>
                </div>

                <div className="mt-2 divide-y divide-slate-800/90">
                  {loading ? (
                    <div className="space-y-3 py-4">
                      {[1, 2, 3, 4].map((n) => (
                        <div key={n} className="animate-pulse space-y-1.5">
                          <div className="h-3 w-1/3 rounded bg-slate-800" />
                          <div className="h-4 w-5/6 rounded bg-slate-800/70" />
                        </div>
                      ))}
                    </div>
                  ) : error && featuredStories.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-300">
                      <p>{error}</p>
                      <button
                        type="button"
                        onClick={onRefreshNow}
                        className="btn-tactile mt-2 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-white hover:border-sky-400"
                      >
                        Retry Live Connection
                      </button>
                    </div>
                  ) : (
                    featuredStories.map((story) => {
                      const scanColor =
                        story.pre_scan_label === 'Claim contradicted'
                          ? 'text-rose-400'
                          : story.pre_scan_label === 'Claim supported'
                            ? 'text-emerald-400'
                            : 'text-amber-400';

                      return (
                        <article
                          key={story.id}
                          className="row-hover-shift py-2.5 px-1 transition-colors hover:bg-slate-800/30"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[11px] text-slate-400">
                            <div>
                              <span className="font-semibold text-sky-300">{story.source}</span>
                              <span aria-hidden="true" className="mx-1.5">·</span>
                              <span>{formatRelativeTime(story.published_at)}</span>
                              <span aria-hidden="true" className="mx-1.5">·</span>
                              <span className={`font-semibold ${scanColor}`}>
                                {story.source_category === 'Fact-Check Desk'
                                  ? 'Fact-Check Desk'
                                  : story.pre_scan_label}
                              </span>
                            </div>
                          </div>

                          <div className="mt-1 flex items-start justify-between gap-3">
                            <p className="line-clamp-2 text-[13.5px] font-medium leading-snug text-slate-100">
                              {story.title}
                            </p>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onInspectLiveStory(story)}
                                className="btn-tactile whitespace-nowrap rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-100 hover:border-sky-400 hover:bg-sky-500/20 hover:text-sky-200"
                              >
                                Verify
                              </button>
                              <a
                                href={story.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open original article from ${story.source}`}
                                className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:text-sky-300"
                              >
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 font-mono-tabular text-[11px] text-slate-400">
                <span>
                  {fetchedAt
                    ? `Last synced ${new Date(fetchedAt).toLocaleTimeString()}`
                    : 'Real-time RSS wire monitor'}
                </span>
                <button
                  type="button"
                  onClick={onOpenLiveWire}
                  className="btn-tactile inline-flex items-center gap-1 bg-transparent p-0 font-semibold text-sky-400 hover:text-sky-300"
                >
                  <span>Explore Wire &amp; Review Queue ({liveItems.length})</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </SpotlightCard>
          </div>
        </div>
      </div>
    </section>
  );
};
