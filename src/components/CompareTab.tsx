import React, { useState } from 'react';
import { analyzeText } from '../services/analyzer';
import { AnalysisResult } from '../types';

export const CompareTab: React.FC = () => {
  const [claimA, setClaimA] = useState(
    "BREAKING: High-level insiders confirm that government officials secretly conspired to ban domestic energy production overnight! Share this immediately before censors delete it!"
  );
  const [claimB, setClaimB] = useState(
    "WASHINGTON (Reuters) - Federal regulators issued updated compliance standards on Wednesday following a 90-day public comment period, according to an agency spokesperson. The finalized rule is available on the departmental portal."
  );

  const [resultA, setResultA] = useState<AnalysisResult | null>(null);
  const [resultB, setResultB] = useState<AnalysisResult | null>(null);

  const runComparison = () => {
    if (claimA.trim()) setResultA(analyzeText(claimA.trim()));
    if (claimB.trim()) setResultB(analyzeText(claimB.trim()));
  };

  return (
    <div className="tab-panel is-active">
      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="section-title">Differential Claim Comparison Matrix</div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0 0 16px' }}>
          Compare two competing headlines, statements, or wire dispatches side-by-side to inspect forensic divergence in stylistic bias, attribution density, and model confidence.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          <div>
            <label style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-red-bright)', display: 'block', marginBottom: '6px' }}>
              Claim Variant A (e.g. Viral / Unverified)
            </label>
            <textarea
              className="becon-textarea"
              style={{ minHeight: '120px' }}
              value={claimA}
              onChange={(e) => setClaimA(e.target.value)}
              placeholder="Paste first claim..."
            />
          </div>

          <div>
            <label style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-teal-bright)', display: 'block', marginBottom: '6px' }}>
              Claim Variant B (e.g. Verified / Primary Wire)
            </label>
            <textarea
              className="becon-textarea"
              style={{ minHeight: '120px' }}
              value={claimB}
              onChange={(e) => setClaimB(e.target.value)}
              placeholder="Paste second claim..."
            />
          </div>
        </div>

        <div style={{ marginTop: '16px' }}>
          <button type="button" className="btn btn--primary" onClick={runComparison}>
            Run Differential Forensic Analysis
          </button>
        </div>
      </div>

      {resultA && resultB && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          <div className="card" style={{ borderLeft: '3px solid var(--accent-red)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                VARIANT A EVALUATION
              </span>
              <span className={`verdict-badge verdict-badge--${resultA.label.toLowerCase()}`}>
                {resultA.label} ({resultA.confidence}%)
              </span>
            </div>

            <p style={{ fontFamily: 'var(--font-typewriter)', fontSize: '0.85rem', color: 'var(--text-primary)', marginBottom: '16px', lineHeight: 1.5 }}>
              "{claimA}"
            </p>

            <div style={{ background: 'var(--bg-input)', padding: '12px', borderRadius: 'var(--radius-sm)', marginBottom: '12px' }}>
              <div className="section-title">Signal Breakdown</div>
              <div className="evidence-stat">
                <span>Sensationalism Index</span>
                <strong style={{ color: resultA.multi_signal?.lexicalSensationalism && resultA.multi_signal.lexicalSensationalism > 50 ? 'var(--accent-red-bright)' : 'inherit' }}>
                  {resultA.multi_signal?.lexicalSensationalism ?? '—'}/100
                </strong>
              </div>
              <div className="evidence-stat">
                <span>Source Attribution</span>
                <strong>{resultA.multi_signal?.sourceAttribution ?? '—'}/100</strong>
              </div>
              <div className="evidence-stat">
                <span>Syntactic Sobriety</span>
                <strong>{resultA.multi_signal?.syntacticSobriety ?? '—'}/100</strong>
              </div>
              <div className="evidence-stat">
                <span>Flagged Phrases</span>
                <strong>{resultA.suspicious_phrases.length}</strong>
              </div>
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {resultA.explanation}
            </div>
          </div>

          <div className="card" style={{ borderLeft: '3px solid var(--accent-teal)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                VARIANT B EVALUATION
              </span>
              <span className={`verdict-badge verdict-badge--${resultB.label.toLowerCase()}`}>
                {resultB.label} ({resultB.confidence}%)
              </span>
            </div>

            <p style={{ fontFamily: 'var(--font-typewriter)', fontSize: '0.85rem', color: 'var(--text-primary)', marginBottom: '16px', lineHeight: 1.5 }}>
              "{claimB}"
            </p>

            <div style={{ background: 'var(--bg-input)', padding: '12px', borderRadius: 'var(--radius-sm)', marginBottom: '12px' }}>
              <div className="section-title">Signal Breakdown</div>
              <div className="evidence-stat">
                <span>Sensationalism Index</span>
                <strong style={{ color: resultB.multi_signal?.lexicalSensationalism && resultB.multi_signal.lexicalSensationalism > 50 ? 'var(--accent-red-bright)' : 'inherit' }}>
                  {resultB.multi_signal?.lexicalSensationalism ?? '—'}/100
                </strong>
              </div>
              <div className="evidence-stat">
                <span>Source Attribution</span>
                <strong style={{ color: 'var(--accent-teal-bright)' }}>
                  {resultB.multi_signal?.sourceAttribution ?? '—'}/100
                </strong>
              </div>
              <div className="evidence-stat">
                <span>Syntactic Sobriety</span>
                <strong>{resultB.multi_signal?.syntacticSobriety ?? '—'}/100</strong>
              </div>
              <div className="evidence-stat">
                <span>Flagged Phrases</span>
                <strong>{resultB.suspicious_phrases.length}</strong>
              </div>
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {resultB.explanation}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
