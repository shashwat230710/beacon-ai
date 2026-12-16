import React, { useState } from 'react';
import { ExternalLink, Globe, CheckSquare, Square, BookOpen, AlertCircle } from 'lucide-react';
import { ClaimType, DeepStudyReport, WebVerificationResult } from '../types';
import { runLiveWebVerification } from '../services/webVerify';

interface DeepStudyPanelProps {
  report: DeepStudyReport;
  mediaType: ClaimType;
  claimText?: string;
  submittedUrl?: string;
  imageBase64?: string;
  imageMimeType?: string;
  onOpenFullStudyHub?: (mediaType: ClaimType) => void;
}

export const DeepStudyPanel: React.FC<DeepStudyPanelProps> = ({
  report,
  mediaType,
  claimText,
  submittedUrl,
  imageBase64,
  imageMimeType,
  onOpenFullStudyHub,
}) => {
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [webLoading, setWebLoading] = useState(false);
  const [webResult, setWebResult] = useState<WebVerificationResult | null>(null);
  const [webError, setWebError] = useState<string | null>(null);

  const toggleStep = (id: string) => {
    setCheckedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = report.verification_checklist.filter((s) => checkedSteps[s.id]).length;

  const canRunWebVerify = Boolean(
    (claimText && claimText.trim().length >= 10) ||
      (submittedUrl && submittedUrl.trim().length > 4) ||
      imageBase64
  );

  const handleLiveWebVerify = async () => {
    setWebLoading(true);
    setWebError(null);
    try {
      const res = await runLiveWebVerification({
        mediaType,
        content: claimText,
        url: submittedUrl,
        imageBase64,
        imageMimeType,
      });
      setWebResult(res);
    } catch (err: unknown) {
      setWebError(err instanceof Error ? err.message : 'Unable to complete live web cross-check.');
    } finally {
      setWebLoading(false);
    }
  };

  const mediaPhraseMap: Record<ClaimType, { noun: string; short: string }> = {
    text: { noun: 'text article or claim', short: 'Text' },
    image: { noun: 'photograph or image', short: 'Image' },
    video: { noun: 'video clip', short: 'Video' },
    audio: { noun: 'audio recording', short: 'Audio' },
    url: { noun: 'web link or domain', short: 'URL' },
  };
  const mediaLabels = mediaPhraseMap[mediaType];

  return (
    <section
      aria-label="Deep study and verification resources"
      className="mt-8 border-t border-slate-700 pt-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono-tabular text-xs font-medium tracking-wider text-sky-400">
            Deep Study &amp; Independent Verification Playbook
          </p>
          <h3 className="font-editorial mt-1 text-2xl font-bold text-slate-50">
            How to verify whether this {mediaLabels.noun} is fake or real
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canRunWebVerify && (
            <button
              type="button"
              onClick={handleLiveWebVerify}
              disabled={webLoading}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-950/50 transition-all duration-150 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              {webLoading ? 'Cross-Checking Web...' : 'Run Live Web Cross-Check'}
            </button>
          )}
          {onOpenFullStudyHub && (
            <button
              type="button"
              onClick={() => onOpenFullStudyHub(mediaType)}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-[#0d1526] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors duration-150 hover:border-sky-500 hover:text-sky-300"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Open Full {mediaLabels.short} Study Guide
            </button>
          )}
        </div>
      </div>

      {/* Live Web Grounded Verification Output or Real Error */}
      {webError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{webError}</span>
        </div>
      )}

      {webResult && (
        <div className="mt-5 rounded-xl border border-sky-500/35 bg-[#0d1526] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5 text-xs text-slate-400">
            <span className="font-semibold text-sky-400">Live Web Grounded Verification</span>
            <span className="font-mono-tabular">
              Checked {new Date(webResult.verified_at).toLocaleTimeString()}
            </span>
          </div>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-100">
            {webResult.summary}
          </p>
          {webResult.sources.length > 0 && (
            <div className="mt-4 border-t border-slate-800 pt-3">
              <p className="font-mono-tabular text-xs text-slate-400">Grounded Web Citations</p>
              <ul className="mt-2 list-none space-y-1.5 pl-0">
                {webResult.sources.map((src, i) => (
                  <li key={i} className="text-sm">
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-sky-400 underline decoration-sky-500/40 underline-offset-2 hover:text-sky-300 hover:decoration-sky-300"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Forensic Methodology Summary */}
      <div className="mt-5 rounded-xl border border-slate-800 bg-[#0d1526] p-5">
        <p className="text-sm font-semibold text-slate-100">{report.headline_takeaway}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{report.forensic_mechanism}</p>
      </div>

      {/* Two-Column Deep Study: Interactive Checklist + Fake vs Real Vectors */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive Field Verification Checklist */}
        <div className="lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h4 className="font-editorial text-lg font-bold text-slate-100">
              Field Verification Checklist
            </h4>
            <span className="font-mono-tabular text-xs text-slate-400">
              {completedCount} of {report.verification_checklist.length} completed
            </span>
          </div>

          <ul className="mt-3 list-none divide-y divide-slate-800 pl-0">
            {report.verification_checklist.map((item) => {
              const checked = Boolean(checkedSteps[item.id]);
              return (
                <li key={item.id} className="py-3">
                  <button
                    type="button"
                    onClick={() => toggleStep(item.id)}
                    aria-pressed={checked}
                    className="flex w-full items-start gap-3 bg-transparent p-0 text-left"
                  >
                    <span className="mt-0.5 shrink-0">
                      {checked ? (
                        <CheckSquare className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-500" aria-hidden="true" />
                      )}
                    </span>
                    <span>
                      <span
                        className={`block text-sm font-semibold ${
                          checked ? 'text-emerald-400 line-through' : 'text-slate-100'
                        }`}
                      >
                        {item.step}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-slate-300">
                        {item.detail}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Manipulation vs Authenticity Signals */}
        <div className="lg:col-span-6">
          <div className="border-b border-slate-800 pb-2">
            <h4 className="font-editorial text-lg font-bold text-slate-100">
              Forensic Signals to Study
            </h4>
          </div>

          <div className="mt-3 space-y-4">
            <div>
              <p className="font-mono-tabular text-xs font-semibold text-rose-400">
                Common Manipulation Vectors
              </p>
              <ul className="mt-2 space-y-2 pl-4 text-xs leading-relaxed text-slate-300">
                {report.common_deception_vectors.slice(0, 3).map((vec, i) => (
                  <li key={i}>{vec}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-800 pt-4">
              <p className="font-mono-tabular text-xs font-semibold text-emerald-400">
                Authenticity &amp; Provenance Markers
              </p>
              <ul className="mt-2 space-y-2 pl-4 text-xs leading-relaxed text-slate-300">
                {report.authenticity_markers.slice(0, 3).map((marker, i) => (
                  <li key={i}>{marker}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Authoritative Verification Resources Directory for this Media */}
      <div className="mt-7 border-t border-slate-800 pt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="font-editorial text-lg font-bold text-slate-100">
            Authoritative Verification Tools &amp; Registries
          </h4>
          <span className="font-mono-tabular text-xs text-slate-400">
            External links open primary tools in a new tab
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {report.resources.map((res, idx) => (
            <a
              key={idx}
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0d1526] p-4 no-underline transition-all duration-150 hover:border-sky-500/60 hover:bg-[#131d31]"
            >
              <div>
                <p className="font-mono-tabular text-[11px] text-sky-400">{res.category}</p>
                <p className="mt-1 flex items-center justify-between gap-2 text-sm font-semibold text-slate-100 group-hover:text-sky-300">
                  <span>{res.name}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-sky-400" aria-hidden="true" />
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{res.description}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};
