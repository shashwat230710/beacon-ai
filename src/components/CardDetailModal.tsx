import React from 'react';
import { X, ArrowRight } from 'lucide-react';
import { ViralFeedItem } from '../types';

interface CardDetailModalProps {
  item: ViralFeedItem | null;
  onClose: () => void;
  onInspectInAnalyzer?: (text: string) => void;
}

export const CardDetailModal: React.FC<CardDetailModalProps> = ({
  item,
  onClose,
  onInspectInAnalyzer,
}) => {
  if (!item) return null;

  const formatNumber = (n: number | null | undefined) => {
    if (n === null || n === undefined) return '—';
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(n);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="threatModalTitle"
      className="fixed inset-0 z-50 grid place-items-center bg-[#020617]/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-700 bg-[#111827] p-7 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close threat dossier"
          onClick={onClose}
          className="absolute top-5 right-5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#0d1526] text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="font-mono-tabular text-xs text-slate-400">
          <span className="text-sky-400">Case File {item.id}</span>
          <span aria-hidden="true" className="mx-2">·</span>
          <span className="capitalize">{item.category}</span>
          <span aria-hidden="true" className="mx-2">·</span>
          <span className="uppercase text-rose-400">{item.severity} Severity</span>
        </div>

        <h2
          id="threatModalTitle"
          className="font-editorial mt-2 pr-10 text-2xl font-bold leading-snug text-slate-50"
        >
          {item.title}
        </h2>

        <div className="mt-4 rounded-xl border border-slate-800 bg-[#0d1526] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2 font-mono-tabular text-xs text-slate-400">
            <span>Status: {item.status.replace('_', ' ').toUpperCase()}</span>
            <span>First detected: {new Date(item.first_detected).toLocaleDateString()}</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-100">{item.full_text}</p>
          <p className="mt-2 mb-0 text-xs text-slate-300">
            <strong className="text-slate-100">Editorial Summary: </strong>
            {item.summary}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-slate-800 bg-[#0d1526] p-3.5">
            <p className="font-mono-tabular text-[11px] text-slate-400">Total Shares</p>
            <p className="font-mono-tabular mt-1 text-lg font-bold text-slate-50">
              {formatNumber(item.total_shares)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0d1526] p-3.5">
            <p className="font-mono-tabular text-[11px] text-slate-400">Estimated Reach</p>
            <p className="font-mono-tabular mt-1 text-lg font-bold text-sky-400">
              {formatNumber(item.total_reach)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0d1526] p-3.5">
            <p className="font-mono-tabular text-[11px] text-slate-400">Velocity Index</p>
            <p className="font-mono-tabular mt-1 text-lg font-bold text-amber-300">
              {item.trending_score}/100
            </p>
          </div>
        </div>

        <div className="mt-5 border-t border-slate-800 pt-4">
          <p className="font-mono-tabular text-xs text-slate-400">Observed Distribution Channels</p>
          <p className="mt-1.5 text-sm text-slate-200">
            {item.platforms
              .map((p) => `${p.name} (${formatNumber(p.shares)} shares)`)
              .join(' · ')}
          </p>
        </div>

        {item.external_sources.length > 0 && (
          <div className="mt-4 border-t border-slate-800 pt-4">
            <p className="font-mono-tabular text-xs text-slate-400">External Reference Notes</p>
            <ul className="mt-1.5 space-y-1 pl-4 text-xs text-slate-300">
              {item.external_sources.map((s, idx) => (
                <li key={idx}>
                  {s.org} — Verdict: <strong className="text-rose-400">{s.verdict}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-800 pt-4">
          {onInspectInAnalyzer && (
            <button
              type="button"
              onClick={() => {
                onInspectInAnalyzer(item.full_text);
                onClose();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:from-blue-500 hover:to-indigo-500"
            >
              <span>Inspect Claim in Analyzer</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg border border-slate-700 bg-[#0d1526] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 hover:text-white"
          >
            Close Dossier
          </button>
        </div>
      </div>
    </div>
  );
};
