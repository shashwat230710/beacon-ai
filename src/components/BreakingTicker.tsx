import React from 'react';

export const BreakingTicker: React.FC = () => {
  return (
    <div className="ticker">
      <div className="ticker__track">
        <span className="ticker__item">
          <span className="ticker__dot" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-red-bright)', marginRight: '6px' }}></span> ALERT: Viral health claim flagged by Becon AI analysis
        </span>
        <span className="ticker__item">
          <span className="ticker__dot" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-red-bright)', marginRight: '6px' }}></span> Sample feed item: political headline exaggeration pattern detected
        </span>
        <span className="ticker__item">
          <span className="ticker__dot" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-red-bright)', marginRight: '6px' }}></span> Reminder: this feed contains illustrative sample data — see Dashboard tab
        </span>
        <span className="ticker__item">
          <span className="ticker__dot" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-red-bright)', marginRight: '6px' }}></span> ALERT: Viral health claim flagged by Becon AI analysis
        </span>
        <span className="ticker__item">
          <span className="ticker__dot" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-red-bright)', marginRight: '6px' }}></span> Sample feed item: political headline exaggeration pattern detected
        </span>
        <span className="ticker__item">
          <span className="ticker__dot" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-red-bright)', marginRight: '6px' }}></span> Reminder: this feed contains illustrative sample data — see Dashboard tab
        </span>
      </div>
    </div>
  );
};
