import React from 'react';

interface FooterProps {
  onOpenPrivacy: () => void;
  onOpenDashboard: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenPrivacy, onOpenDashboard }) => {
  return (
    <footer className="site-footer">
      <span>BECON AI © 2026 — Demo build</span>
      <div>
        <a href="https://github.com" target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        ·
        <button type="button" onClick={onOpenPrivacy}>
          Privacy
        </button>
        ·
        <button type="button" onClick={onOpenDashboard}>
          API & Architecture
        </button>
      </div>
    </footer>
  );
};
