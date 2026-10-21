import React from 'react';

export const BreakingTicker: React.FC = () => {
  return (
    <div className="ticker">
      <div className="ticker__track">
        <span className="ticker__item">
          <span className="ticker__dot">⚠</span> ALERT: Viral health claim flagged by Becon AI analysis
        </span>
        <span className="ticker__item">
          <span className="ticker__dot">⚠</span> Sample feed item: political headline exaggeration pattern detected
        </span>
        <span className="ticker__item">
          <span className="ticker__dot">⚠</span> Reminder: this feed contains illustrative sample data — see Dashboard tab
        </span>
        <span className="ticker__item">
          <span className="ticker__dot">⚠</span> ALERT: Viral health claim flagged by Becon AI analysis
        </span>
        <span className="ticker__item">
          <span className="ticker__dot">⚠</span> Sample feed item: political headline exaggeration pattern detected
        </span>
        <span className="ticker__item">
          <span className="ticker__dot">⚠</span> Reminder: this feed contains illustrative sample data — see Dashboard tab
        </span>
      </div>
    </div>
  );
};
