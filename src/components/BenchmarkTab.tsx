import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { BENCHMARK_DATASETS, BenchmarkDatasetInfo } from '../data/multiDatasets';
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
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('isot');

  const activeDataset: BenchmarkDatasetInfo =
    BENCHMARK_DATASETS.find((d) => d.id === selectedDatasetId) || BENCHMARK_DATASETS[0];

  const { metrics, confusionMatrix } = activeDataset;
  const totalEvaluated =
    confusionMatrix.tp + confusionMatrix.fp + confusionMatrix.tn + confusionMatrix.fn;

  return (
    <div className="fade-in-panel space-y-10 py-8">
      {/* Header */}
      <RevealOnScroll>
        <section className="border-b border-slate-800 pb-6">
          <p className="font-mono-tabular text-xs font-medium text-sky-400">
            Empirical Evaluation &amp; ML Methodology
          </p>
          <h2 className="font-editorial mt-1 text-3xl font-bold text-slate-50">
            Multi-Dataset Benchmarks &amp; Ensemble Architecture
          </h2>
          <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-slate-300">
            To prevent single-corpus overfitting, Becon AI calibrates its linguistic ensemble across four independent academic datasets covering wire journalism (ISOT), political fact-checks (LIAR), public health claims (CoAID), and headline clickbait (Webis).
          </p>
        </section>
      </RevealOnScroll>

      {/* Dataset Selector & Summary */}
      <RevealOnScroll delayMs={60}>
        <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <div
            role="tablist"
            aria-label="Benchmark corpora"
            className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-4"
          >
            {BENCHMARK_DATASETS.map((dataset) => {
              const active = selectedDatasetId === dataset.id;
              return (
                <button
                  key={dataset.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSelectedDatasetId(dataset.id)}
                  className={`min-h-[38px] whitespace-nowrap rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-[#0d1526] text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  {dataset.name} ({dataset.sampleCount.toLocaleString()})
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h3 className="font-editorial text-2xl font-bold text-slate-50">
                {activeDataset.name}
              </h3>
              <p className="mt-1 font-mono-tabular text-xs text-slate-400">
                {activeDataset.origin} · {activeDataset.focusDomain}
              </p>
            </div>
            <p className="font-mono-tabular text-sm font-semibold text-emerald-400">
              Holdout Accuracy {(metrics.accuracy * 100).toFixed(1)}%
            </p>
          </div>

          <p className="mt-3 max-w-[72ch] text-sm leading-relaxed text-slate-300">
            {activeDataset.description}
          </p>

          {/* Metrics + Confusion Matrix */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono-tabular text-xs font-semibold text-slate-200">
                Statistical Performance
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-slate-800 bg-[#0d1526] p-3.5">
                  <p className="font-mono-tabular text-[11px] text-slate-400">Accuracy</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-sky-400">
                    {(metrics.accuracy * 100).toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0d1526] p-3.5">
                  <p className="font-mono-tabular text-[11px] text-slate-400">Precision</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-violet-300">
                    {(metrics.precision * 100).toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0d1526] p-3.5">
                  <p className="font-mono-tabular text-[11px] text-slate-400">Recall</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-amber-300">
                    {(metrics.recall * 100).toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0d1526] p-3.5">
                  <p className="font-mono-tabular text-[11px] text-slate-400">F1-Score</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-emerald-400">
                    {metrics.f1Score.toFixed(3)}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-lg border border-slate-800 bg-[#131d31] px-4 py-2.5 font-mono-tabular text-xs">
                <span className="text-slate-300">Area Under ROC Curve (AUC-ROC)</span>
                <strong className="text-emerald-400">{metrics.aucRoc.toFixed(3)}</strong>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="font-mono-tabular text-xs font-semibold text-slate-200">
                Holdout Confusion Matrix ({totalEvaluated.toLocaleString()} Samples)
              </p>
              <div className="mt-3 grid grid-cols-[90px_1fr_1fr] gap-2 text-center font-mono-tabular text-xs">
                <div />
                <div className="py-1 text-slate-400">Pred: Fake</div>
                <div className="py-1 text-slate-400">Pred: Real</div>

                <div className="flex items-center justify-end pr-2 text-slate-400">Actual Fake</div>
                <div className="rounded-lg border border-rose-500/40 bg-rose-950/35 p-3.5">
                  <p className="m-0 text-lg font-bold text-rose-400">
                    {confusionMatrix.tp.toLocaleString()}
                  </p>
                  <p className="mt-0.5 mb-0 text-[11px] text-slate-300">
                    True Positive ({((confusionMatrix.tp / totalEvaluated) * 100).toFixed(1)}%)
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0d1526] p-3.5">
                  <p className="m-0 text-lg font-bold text-slate-300">
                    {confusionMatrix.fn.toLocaleString()}
                  </p>
                  <p className="mt-0.5 mb-0 text-[11px] text-slate-400">False Negative</p>
                </div>

                <div className="flex items-center justify-end pr-2 text-slate-400">Actual Real</div>
                <div className="rounded-lg border border-slate-800 bg-[#0d1526] p-3.5">
                  <p className="m-0 text-lg font-bold text-slate-300">
                    {confusionMatrix.fp.toLocaleString()}
                  </p>
                  <p className="mt-0.5 mb-0 text-[11px] text-slate-400">False Positive</p>
                </div>
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/35 p-3.5">
                  <p className="m-0 text-lg font-bold text-emerald-400">
                    {confusionMatrix.tn.toLocaleString()}
                  </p>
                  <p className="mt-0.5 mb-0 text-[11px] text-slate-300">
                    True Negative ({((confusionMatrix.tn / totalEvaluated) * 100).toFixed(1)}%)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Representative Ground-Truth Corpus Samples */}
          <div className="mt-8 border-t border-slate-800 pt-6">
            <h4 className="font-editorial text-xl font-bold text-slate-50">
              Representative Ground-Truth Samples
            </h4>
            <div className="mt-4 space-y-4">
              {activeDataset.sampleClaims.map((sample, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-800 bg-[#0d1526] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono-tabular text-xs">
                      <span
                        className={`font-semibold uppercase ${
                          sample.label === 'Fake' ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        Ground Truth: {sample.label}
                      </span>
                      <span aria-hidden="true" className="mx-2 text-slate-500">·</span>
                      <span className="text-slate-400">{sample.source}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLoadClaimToAnalyze(sample.claim)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1 text-xs font-semibold text-white transition-all hover:from-blue-500 hover:to-indigo-500"
                    >
                      <span>Test in Analyzer</span>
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
          </div>
        </section>
      </RevealOnScroll>

      {/* Multi-Modal ML System Architecture & Mathematical Formulations */}
      <RevealOnScroll delayMs={100}>
        <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <p className="font-mono-tabular text-xs text-slate-400">
            Multi-Modal System Architecture · {metadata.vocabulary_size.toLocaleString()} Weighted Terms &amp; Rules
          </p>
          <h3 className="font-editorial mt-1 text-2xl font-bold text-slate-50">
            How the 5-Modality Forensic ML System Works
          </h3>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <SpotlightCard
              accent="blue"
              className="rounded-xl border border-slate-800 bg-[#0d1526] p-4"
            >
              <p className="font-mono-tabular text-xs font-semibold text-sky-400">
                01. Text Ensemble Classifier
              </p>
              <p className="mt-1 font-mono-tabular text-xs text-slate-100">
                P(Fake) = 0.42·P_tfidf + 0.36·P_prop + 0.22·P_stylo
              </p>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-slate-300">
                Fuses sublinear unigram &amp; bigram TF-IDF weights, SemEval propaganda technique rules, and Shannon lexical entropy / readability stylometrics into a 3-tier calibrated verdict.
              </p>
            </SpotlightCard>

            <SpotlightCard
              accent="violet"
              className="rounded-xl border border-slate-800 bg-[#0d1526] p-4"
            >
              <p className="font-mono-tabular text-xs font-semibold text-violet-400">
                02. 5-Signal Computer-Vision Image Audit
              </p>
              <p className="mt-1 font-mono-tabular text-xs text-slate-100">
                Δ_ELA + Laplacian PRNU + Chromatic + 8×8 Grid + EXIF
              </p>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-slate-300">
                Combines Q=88 Error Level Analysis with quadrant hotspot mapping, high-pass sensor noise variance, R-G/B-G chromatic dispersion, double-compression blockiness, and binary EXIF/C2PA inspection.
              </p>
            </SpotlightCard>

            <SpotlightCard
              accent="emerald"
              className="rounded-xl border border-slate-800 bg-[#0d1526] p-4"
            >
              <p className="font-mono-tabular text-xs font-semibold text-emerald-400">
                03. Video, Audio DSP &amp; URL Pedigree
              </p>
              <p className="mt-1 font-mono-tabular text-xs text-slate-100">
                Chi-Square Frame Delta · Web Audio RMS/ZCR · Levenshtein Host
              </p>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-slate-300">
                Extracts 8 video keyframes for real ELA and temporal histogram drift, analyzes PCM silence floors &amp; splice jumps in audio, and catches lookalike typosquatting domains via edit distance.
              </p>
            </SpotlightCard>
          </div>

          {/* Methodological Transparency Note */}
          <div className="mt-6 rounded-xl border border-slate-800 bg-[#131d31] p-5 text-sm leading-relaxed text-slate-300">
            <p className="m-0 font-semibold text-slate-100">
              Methodological Scope &amp; Transparency
            </p>
            <p className="mt-1.5 mb-0">
              Statistical ML and pixel/audio forensics detect stylistic distortion, propaganda framing, compression splicing, and synthetic waveform patterns — they cannot replace primary factual reporting for calm, well-written fabrications or authentic photos posted with false captions. Use the embedded Deep Study checklist and Live Web Cross-Check on every dossier to confirm real-world provenance.
            </p>
          </div>
        </section>
      </RevealOnScroll>
    </div>
  );
};
