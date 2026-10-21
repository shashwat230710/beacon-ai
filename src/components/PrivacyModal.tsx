import React from 'react';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose}>
          ✕ Close
        </button>

        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-red-bright)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '8px' }}>
          Classified Protocol // Privacy & Data Handling
        </div>

        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', color: 'var(--text-bright)', margin: '0 0 12px' }}>
          Privacy Notice & Operations
        </h2>

        <div className="report-box" style={{ margin: '0 0 16px', fontSize: '0.85rem' }}>
          <p style={{ margin: '0 0 8px' }}>
            <strong>Local Processing:</strong> All text, image, and video analysis is performed securely within your browser session using high-performance client-side routines and canvas image forensics.
          </p>
          <p style={{ margin: '0 0 8px' }}>
            <strong>No Third-Party Transmission:</strong> Your submitted files, articles, and clipboard contents are not sent to or stored on external analytics platforms.
          </p>
          <p style={{ margin: 0 }}>
            <strong>Feedback Records:</strong> Any classification feedback notes you optionally submit are held in your local browser intelligence cache for diagnostic purposes only.
          </p>
        </div>

        <button type="button" className="btn btn--primary btn--block" onClick={onClose}>
          Acknowledge & Close
        </button>
      </div>
    </div>
  );
};
