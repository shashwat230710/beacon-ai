import React from 'react';
import { ViralFeedItem } from '../types';

interface CardDetailModalProps {
  item: ViralFeedItem | null;
  onClose: () => void;
}

export const CardDetailModal: React.FC<CardDetailModalProps> = ({ item, onClose }) => {
  if (!item) return null;

  const formatNumber = (n: number | null | undefined) => {
    if (n === null || n === undefined) return "—";
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
    return String(n);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose}>
          Close
        </button>

        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-red-bright)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '8px' }}>
          Intelligence Dossier // Threat ID: {item.id}
        </div>

        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', color: 'var(--text-bright)', margin: '0 0 12px', lineHeight: 1.3 }}>
          {item.title}
        </h2>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap' }}>
          <span className={`verdict-badge verdict-badge--${item.status}`}>
            {(item.status || '').replace('_', ' ').toUpperCase()}
          </span>
          <span className="severity-badge" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
            <span className={`severity-dot severity-dot--${item.severity}`} />
            {(item.severity || '').toUpperCase()} SEVERITY
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            Category: {item.category.toUpperCase()}
          </span>
        </div>

        <div className="report-box" style={{ margin: '0 0 16px' }}>
          <div className="report-box__header">
            <span>FULL THREAT BRIEF & EVIDENCE</span>
            <span>FIRST DETECTED: {new Date(item.first_detected).toLocaleDateString()}</span>
          </div>
          <p style={{ margin: '0 0 12px' }}>{item.full_text}</p>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <strong>Summary:</strong> {item.summary}
          </div>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <div className="section-title">Circulation & Spread Metrics</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px' }}>
            <div className="model-fact">
              <div className="model-fact__label">Total Shares</div>
              <div className="model-fact__value">{formatNumber(item.total_shares)}</div>
            </div>
            <div className="model-fact">
              <div className="model-fact__label">Estimated Reach</div>
              <div className="model-fact__value">{formatNumber(item.total_reach)}</div>
            </div>
            <div className="model-fact">
              <div className="model-fact__label">Trending Score</div>
              <div className="model-fact__value">{item.trending_score}/100</div>
            </div>
          </div>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <div className="section-title">Active Origin Platforms</div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {item.platforms.map((p, idx) => (
              <span key={idx} className="platform-chip" style={{ padding: '6px 12px', fontSize: '0.78rem' }}>
                {p.name}: <strong>{formatNumber(p.shares)} shares</strong>
                {p.reach ? ` (${formatNumber(p.reach)} reach)` : ''}
              </span>
            ))}
          </div>
        </div>

        {item.external_sources.length > 0 && (
          <div>
            <div className="section-title">External Fact-Check References</div>
            <ul style={{ margin: 0, paddingLeft: '1.2em', fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {item.external_sources.map((s, idx) => (
                <li key={idx} style={{ marginBottom: '4px' }}>
                  {s.org} — Verdict: <strong style={{ color: 'var(--accent-red-bright)' }}>{s.verdict}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
