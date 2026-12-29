import React, { useEffect, useRef, useState } from 'react';
import { Header, AppTab } from './components/Header';
import { LiveWireRibbon } from './components/LiveNewsBackdrop';
import { Hero } from './components/Hero';
import { ForensicShowcase } from './components/ForensicShowcase';
import {
  ScrollProgressBar,
  RevealOnScroll,
  ScrollToTopButton,
} from './components/InteractiveEffects';
import { AnalyzeTab } from './components/AnalyzeTab';
import { StudyHubTab } from './components/StudyHubTab';
import { CompareTab } from './components/CompareTab';
import { BrowseViralTab } from './components/BrowseViralTab';
import { BenchmarkTab } from './components/BenchmarkTab';
import { Footer } from './components/Footer';
import { PrivacyModal } from './components/PrivacyModal';
import { ShareReportModal } from './components/ShareReportModal';
import { INITIAL_FEED_ITEMS, MODEL_METADATA } from './data/seedData';
import {
  ClaimType,
  LiveNewsItem,
  ShareableReportCard,
  UiLanguage,
  VerdictLabel,
  ViralFeedItem,
} from './types';
import { useLiveNews } from './hooks/useLiveNews';
import { fetchShareableReport } from './services/webVerify';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('analyze');
  const [lang, setLang] = useState<UiLanguage>('en');
  const [feedItems, setFeedItems] = useState<ViralFeedItem[]>(INITIAL_FEED_ITEMS);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [injectedClaim, setInjectedClaim] = useState<string>('');
  const [autoAnalyzeNonce, setAutoAnalyzeNonce] = useState<number>(0);
  const [preferredAnalyzeMode, setPreferredAnalyzeMode] = useState<ClaimType>('text');
  const [preferredStudyMedia, setPreferredStudyMedia] = useState<ClaimType>('text');
  const [openedSharedCard, setOpenedSharedCard] = useState<ShareableReportCard | null>(null);

  const liveNews = useLiveNews();
  const mainRef = useRef<HTMLElement>(null);

  // Support opening a shared report short link like /?report=<slug>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get('report');
    if (!slug) return;
    fetchShareableReport(slug)
      .then((card) => setOpenedSharedCard(card))
      .catch(() => undefined);
  }, []);

  const scrollToWorkspace = () => {
    window.setTimeout(() => {
      mainRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleBeginAnalysis = () => {
    setActiveTab('analyze');
    scrollToWorkspace();
  };

  const handleOpenStudy = (mediaType: ClaimType = 'text') => {
    setPreferredStudyMedia(mediaType);
    setActiveTab('study');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoadClaimToAnalyze = (claim: string) => {
    setInjectedClaim(claim);
    setPreferredAnalyzeMode('text');
    setAutoAnalyzeNonce((n) => n + 1);
    setActiveTab('analyze');
    scrollToWorkspace();
  };

  const handleInspectLiveStory = (story: LiveNewsItem) => {
    const excerpt =
      story.summary && story.summary !== story.title
        ? `${story.title}. ${story.summary} (Source: ${story.source})`
        : `${story.title} (Source: ${story.source})`;
    setInjectedClaim(excerpt);
    setPreferredAnalyzeMode('text');
    setAutoAnalyzeNonce((n) => n + 1);
    setActiveTab('analyze');
    scrollToWorkspace();
  };

  const handleTryAnalyzeMode = (mode: ClaimType) => {
    setPreferredAnalyzeMode(mode);
    setActiveTab('analyze');
    scrollToWorkspace();
  };

  const handleRefreshFeed = async () => {
    await liveNews.refreshNow();
    setFeedItems((prev) =>
      prev.map((item) => ({
        ...item,
        last_updated: new Date().toISOString(),
      }))
    );
  };

  const handleRecordFeedback = (feedback: {
    correct: boolean;
    input_mode: ClaimType;
    predicted_label: VerdictLabel;
    notes: string;
  }) => {
    try {
      const existing = JSON.parse(localStorage.getItem('becon_feedback') || '[]');
      existing.push({
        ...feedback,
        id: `fb_${Date.now()}`,
        timestamp: new Date().toISOString(),
      });
      localStorage.setItem('becon_feedback', JSON.stringify(existing));
    } catch {
      // Ignore storage quota errors
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-50">
      <ScrollProgressBar />

      <Header
        activeTab={activeTab}
        lang={lang}
        onChangeLang={setLang}
        onNavClick={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onQuickScan={handleBeginAnalysis}
      />

      <LiveWireRibbon
        items={liveNews.items}
        loading={liveNews.loading}
        refreshing={liveNews.refreshing}
        autoUpdate={liveNews.autoUpdate}
        secondsUntilNext={liveNews.secondsUntilNext}
        error={liveNews.error}
        onToggleAutoUpdate={liveNews.toggleAutoUpdate}
        onRefreshNow={() => void liveNews.refreshNow()}
        onInspectItem={handleInspectLiveStory}
      />

      {activeTab === 'analyze' && (
        <Hero
          lang={lang}
          onBeginClick={handleBeginAnalysis}
          onStudyClick={() => handleOpenStudy('text')}
          onOpenLiveWire={() => {
            setActiveTab('browse');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onInspectLiveStory={handleInspectLiveStory}
          liveItems={liveNews.items}
          activeSources={liveNews.activeSources}
          fetchedAt={liveNews.fetchedAt}
          loading={liveNews.loading}
          refreshing={liveNews.refreshing}
          autoUpdate={liveNews.autoUpdate}
          secondsUntilNext={liveNews.secondsUntilNext}
          error={liveNews.error}
          onToggleAutoUpdate={liveNews.toggleAutoUpdate}
          onRefreshNow={() => void liveNews.refreshNow()}
        />
      )}

      <div className="mx-auto max-w-[1220px] px-6">
        {activeTab === 'analyze' && (
          <ForensicShowcase onSelectModality={handleTryAnalyzeMode} />
        )}

        <main ref={mainRef} className="scroll-mt-24">
          {activeTab === 'analyze' && (
            <RevealOnScroll>
              <AnalyzeTab
                lang={lang}
                onChangeLang={setLang}
                initialText={injectedClaim}
                initialMode={preferredAnalyzeMode}
                autoAnalyzeNonce={autoAnalyzeNonce}
                onOpenStudyGuide={handleOpenStudy}
                onRecordFeedback={handleRecordFeedback}
              />
            </RevealOnScroll>
          )}

          {activeTab === 'study' && (
            <StudyHubTab
              initialMediaType={preferredStudyMedia}
              onTryAnalyzeMode={handleTryAnalyzeMode}
            />
          )}

          {activeTab === 'compare' && <CompareTab />}

          {activeTab === 'browse' && (
            <BrowseViralTab
              items={feedItems}
              liveNewsItems={liveNews.items}
              liveActiveSources={liveNews.activeSources}
              liveFetchedAt={liveNews.fetchedAt}
              liveLoading={liveNews.loading}
              liveAutoUpdate={liveNews.autoUpdate}
              liveSecondsUntilNext={liveNews.secondsUntilNext}
              onToggleLiveAutoUpdate={liveNews.toggleAutoUpdate}
              onRefreshFeed={handleRefreshFeed}
              onLoadClaimToAnalyze={handleLoadClaimToAnalyze}
              onInspectLiveStory={handleInspectLiveStory}
            />
          )}

          {activeTab === 'benchmarks' && (
            <BenchmarkTab
              metadata={MODEL_METADATA}
              onLoadClaimToAnalyze={handleLoadClaimToAnalyze}
            />
          )}
        </main>
      </div>

      <Footer
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
        onOpenBenchmarks={() => {
          setActiveTab('benchmarks');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenStudy={() => {
          setActiveTab('study');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <ScrollToTopButton />

      <PrivacyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />

      <ShareReportModal
        card={openedSharedCard}
        lang={lang}
        onClose={() => {
          setOpenedSharedCard(null);
          if (window.location.search.includes('report=')) {
            window.history.replaceState({}, '', window.location.pathname);
          }
        }}
      />
    </div>
  );
};

export default App;
