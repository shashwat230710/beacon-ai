import React from 'react';

interface HeaderProps {
  activeTab: string;
  onNavClick: (tab: 'analyze' | 'compare' | 'browse' | 'benchmarks' | 'dashboard') => void;
  onQuickScan: () => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, onNavClick, onQuickScan }) => {
  return (
    <header className="site-header" style={{ gap: '2rem' }}>
      {/* Zone 1: Brand Wordmark */}
      <div
        className="brand"
        onClick={() => onNavClick('analyze')}
        style={{ cursor: 'pointer', flexShrink: 0 }}
      >
        <div className="brand__mark">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2 L22 12 L12 22 L2 12 Z" />
          </svg>
        </div>
        <div>
          <div className="brand__name">BECON AI</div>
          <div className="brand__tagline">Forensic Intelligence against Misinformation</div>
        </div>
      </div>

      {/* Zone 2: Single-line concise nav links */}
      <nav className="header-nav" style={{ flexShrink: 0 }}>
        <button
          type="button"
          style={{ color: activeTab === 'analyze' ? 'var(--accent-red-bright)' : undefined }}
          onClick={() => onNavClick('analyze')}
        >
          Analyze
        </button>
        <button
          type="button"
          style={{ color: activeTab === 'compare' ? 'var(--accent-red-bright)' : undefined }}
          onClick={() => onNavClick('compare')}
        >
          Compare
        </button>
        <button
          type="button"
          style={{ color: activeTab === 'browse' ? 'var(--accent-red-bright)' : undefined }}
          onClick={() => onNavClick('browse')}
        >
          Viral Feed
        </button>
        <button
          type="button"
          style={{ color: activeTab === 'benchmarks' ? 'var(--accent-red-bright)' : undefined }}
          onClick={() => onNavClick('benchmarks')}
        >
          Benchmarks
        </button>
        <button
          type="button"
          style={{ color: activeTab === 'dashboard' ? 'var(--accent-red-bright)' : undefined }}
          onClick={() => onNavClick('dashboard')}
        >
          Architecture
        </button>
      </nav>

      {/* Zone 3: 1 Primary Action */}
      <div style={{ flexShrink: 0 }}>
        <button
          type="button"
          className="btn btn--sm btn--primary"
          onClick={onQuickScan}
        >
          ▶ New Scan
        </button>
      </div>
    </header>
  );
};
