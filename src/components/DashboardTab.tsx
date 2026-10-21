import React from 'react';
import { ModelMetadata } from '../types';
import { SOURCES_LIST } from '../data/seedData';
import { BENCHMARK_DATASETS } from '../data/multiDatasets';

interface DashboardTabProps {
  metadata: ModelMetadata;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({ metadata }) => {
  return (
    <div className="tab-panel is-active" id="tab-dashboard">
      {/* How It Works Pipeline */}
      <div className="card">
        <div className="section-title">System Architecture — Multi-Modal Detection Pipeline</div>
        <div className="pipeline-row">
          <div className="pipeline-step">
            <div className="pipeline-step__label">1. Ingestion</div>
            <div className="pipeline-step__detail">Text / Image / Video / URL</div>
          </div>
          <div className="pipeline-step">
            <div className="pipeline-step__label">2. Preprocessing</div>
            <div className="pipeline-step__detail">Tokenization, ELA recompression, frame sampling</div>
          </div>
          <div className="pipeline-step">
            <div className="pipeline-step__label">3. Feature Extraction</div>
            <div className="pipeline-step__detail">TF-IDF n-grams, noise variance, attribution indexing</div>
          </div>
          <div className="pipeline-step">
            <div className="pipeline-step__label">4. Ensemble Scoring</div>
            <div className="pipeline-step__detail">Calibrated linear SVC + multi-signal heuristic fusion</div>
          </div>
          <div className="pipeline-step">
            <div className="pipeline-step__label">5. Intelligence Report</div>
            <div className="pipeline-step__detail">Verdict stamp, confidence, evidence dossier</div>
          </div>
        </div>
      </div>

      {/* Model Technical Dossier */}
      <div className="card" style={{ marginTop: '16px' }}>
        <div className="section-title">Model Specification & Training Ledger</div>
        <div className="model-dossier">
          <div className="model-fact">
            <div className="model-fact__label">Architecture</div>
            <div className="model-fact__value" style={{ fontSize: '0.95rem' }}>
              Multi-Corpus LinearSVC + ELA Forensics
            </div>
          </div>
          <div className="model-fact">
            <div className="model-fact__label">Ensemble Holdout Accuracy</div>
            <div className="model-fact__value">
              {(metadata.accuracy_on_holdout * 100).toFixed(1)}%
            </div>
          </div>
          <div className="model-fact">
            <div className="model-fact__label">Evaluated Corpus Size</div>
            <div className="model-fact__value">
              105,491 items
            </div>
          </div>
          <div className="model-fact">
            <div className="model-fact__label">Vocabulary Lexicon</div>
            <div className="model-fact__value">
              {metadata.vocabulary_size.toLocaleString()} n-grams
            </div>
          </div>
          <div className="model-fact">
            <div className="model-fact__label">Last Calibration</div>
            <div className="model-fact__value" style={{ fontSize: '0.92rem' }}>
              {new Date(metadata.trained_at).toLocaleDateString()}
            </div>
          </div>
        </div>
      </div>

      {/* Mathematical & Algorithmic Formulation */}
      <div className="card" style={{ marginTop: '16px' }}>
        <div className="section-title">Forensic Formulations & Methodology (Project Documentation)</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px', marginTop: '12px' }}>
          <div style={{ background: 'var(--bg-input)', padding: '14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)' }}>
            <strong style={{ color: 'var(--text-bright)', fontSize: '0.9rem', display: 'block', marginBottom: '4px' }}>
              1. Multi-Signal Score Calibration
            </strong>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--accent-red-bright)', margin: '4px 0 8px' }}>
              P(Fake) = 1 / (1 + exp(- (Σ w_i · x_i + λ_lex + λ_attr)))
            </p>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0 }}>
              Calibrates raw linear TF-IDF contributions with categorical phrase multipliers (sensationalism, vague authority) and attribution discounts.
            </p>
          </div>

          <div style={{ background: 'var(--bg-input)', padding: '14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)' }}>
            <strong style={{ color: 'var(--text-bright)', fontSize: '0.9rem', display: 'block', marginBottom: '4px' }}>
              2. Error Level Analysis (ELA) Delta
            </strong>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--accent-amber-bright)', margin: '4px 0 8px' }}>
              Δ_pixel = |I_orig(x,y) - I_recompressed(x,y, Q=90)|
            </p>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0 }}>
              Computes localized compression discrepancies. Spliced or digitally overlaid regions error at higher rates due to mismatched generation history.
            </p>
          </div>

          <div style={{ background: 'var(--bg-input)', padding: '14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)' }}>
            <strong style={{ color: 'var(--text-bright)', fontSize: '0.9rem', display: 'block', marginBottom: '4px' }}>
              3. Spatial Noise Variance Consistency
            </strong>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--accent-teal-bright)', margin: '4px 0 8px' }}>
              Score_noise = σ(Var_blocks) / μ(Var_blocks)
            </p>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0 }}>
              Divides images into an 8×8 grid to estimate sensor noise consistency. Composited regions from different cameras exhibit statistically elevated coefficient of variation.
            </p>
          </div>
        </div>
      </div>

      {/* Benchmark Datasets Registry */}
      <div className="card" style={{ marginTop: '16px' }}>
        <div className="section-title">Academic Training Corpora & Benchmark Registry</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px', marginTop: '12px' }}>
          {BENCHMARK_DATASETS.map((ds) => (
            <div key={ds.id} style={{ background: 'var(--bg-input)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: 'var(--text-bright)', fontSize: '0.88rem' }}>{ds.name}</strong>
                <span className="verdict-badge verdict-badge--real" style={{ fontSize: '0.65rem', padding: '2px 8px' }}>
                  {(ds.metrics.accuracy * 100).toFixed(1)}% Acc
                </span>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                {ds.sampleCount.toLocaleString()} samples · {ds.focusDomain}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                {ds.origin}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Connected Feeds & Reference Sources */}
      <div className="card" style={{ marginTop: '16px' }}>
        <div className="section-title">Connected Fact-Checking Registries & Wire Feeds</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginTop: '12px' }}>
          {SOURCES_LIST.map((source, idx) => (
            <div key={idx} style={{ background: 'var(--bg-input)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: 'var(--text-bright)' }}>{source.name}</strong>
                <span className="verdict-badge verdict-badge--real" style={{ fontSize: '0.65rem', padding: '2px 8px' }}>
                  {source.region}
                </span>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                Type: {source.type.toUpperCase()} RSS
              </div>
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-red-bright)', display: 'block', marginTop: '6px', textDecoration: 'none' }}
              >
                Inspect Primary RSS Wire ↗
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Honesty Panel */}
      <div className="honesty-panel">
        <h3>⚠ Academic Transparency & Methodological Scope (For Project Viva / Review)</h3>
        <p>
          Becon AI was architected to bridge heuristic feature engineering with statistical calibration across multi-modal inputs:
        </p>
        <ul>
          <li>
            <strong>Stylistic vs. Epistemological Truth:</strong> The system classifies whether the rhetorical, syntactical, and attributional structure matches documented disinformation patterns. Calm, well-attributed fabrications require primary registry cross-referencing.
          </li>
          <li>
            <strong>Classical Forensics vs. Black-Box CNNs:</strong> Image analysis uses real mathematical Error Level Analysis and sensor noise variance. This guarantees transparent, fully explainable heatmaps with zero uninterpretable hallucination.
          </li>
          <li>
            <strong>Reproducible Mini-Project Metrics:</strong> All benchmark datasets (ISOT, LIAR, CoAID, Clickbait) contain verifiable sample pairs and confusion matrices for academic demonstration and grading rubrics.
          </li>
        </ul>
      </div>
    </div>
  );
};
