// charts.js — small dependency-free chart renderers.
const BeconCharts = (() => {
  // Renders the top-15 feature-importance horizontal bar chart from the
  // text model's real per-input coefficient contributions (see
  // ml/text_predictor.py::top_features). Red = pushes toward Fake,
  // Teal = pushes toward Real.
  function renderFeatureImportance(container, features) {
    if (!features || features.length === 0) {
      container.innerHTML = `<p style="color:var(--text-muted);font-size:0.85rem;margin:0;">No strong individual terms drove this prediction — it's spread across the whole text.</p>`;
      return;
    }
    const maxAbs = Math.max(...features.map((f) => Math.abs(f.contribution)), 0.0001);
    const rows = features
      .map((f) => {
        const pct = Math.max(4, (Math.abs(f.contribution) / maxAbs) * 100);
        const isFake = f.contribution >= 0;
        const color = isFake ? "var(--accent-red)" : "var(--accent-teal)";
        return `
        <div style="display:grid;grid-template-columns:110px 1fr 50px;align-items:center;gap:8px;margin-bottom:6px;font-family:var(--font-mono);font-size:0.76rem;">
          <span style="color:var(--text-secondary);text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${BeconUtils.escapeHtml(f.term)}">${BeconUtils.escapeHtml(f.term)}</span>
          <span style="background:var(--bg-elevated);border-radius:3px;overflow:hidden;height:14px;">
            <span style="display:block;height:100%;width:${pct}%;background:${color};border-radius:3px;"></span>
          </span>
          <span style="color:${isFake ? "var(--accent-red-bright)" : "var(--accent-teal-bright)"};">${isFake ? "FAKE" : "REAL"}</span>
        </div>`;
      })
      .join("");
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:0.7rem;color:var(--text-muted);margin-bottom:10px;text-transform:uppercase;letter-spacing:0.05em;">
        <span>Top influential terms in this text</span>
        <span><span style="color:var(--accent-red-bright);">■</span> fake-leaning &nbsp; <span style="color:var(--accent-teal-bright);">■</span> real-leaning</span>
      </div>
      ${rows}`;
  }

  return { renderFeatureImportance };
})();
