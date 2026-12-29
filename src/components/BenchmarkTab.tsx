import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Play, ShieldCheck, XCircle } from 'lucide-react';
import { REFERENCE_CORPORA, ReferenceCorpusInfo } from '../data/multiDatasets';
import { runReproducibleEvalSuite } from '../services/evalSuite';
import { ModelMetadata } from '../types';
import { RevealOnScroll, SpotlightCard } from './InteractiveEffects';

interface BenchmarkTabProps {
  metadata: ModelMetadata;
  onLoadClaimToAnalyze: (text: string) => void;
}

export const BenchmarkTab: React.FC<BenchmarkTabProps> = ({
  metadata,
  onLoadClaimToAnalyze,
}) => {
  const [selectedCorpusId, setSelectedCorpusId] = useState<string>('deepfake-eval-2024');
  const [runNonce, setRunNonce] = useState<number>(0);

  const suiteReport = useMemo(() => {
    void runNonce;
    return runReproducibleEvalSuite();
  }, [runNonce]);

  const activeCorpus: ReferenceCorpusInfo =
    REFERENCE_CORPORA.find((d) => d.id === selectedCorpusId) || REFERENCE_CORPORA[0];

  return (
    <div className="fade-in-panel space-y-10 py-8">
      {/* Header */}
      <RevealOnScroll>
        <section className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <p className="font-mono-tabular text-xs font-medium text-sky-400">
              Becon AI {metadata.version} · Zero Unproven Accuracy Claims
            </p>
            <h2 className="font-editorial mt-1 text-3xl font-bold text-slate-50">
              Reproducible Evaluation Suite &amp; Honest Methodology
            </h2>
            <p className="mt-2 max-w-[72ch] text-sm leading-relaxed text-slate-300">
              Becon AI 2.0 removed all hardcoded, unverified accuracy percentages. Every score shown below is executed live in your browser against deterministic in-repo verification test cases covering C2PA provenance, multilingual Scam Shield, URL spoofing, and style-signal honesty.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setRunNonce((n) => n + 1)}
            className="btn-tactile btn-primary-sheen inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:from-blue-500 hover:to-indigo-500"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Re-Run Live Eval Suite</span>
          </button>
        </section>
      </RevealOnScroll>

      {/* Live Reproducible Suite Summary */}
      <RevealOnScroll delayMs={60}>
        <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h3 className="flex items-center gap-2 font-editorial text-xl font-bold text-white">
                <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <span>In-Repo Reproducible Verification Suite</span>
              </h3>
              <p className="mt-0.5 font-mono-tabular text-xs text-slate-400">
                Executed {new Date(suiteReport.ran_at).toLocaleTimeString()} · {suiteReport.passed_cases}/{suiteReport.total_cases} cases passed ({suiteReport.pass_rate_pct}%)
              </p>
            </div>

            <div className="flex flex-wrap gap-3 font-mono-tabular text-xs">
              {suiteReport.suites.map((s) => (
                <div
                  key={s.name}
                  className="rounded-lg border border-slate-800 bg-[#0b1120] px-3 py-2"
                >
                  <span className="text-slate-400">{s.name}: </span>
                  <strong className="text-emerald-400">
                    {s.passed}/{s.total}
                  </strong>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 divide-y divide-slate-800/90 overflow-hidden rounded-xl border border-slate-800 bg-[#0b1120]">
            {suiteReport.cases.map((tc) => (
              <div
                key={tc.id}
                className="row-hover-shift flex flex-col justify-between gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-[11px] text-slate-400">
                    <span className="text-sky-400">{tc.id}</span>
                    <span>·</span>
                    <span>{tc.suite}</span>
                  </div>
                  <p className="mt-0.5 font-semibold text-slate-100">{tc.inputLabel}</p>
                  <p className="mt-0.5 text-slate-400">
                    Expected: <span className="text-slate-200">{tc.expected}</span> · Observed:{' '}
                    <span className="text-slate-200">{tc.actual}</span>
                  </p>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 font-mono-tabular text-xs font-semibold ${
                    tc.passed ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {tc.passed ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{tc.passed ? 'PASS' : 'FAIL'}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      </RevealOnScroll>

      {/* Honest Reference Corpora & Deepfake-Eval-2024 Robustness Guidance */}
      <RevealOnScroll delayMs={90}>
        <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <div
            role="tablist"
            aria-label="Reference verification corpora"
            className="flex flex-wrap gap-2 border-b border-slate-800 pb-4"
          >
            {REFERENCE_CORPORA.map((corpus) => {
              const active = selectedCorpusId === corpus.id;
              return (
                <button
                  key={corpus.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSelectedCorpusId(corpus.id)}
                  className={`btn-tactile min-h-[38px] whitespace-nowrap rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-[#0d1526] text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  {corpus.name}
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            <h3 className="font-editorial text-2xl font-bold text-slate-50">
              {activeCorpus.name}
            </h3>
            <p className="mt-1 font-mono-tabular text-xs text-slate-400">
              {activeCorpus.origin} · {activeCorpus.focusDomain}
            </p>
            <p className="mt-3 max-w-[74ch] text-sm leading-relaxed text-slate-300">
              {activeCorpus.description}
            </p>

            <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-950/20 p-4 text-xs leading-relaxed text-amber-100">
              <strong className="font-semibold text-amber-300">Real-World Robustness Caveat: </strong>
              {activeCorpus.honestCaveat}
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <h4 className="font-editorial text-lg font-bold text-slate-100">
              Illustrative Verification Scenarios
            </h4>
            {activeCorpus.sampleClaims.map((sample, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-800 bg-[#0d1526] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono-tabular text-xs">
                    <span className="font-semibold text-sky-300">
                      Target Verdict: {sample.expectedFocus}
                    </span>
                    <span aria-hidden="true" className="mx-2 text-slate-500">·</span>
                    <span className="text-slate-400">{sample.source}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLoadClaimToAnalyze(sample.claim)}
                    className="btn-tactile btn-primary-sheen inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:from-blue-500 hover:to-indigo-500"
                  >
                    <span>Test in Verifier</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-2 font-editorial text-base italic text-slate-100">
                  "{sample.claim}"
                </p>
                <p className="mt-1 mb-0 text-xs text-slate-300">{sample.explanation}</p>
              </div>
            ))}
          </div>
        </section>
      </RevealOnScroll>

      {/* Becon AI 2.0 Architecture Summary */}
      <RevealOnScroll delayMs={120}>
        <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <p className="font-mono-tabular text-xs text-slate-400">
            {metadata.model_type} · {metadata.rule_and_term_count} Multilingual Rules &amp; Terms
          </p>
          <h3 className="font-editorial mt-1 text-2xl font-bold text-slate-50">
            Why Becon AI 2.0 Separates Origin From Claim Truth
          </h3>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            <SpotlightCard accent="blue" className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
              <p className="font-mono-tabular text-xs font-semibold text-sky-400">
                01. Provenance First (C2PA)
              </p>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-slate-300">
                Inspects Content Credentials origin assertions (`trainedAlgorithmicMedia` vs. signed `digitalCapture`) and generator markers like `gpt-image`, `Sora`, `Flux`, and `SynthID`. Missing metadata proves nothing and never counts toward "real."
              </p>
            </SpotlightCard>

            <SpotlightCard accent="violet" className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
              <p className="font-mono-tabular text-xs font-semibold text-violet-400">
                02. Evidence-Based Claim Checking
              </p>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-slate-300">
                Fetches full article text on the server, extracts text from WhatsApp/X screenshots, checks Google Fact Check Tools + live web search, and cites only retrieved sources — never letting calm tone fool the verdict.
              </p>
            </SpotlightCard>

            <SpotlightCard accent="emerald" className="rounded-xl border border-slate-800 bg-[#0d1526] p-4">
              <p className="font-mono-tabular text-xs font-semibold text-emerald-400">
                03. Multilingual Scam Shield
              </p>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-slate-300">
                Protects English, Hindi, Marathi, and Hinglish users against digital arrest calls, KYC phishing links, fake job offers, and forged payment screenshots with concrete safe next steps.
              </p>
            </SpotlightCard>
          </div>
        </section>
      </RevealOnScroll>
    </div>
  );
};
