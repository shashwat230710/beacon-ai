import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { UiLanguage } from '../types';

export type AppTab = 'analyze' | 'study' | 'compare' | 'browse' | 'benchmarks';

interface HeaderProps {
  activeTab: AppTab;
  lang: UiLanguage;
  onChangeLang: (lang: UiLanguage) => void;
  onNavClick: (tab: AppTab) => void;
  onQuickScan: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'analyze', label: 'Verify' },
  { id: 'browse', label: 'Live Wire' },
  { id: 'study', label: 'Deep Study' },
  { id: 'compare', label: 'Compare' },
  { id: 'benchmarks', label: 'Eval Suite' },
];

const LANG_OPTIONS: Array<{ id: UiLanguage; shortLabel: string; fullLabel: string }> = [
  { id: 'en', shortLabel: 'EN', fullLabel: 'English' },
  { id: 'hi', shortLabel: 'हिं', fullLabel: 'हिन्दी' },
  { id: 'mr', shortLabel: 'मरा', fullLabel: 'मराठी' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  lang,
  onChangeLang,
  onNavClick,
  onQuickScan,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (tab: AppTab) => {
    onNavClick(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0b1120]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1220px] items-center justify-between gap-3 px-4 py-3.5 sm:gap-6 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('analyze')}
          className="btn-tactile inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap bg-transparent p-0 text-left"
        >
          <span
            aria-hidden="true"
            className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 text-white shadow-xs"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M12 3 L21 12 L12 21 L3 12 Z" />
              <circle cx="12" cy="12" r="2.2" fill="#34d399" stroke="none" />
            </svg>
          </span>
          <span className="font-editorial text-lg font-bold tracking-tight text-slate-50">
            Becon AI
          </span>
        </button>

        {/* Zone 2: 5 concise single-line nav links with smooth hover underline */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-5 lg:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-active={isActive ? 'true' : 'false'}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelect(item.id)}
                className={`nav-link-underline shrink-0 whitespace-nowrap bg-transparent px-2.5 py-1.5 text-sm font-medium transition-colors duration-150 ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Compact Language Switch + Primary CTA (+ mobile menu toggle) */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div
            role="group"
            aria-label="Global language switch"
            className="inline-flex items-center rounded-lg border border-slate-700/90 bg-slate-900/80 p-0.5"
          >
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-label={`Switch language to ${opt.fullLabel}`}
                aria-pressed={lang === opt.id}
                onClick={() => onChangeLang(opt.id)}
                className={`rounded-md px-2 py-1 font-mono-tabular text-[11px] font-semibold transition-colors ${
                  lang === opt.id
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {opt.shortLabel}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onQuickScan();
            }}
            className="btn-tactile btn-primary-sheen hidden shrink-0 whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:from-blue-500 hover:to-indigo-500 sm:inline-flex"
          >
            New Check
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="btn-tactile inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/70 text-slate-100 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="fade-in-panel border-t border-slate-800 bg-[#0f172a] px-6 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleSelect(item.id)}
                  className={`flex min-h-[44px] items-center justify-between border-b border-slate-800 px-1 text-left text-sm font-medium last:border-b-0 ${
                    isActive ? 'text-sky-400' : 'text-slate-200'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="font-mono-tabular text-xs text-sky-400">Active</span>}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
};
