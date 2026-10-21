import React, { useState, useRef } from 'react';
import { Header } from './components/Header';
import { BreakingTicker } from './components/BreakingTicker';
import { Hero } from './components/Hero';
import { AnalyzeTab } from './components/AnalyzeTab';
import { CompareTab } from './components/CompareTab';
import { BrowseViralTab } from './components/BrowseViralTab';
import { BenchmarkTab } from './components/BenchmarkTab';
import { DashboardTab } from './components/DashboardTab';
import { Footer } from './components/Footer';
import { PrivacyModal } from './components/PrivacyModal';
import { INITIAL_FEED_ITEMS, MODEL_METADATA } from './data/seedData';
import { ViralFeedItem, ClaimType } from './types';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'analyze' | 'compare' | 'browse' | 'benchmarks' | 'dashboard'>('analyze');
  const [feedItems, setFeedItems] = useState<ViralFeedItem[]>(INITIAL_FEED_ITEMS);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [injectedClaim, setInjectedClaim] = useState<string>('');

  const tabsRef = useRef<HTMLElement>(null);

  const handleBeginAnalysis = () => {
    setActiveTab('analyze');
    setTimeout(() => {
      tabsRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleBenchmarkClick = () => {
    setActiveTab('benchmarks');
    setTimeout(() => {
      tabsRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleLoadClaimToAnalyze = (claim: string) => {
    setInjectedClaim(claim);
    setActiveTab('analyze');
    setTimeout(() => {
      tabsRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleRefreshFeed = async () => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    setFeedItems((prev) =>
      prev.map((item) => ({
        ...item,
        last_updated: new Date().toISOString(),
        total_shares: item.total_shares + Math.floor(Math.random() * 45),
      }))
    );
  };

  const handleRecordFeedback = (feedback: {
    correct: boolean;
    input_mode: ClaimType;
    predicted_label: string;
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
      // Ignored if local storage restricted
    }
  };

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />

      <div className="app-shell">
        <Header
          activeTab={activeTab}
          onNavClick={(tab) => setActiveTab(tab)}
          onQuickScan={handleBeginAnalysis}
        />

        <BreakingTicker />

        <Hero
          onBeginClick={handleBeginAnalysis}
          onBenchmarkClick={handleBenchmarkClick}
        />

        <nav ref={tabsRef} className="main-tabs">
          <button
            type="button"
            className={`main-tab ${activeTab === 'analyze' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('analyze')}
          >
            Analyze Engine
          </button>
          <button
            type="button"
            className={`main-tab ${activeTab === 'compare' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('compare')}
          >
            Differential Compare
          </button>
          <button
            type="button"
            className={`main-tab ${activeTab === 'browse' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('browse')}
          >
            Viral Threat Feed
          </button>
          <button
            type="button"
            className={`main-tab ${activeTab === 'benchmarks' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('benchmarks')}
          >
            Multi-Dataset Benchmarks
          </button>
          <button
            type="button"
            className={`main-tab ${activeTab === 'dashboard' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            System Architecture
          </button>
        </nav>

        {activeTab === 'analyze' && (
          <AnalyzeTab
            initialText={injectedClaim}
            onRecordFeedback={handleRecordFeedback}
          />
        )}

        {activeTab === 'compare' && (
          <CompareTab />
        )}

        {activeTab === 'browse' && (
          <BrowseViralTab
            items={feedItems}
            onRefreshFeed={handleRefreshFeed}
          />
        )}

        {activeTab === 'benchmarks' && (
          <BenchmarkTab
            onLoadClaimToAnalyze={handleLoadClaimToAnalyze}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardTab metadata={MODEL_METADATA} />
        )}

        <Footer
          onOpenPrivacy={() => setIsPrivacyOpen(true)}
          onOpenDashboard={() => setActiveTab('dashboard')}
        />

        <PrivacyModal
          isOpen={isPrivacyOpen}
          onClose={() => setIsPrivacyOpen(false)}
        />
      </div>
    </>
  );
};

export default App;
