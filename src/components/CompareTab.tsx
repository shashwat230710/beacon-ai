import React, { useState } from 'react';
import { analyzeText } from '../services/analyzer';
import { AnalysisResult } from '../types';
import { RevealOnScroll, SpotlightCard } from './InteractiveEffects';

export const CompareTab: React.FC = () => {
  const [claimA, setClaimA] = useState(
    'BREAKING: High-level insiders confirm that government officials secretly conspired to ban domestic energy production overnight! Share this immediately before censors delete it!'
  );
  const [claimB, setClaimB] = useState(
    'WASHINGTON (Reuters) - Federal regulators issued updated compliance standards on Wednesday following a 90-day public comment period, according to an agency spokesperson. The finalized rule is available on the departmental portal.'
  );

  const [resultA, setResultA] = useState<AnalysisResult | null>(() =>
    analyzeText(
      'BREAKING: High-level insiders confirm that government officials secretly conspired to ban domestic energy production overnight! Share this immediately before censors delete it!'
    )
  );
  const [resultB, setResultB] = useState<AnalysisResult | null>(() =>
    analyzeText(
      'WASHINGTON (Reuters) - Federal regulators issued updated compliance standards on Wednesday following a 90-day public comment period, according to an agency spokesperson. The finalized rule is available on the departmental portal.'
    )
  );
  const [error, setError] = useState<string | null>(null);

  const runComparison = () => {
    if (claimA.trim().length < 20 || claimB.trim().length < 20) {
      setError('Both Claim A and Claim B require at least 20 characters for differential analysis.');
      return;
    }
    setError(null);
    setResultA(analyzeText(claimA.trim()));
    setResultB(analyzeText(claimB.trim()));
  };

  const probDelta =
    resultA && resultB
      ? Math.round(Math.abs(resultA.probability_fake - resultB.probability_fake) * 10) / 10
      : 0;

  return (
    <div className="fade-in-panel space-y-8 py-8">
      <RevealOnScroll>
        <div className="border-b border-slate-800 pb-5">
          <p className="font-mono-tabular text-xs font-medium text-violet-400">
            Differential Claim Matrix
          </p>
          <h2 className="font-editorial mt-1 text-3xl font-bold text-slate-50">
            Compare two competing headlines or dispatches
          </h2>
          <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-slate-300">
            Evaluate how a viral rewrite distorts an original wire report by contrasting manipulation probability, lexical entropy, propaganda markers, and source attribution side-by-side.
          </p>
        </div>
      </RevealOnScroll>

      <div className="rounded-xl border border-slate-800 bg-[#111827] p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label
              htmlFor="compareClaimA"
              className="mb-2 block font-mono-tabular text-xs font-semibold text-rose-400"
            >
              Variant A — Viral or Unverified Statement
            </label>
            <textarea
              id="compareClaimA"
              rows={5}
              value={claimA}
              onChange={(e) => setClaimA(e.target.value)}
              placeholder="Paste first claim..."
              className="w-full rounded-lg border border-slate-700 bg-[#0b1120] p-3.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-rose-500"
            />
          </div>

          <div>
            <label
              htmlFor="compareClaimB"
              className="mb-2 block font-mono-tabular text-xs font-semibold text-emerald-400"
            >
              Variant B — Accredited Wire or Primary Dispatch
            </label>
            <textarea
              id="compareClaimB"
              rows={5}
              value={claimB}
              onChange={(e) => setClaimB(e.target.value)}
              placeholder="Paste second claim..."
              className="w-full rounded-lg border border-slate-700 bg-[#0b1120] p-3.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-emerald-500"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm font-medium text-rose-400">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={runComparison}
            className="min-h-[42px] whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-950/50 transition-all hover:from-blue-500 hover:to-indigo-500"
          >
            Run Differential Comparison
          </button>
        </div>
      </div>

      {resultA && resultB && (
        <div className="space-y-6">
          {/* Divergence Summary Strip */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-[#131d31] p-5 sm:grid-cols-3">
            <div>
              <p className="font-mono-tabular text-xs text-slate-400">Manipulation Risk Divergence</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-rose-400">
                {probDelta} pts
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-xs text-slate-400">Attribution Credibility Gap</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-emerald-400">
                {Math.abs(
                  (resultA.multi_signal?.sourceAttribution || 0) -
                    (resultB.multi_signal?.sourceAttribution || 0)
                )}{' '}
                pts
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-xs text-slate-400">Lexical Entropy Delta</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-sky-400">
                {Math.abs(
                  (resultA.stylometrics?.lexical_entropy || 0) -
                    (resultB.stylometrics?.lexical_entropy || 0)
                ).toFixed(2)}{' '}
                bits
              </p>
            </div>
          </div>

          {/* Two-Column Verdict Cards */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {[
              { title: 'Variant A Evaluation', claim: claimA, res: resultA },
              { title: 'Variant B Evaluation', claim: claimB, res: resultB },
            ].map(({ title, claim, res }, idx) => {
              const accent =
                res.label === 'Fake' ? 'rose' : res.label === 'Real' ? 'emerald' : 'amber';
              return (
                <SpotlightCard
                  key={idx}
                  accent={accent}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#111827] p-6"
                >
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-3">
                      <span className="font-mono-tabular text-xs text-slate-400">{title}</span>
                      <span
                        className={`font-mono-tabular text-sm font-semibold ${
                          res.label === 'Fake'
                            ? 'text-rose-400'
                            : res.label === 'Real'
                              ? 'text-emerald-400'
                              : 'text-amber-300'
                        }`}
                      >
                        {res.label} ({res.confidence}%)
                      </span>
                    </div>

                    <p className="mt-4 font-editorial text-base italic leading-relaxed text-slate-100">
                      "{claim}"
                    </p>

                    <dl className="mt-5 divide-y divide-slate-800 border-t border-b border-slate-800 font-mono-tabular text-xs">
                      <div className="flex justify-between py-2">
                        <dt className="text-slate-400">Fake Probability</dt>
                        <dd className="m-0 font-semibold text-slate-100">{res.probability_fake}%</dd>
                      </div>
                      <div className="flex justify-between py-2">
                        <dt className="text-slate-400">Sensationalism Index</dt>
                        <dd className="m-0 font-semibold text-slate-100">
                          {res.multi_signal?.lexicalSensationalism ?? '—'}/100
                        </dd>
                      </div>
                      <div className="flex justify-between py-2">
                        <dt className="text-slate-400">Source Attribution</dt>
                        <dd className="m-0 font-semibold text-slate-100">
                          {res.multi_signal?.sourceAttribution ?? '—'}/100
                        </dd>
                      </div>
                      <div className="flex justify-between py-2">
                        <dt className="text-slate-400">Lexical Entropy</dt>
                        <dd className="m-0 font-semibold text-slate-100">
                          {res.stylometrics?.lexical_entropy ?? '—'} bits
                        </dd>
                      </div>
                      <div className="flex justify-between py-2">
                        <dt className="text-slate-400">Flagged Phrases</dt>
                        <dd className="m-0 font-semibold text-slate-100">
                          {res.suspicious_phrases.length}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <p className="mt-4 mb-0 text-xs leading-relaxed text-slate-300">
                    {res.explanation}
                  </p>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
