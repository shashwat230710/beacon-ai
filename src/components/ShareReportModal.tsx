import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, ExternalLink, Link2, MessageSquareShare, ShieldCheck, X } from 'lucide-react';
import { ShareableReportCard, UiLanguage, VerdictLabel } from '../types';
import { UI_TRANSLATIONS } from '../i18n/translations';

interface ShareReportModalProps {
  card: ShareableReportCard | null;
  lang: UiLanguage;
  onClose: () => void;
}

function getVerdictBadgeClasses(verdict: VerdictLabel): string {
  switch (verdict) {
    case 'Origin confirmed':
    case 'Claim supported':
      return 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300';
    case 'Likely AI-generated':
      return 'border-violet-500/50 bg-violet-950/50 text-violet-300';
    case 'Claim contradicted':
      return 'border-rose-500/50 bg-rose-950/50 text-rose-300';
    default:
      return 'border-amber-500/50 bg-amber-950/50 text-amber-300';
  }
}

export const ShareReportModal: React.FC<ShareReportModalProps> = ({ card, lang, onClose }) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  useEffect(() => {
    if (!card) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [card, onClose]);

  if (!card || typeof document === 'undefined') return null;

  const t = UI_TRANSLATIONS[lang];
  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const shareUrl = `${originUrl}/?report=${encodeURIComponent(card.slug)}`;

  const whatsappSummary = [
    `Becon AI Check: ${t.verdictLabels[card.verdict]}`,
    card.scam_category ? `Scam Shield: ${card.scam_category}` : '',
    `Origin: ${card.dual_assessment.ai_media_question.summary}`,
    `Claim: ${card.dual_assessment.claim_truth_question.summary}`,
    card.next_step ? `Next step: ${card.next_step}` : '',
    `Full verification card: ${shareUrl}`,
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappSummary);
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2200);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shareReportTitle"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/82 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="fade-in-panel relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-700 bg-[#111827] p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono-tabular text-xs font-medium text-sky-400">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Becon AI · Shareable Verification Card</span>
            </div>
            <h2 id="shareReportTitle" className="font-editorial mt-1.5 text-xl font-bold text-white">
              Share this verification card
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Send a concise, calm correction link so verified context travels as fast as a forwarded rumour.
            </p>
          </div>

          <button
            type="button"
            aria-label="Close shareable report card"
            onClick={onClose}
            className="btn-tactile inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#0d1526] text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Clean visual report card preview */}
        <div className="mt-4 rounded-xl border border-slate-700/80 bg-[#0b1120] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <span
              className={`rounded-md border px-2.5 py-1 font-mono-tabular text-xs font-semibold ${getVerdictBadgeClasses(
                card.verdict
              )}`}
            >
              {t.verdictLabels[card.verdict]}
            </span>
            <span className="font-mono-tabular text-[11px] text-slate-400">
              ID: {card.slug} · {new Date(card.created_at).toLocaleDateString()}
            </span>
          </div>

          {card.excerpt_preview && (
            <p className="mt-3 line-clamp-3 rounded-lg bg-slate-900/70 p-2.5 text-xs text-slate-300">
              "{card.excerpt_preview}"
            </p>
          )}

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                1. AI / Media Origin
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {card.dual_assessment.ai_media_question.summary}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                2. Is The Claim True?
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {card.dual_assessment.claim_truth_question.summary}
              </p>
            </div>
          </div>

          {card.top_reasons.length > 0 && (
            <div className="mt-3">
              <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Key Reasons
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-300">
                {card.top_reasons.slice(0, 3).map((r, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono-tabular text-sky-400">{i + 1}.</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {card.sources.length > 0 && (
            <div className="mt-3 border-t border-slate-800 pt-2.5">
              <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Cited Sources
              </p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {card.sources.slice(0, 3).map((src, idx) => (
                  <a
                    key={idx}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-sky-300 hover:border-sky-400"
                  >
                    <span className="max-w-[180px] truncate">{src.title}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Short link copy box */}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-700 bg-[#080d1a] px-3 py-2 font-mono-tabular text-xs text-slate-200">
            <Link2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            <span className="truncate">{shareUrl}</span>
          </div>
          <button
            type="button"
            onClick={handleCopyLink}
            className="btn-tactile btn-primary-sheen inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:from-blue-500 hover:to-indigo-500"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedLink ? 'Short Link Copied' : 'Copy Short Link'}</span>
          </button>
        </div>

        {/* Large mobile-friendly correction message copy button */}
        <div className="mt-3 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleCopyMessage}
            className="btn-tactile btn-ghost-glow inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-4 py-2.5 text-xs font-semibold text-emerald-200 hover:border-emerald-400 hover:bg-emerald-950/50"
          >
            {copiedMsg ? <Check className="h-4 w-4" /> : <MessageSquareShare className="h-4 w-4" />}
            <span>{copiedMsg ? 'Correction Text Copied' : 'Copy WhatsApp / Group Correction'}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
