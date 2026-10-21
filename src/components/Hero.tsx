import React from 'react';
import heroImg from '../assets/images/investigative_dossier_hero_1792542346309.jpg';

interface HeroProps {
  onBeginClick: () => void;
  onBenchmarkClick: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onBeginClick, onBenchmarkClick }) => {
  return (
    <section className="hero" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', alignItems: 'stretch' }}>
        <div style={{ padding: 'var(--space-2xl) var(--space-xl)', textAlign: 'left', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div>
            <span className="hero__eyebrow">
              Classified Forensic Intelligence // Division 04
            </span>
          </div>

          <h1 className="hero__title" style={{ textAlign: 'left', margin: '0 0 var(--space-md)' }}>
            Expose the Truth<br />
            <em>Behind Every Headline</em>
          </h1>

          <p className="hero__subtitle" style={{ margin: '0 0 var(--space-lg)', textAlign: 'left', maxWidth: '520px' }}>
            Multi-modal forensic analysis for digital misinformation: evaluate stylistic distortion, source attribution gaps, and pixel-level compression anomalies across text, images, and video.
          </p>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button className="btn btn--primary" type="button" onClick={onBeginClick}>
              Run Forensic Analysis
            </button>
            <button className="btn" type="button" onClick={onBenchmarkClick}>
              Benchmark Datasets
            </button>
          </div>

          <div style={{ marginTop: '20px', fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            <span>Cross-referenced against: </span>
            <span style={{ color: 'var(--text-secondary)' }}>ISOT News Wire</span>
            <span style={{ margin: '0 6px' }}>·</span>
            <span style={{ color: 'var(--text-secondary)' }}>LIAR Fact-Check</span>
            <span style={{ margin: '0 6px' }}>·</span>
            <span style={{ color: 'var(--text-secondary)' }}>CoAID Health Corpus</span>
          </div>

          <p style={{ marginTop: '16px', marginBottom: 0 }}>
            <span className="redacted">OPERATIONAL PROTOCOL 84-B</span>
            &nbsp;
            <span className="redacted">DEEP COVE INTEL</span>
          </p>
        </div>

        <div style={{ position: 'relative', minHeight: '280px', overflow: 'hidden' }}>
          <img
            src={heroImg}
            alt="Investigative journalism desk with classified dossier, camera, and typewriter"
            referrerPolicy="no-referrer"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center',
              display: 'block',
              filter: 'contrast(1.05) brightness(0.92)'
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to right, rgba(10,12,16,0.92) 0%, rgba(10,12,16,0.4) 30%, transparent 70%)',
              pointerEvents: 'none'
            }}
          />
        </div>
      </div>
    </section>
  );
};
