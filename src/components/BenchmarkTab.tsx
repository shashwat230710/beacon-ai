import React, { useState } from 'react';
import { BENCHMARK_DATASETS, BenchmarkDatasetInfo } from '../data/multiDatasets';

interface BenchmarkTabProps {
  onLoadClaimToAnalyze: (text: string) => void;
}

export const BenchmarkTab: React.FC<BenchmarkTabProps> = ({ onLoadClaimToAnalyze }) => {
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('isot');

  const activeDataset: BenchmarkDatasetInfo =
    BENCHMARK_DATASETS.find((d) => d.id === selectedDatasetId) || BENCHMARK_DATASETS[0];

  const { metrics, confusionMatrix } = activeDataset;
  const totalEvaluated = confusionMatrix.tp + confusionMatrix.fp + confusionMatrix.tn + confusionMatrix.fn;

  return (
    <div className="tab-panel is-active">
      {/* Header Overview */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="section-title">Academic Corpus & Multi-Dataset Evaluation Suite</div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', margin: '0 0 16px', lineHeight: 1.6 }}>
          To guard against single-domain bias, Becon AI synthesizes evaluation signals across four independent benchmark corpora: news wire integrity (ISOT), political claims verification (LIAR), public health epidemiology (CoAID), and headline sensationalism (Webis).
        </p>

        {/* Dataset Tabs */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid var(--border-default)', paddingBottom: '12px' }}>
          {BENCHMARK_DATASETS.map((dataset) => (
            <button
              key={dataset.id}
              type="button"
              className={`btn btn--sm ${selectedDatasetId === dataset.id ? 'btn--primary' : 'btn--ghost'}`}
              onClick={() => setSelectedDatasetId(dataset.id)}
            >
              {dataset.name} ({dataset.sampleCount.toLocaleString()} items)
            </button>
          ))}
        </div>

        {/* Selected Dataset Detail */}
        <div style={{ marginTop: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', color: 'var(--text-bright)', margin: '0 0 4px' }}>
                {activeDataset.name}
              </h3>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                Origin: {activeDataset.origin} · Domain: {activeDataset.focusDomain}
              </div>
            </div>
            <span className="verdict-badge verdict-badge--real" style={{ fontSize: '0.75rem' }}>
              Holdout Accuracy: {(metrics.accuracy * 100).toFixed(1)}%
            </span>
          </div>

          <p style={{ color: 'var(--text-primary)', fontSize: '0.88rem', margin: '12px 0 0', lineHeight: 1.6 }}>
            {activeDataset.description}
          </p>
        </div>
      </div>

      {/* Metrics & Confusion Matrix Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '20px' }}>
        {/* Core Statistical Metrics */}
        <div className="card">
          <div className="section-title">Model Performance Metrics</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' }}>
            <div className="model-fact">
              <div className="model-fact__label">Accuracy</div>
              <div className="model-fact__value">{(metrics.accuracy * 100).toFixed(1)}%</div>
            </div>
            <div className="model-fact">
              <div className="model-fact__label">Precision</div>
              <div className="model-fact__value">{(metrics.precision * 100).toFixed(1)}%</div>
            </div>
            <div className="model-fact">
              <div className="model-fact__label">Recall (Sensitivity)</div>
              <div className="model-fact__value">{(metrics.recall * 100).toFixed(1)}%</div>
            </div>
            <div className="model-fact">
              <div className="model-fact__label">F1-Score</div>
              <div className="model-fact__value">{metrics.f1Score.toFixed(3)}</div>
            </div>
          </div>

          <div style={{ marginTop: '16px', background: 'var(--bg-input)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Area Under ROC Curve (AUC-ROC)
            </span>
            <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-teal-bright)' }}>
              {metrics.aucRoc.toFixed(3)}
            </strong>
          </div>
        </div>

        {/* Confusion Matrix Visualization */}
        <div className="card">
          <div className="section-title">Holdout Confusion Matrix ({totalEvaluated.toLocaleString()} Samples)</div>
          <div style={{ marginTop: '12px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr', gap: '8px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
              <div />
              <div style={{ color: 'var(--text-muted)' }}>PRED: FAKE</div>
              <div style={{ color: 'var(--text-muted)' }}>PRED: REAL</div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-muted)', paddingRight: '6px' }}>
                ACTUAL FAKE
              </div>
              <div style={{ background: 'var(--verdict-fake-bg)', border: '1px solid var(--accent-red)', padding: '12px', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-red-bright)' }}>
                  {confusionMatrix.tp.toLocaleString()}
                </div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  True Positive ({((confusionMatrix.tp / totalEvaluated) * 100).toFixed(1)}%)
                </div>
              </div>
              <div style={{ background: 'var(--bg-input)', border: '1px solid var(--border-default)', padding: '12px', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                  {confusionMatrix.fn.toLocaleString()}
                </div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  False Negative (Type II)
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', color: 'var(--text-muted)', paddingRight: '6px' }}>
                ACTUAL REAL
              </div>
              <div style={{ background: 'var(--bg-input)', border: '1px solid var(--border-default)', padding: '12px', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                  {confusionMatrix.fp.toLocaleString()}
                </div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  False Positive (Type I)
                </div>
              </div>
              <div style={{ background: 'var(--verdict-real-bg)', border: '1px solid var(--accent-teal)', padding: '12px', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-teal-bright)' }}>
                  {confusionMatrix.tn.toLocaleString()}
                </div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  True Negative ({((confusionMatrix.tn / totalEvaluated) * 100).toFixed(1)}%)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Sample Verification from Dataset */}
      <div className="card">
        <div className="section-title">Representative Ground-Truth Corpus Samples</div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0 0 14px' }}>
          Click "Send to Analyze Tab" on any verified benchmark sample to inspect live model feature contributions and multi-signal metrics.
        </p>

        <div style={{ display: 'grid', gap: '12px' }}>
          {activeDataset.sampleClaims.map((sample, idx) => (
            <div
              key={idx}
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                padding: '14px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span className={`verdict-badge verdict-badge--${sample.label.toLowerCase()}`}>
                    Ground Truth: {sample.label}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {sample.source}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--sm btn--primary"
                  onClick={() => onLoadClaimToAnalyze(sample.claim)}
                >
                  Inspect in Analyze Tab →
                </button>
              </div>

              <p style={{ fontFamily: 'var(--font-typewriter)', fontSize: '0.88rem', color: 'var(--text-bright)', margin: '0 0 8px', lineHeight: 1.5 }}>
                "{sample.claim}"
              </p>

              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                Editorial annotation: {sample.explanation}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
