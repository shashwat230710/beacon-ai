// ui.js — DOM rendering for tabs, loading states, and analysis results.
const BeconUI = (() => {
  const LOADING_STEPS = [
    "Input received",
    "Preprocessing content…",
    "Extracting features…",
    "Running classification model…",
    "Generating analysis report…",
  ];

  function switchMainTab(tabId) {
    BeconUtils.qsa(".main-tab").forEach((btn) => btn.classList.toggle("is-active", btn.dataset.tab === tabId));
    BeconUtils.qsa(".tab-panel").forEach((panel) => panel.classList.toggle("is-active", panel.id === `tab-${tabId}`));
    if (tabId === "browse") ViralFeed.activate();
  }

  function switchInputMode(mode) {
    BeconUtils.qsa(".mode-btn").forEach((btn) => btn.classList.toggle("is-active", btn.dataset.mode === mode));
    BeconUtils.qsa(".input-panel").forEach((panel) => panel.classList.toggle("is-active", panel.id === `panel-${mode}`));
  }

  function showLoading(container) {
    let progress = 8;
    container.innerHTML = `
      <div class="loading-panel">
        <div class="loading-panel__title">▓▓▓ Dossier classification in progress ▓▓▓</div>
        <ul class="loading-steps">
          ${LOADING_STEPS.map((s, i) => `<li data-step="${i}"><span class="dot"></span>${s}</li>`).join("")}
        </ul>
        <div class="progress-track"><div class="progress-fill" id="loadingProgressFill" style="width:${progress}%"></div></div>
      </div>`;
    container.style.display = "block";

    const stepsEls = BeconUtils.qsa(".loading-steps li", container);
    let stepIndex = 0;
    stepsEls[0].classList.add("is-done");
    const interval = setInterval(() => {
      if (stepIndex < stepsEls.length - 1) {
        stepsEls[stepIndex].classList.remove("is-active");
        stepsEls[stepIndex].classList.add("is-done");
        stepIndex += 1;
        stepsEls[stepIndex].classList.add("is-active");
        progress = Math.min(92, progress + 18);
        const fill = document.getElementById("loadingProgressFill");
        if (fill) fill.style.width = `${progress}%`;
      }
    }, 380);
    return () => clearInterval(interval);
  }

  function hideLoading(container) {
    container.style.display = "none";
    container.innerHTML = "";
  }

  function showError(container, message) {
    container.innerHTML = `<div class="notice notice--error">⚠ ${BeconUtils.escapeHtml(message)}</div>`;
    container.style.display = "block";
  }

  // ── Shared dossier chrome (stamp + confidence + probability bars) ──
  function verdictChrome(label, confidence, probFake, probReal) {
    const cls = label.toLowerCase();
    const probs = probFake !== undefined
      ? `
      <div class="prob-breakdown">
        <div class="prob-row"><span>Fake</span><div class="prob-track"><div class="prob-fill prob-fill--fake" style="width:${probFake}%"></div></div><span>${probFake}%</span></div>
        <div class="prob-row"><span>Real</span><div class="prob-track"><div class="prob-fill prob-fill--real" style="width:${probReal}%"></div></div><span>${probReal}%</span></div>
      </div>` : "";
    return `
      <div class="stamp-zone">
        <div class="stamp stamp--${cls}">${label}</div>
        <div class="confidence-line">
          <div class="confidence-label"><span>Confidence</span><span>${confidence}%</span></div>
          <div class="meter-track"><div class="meter-fill meter-fill--${cls === "fake" ? "fake" : "real"}" style="width:${confidence}%"></div></div>
        </div>
        ${probs}
      </div>`;
  }

  function reportBox(explanation, phrases, extraHeader = "") {
    const indicators = (phrases || []).length
      ? `<ul class="indicator-list">${[...new Set(phrases.map((p) => p.category))].map((c) => `<li>${BeconUtils.escapeHtml(c)}</li>`).join("")}</ul>`
      : `<p style="margin:6px 0 0;color:var(--text-muted);">No tracked indicator phrases matched.</p>`;
    return `
      <div class="report-box">
        <div class="report-box__header">
          <span>CLASSIFIED ANALYSIS REPORT</span>
          <span>${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC</span>
        </div>
        ${extraHeader}
        <p>${BeconUtils.escapeHtml(explanation)}</p>
        ${indicators}
        <div class="report-box__footer">─── END REPORT ───</div>
      </div>`;
  }

  function evidencePanel(title, bodyHtml) {
    return `
      <div class="evidence-panel">
        <div class="evidence-panel__head" onclick="this.nextElementSibling.style.display = this.nextElementSibling.style.display === 'none' ? 'block' : 'none'">
          <span>${title}</span><span>▾</span>
        </div>
        <div class="evidence-panel__body">${bodyHtml}</div>
      </div>`;
  }

  function feedbackSection(inputMode, label) {
    return `
      <div class="feedback-box" data-input-mode="${inputMode}" data-predicted-label="${label}">
        <div class="section-title">Was this classification accurate?</div>
        <div class="feedback-actions">
          <button type="button" class="btn btn--sm feedback-btn" data-value="true">✓ Correct</button>
          <button type="button" class="btn btn--sm feedback-btn" data-value="false">✗ Incorrect</button>
        </div>
        <textarea class="feedback-note" placeholder="Optional notes…"></textarea>
        <div style="margin-top:8px;"><button type="button" class="btn btn--sm feedback-submit">Submit Report</button></div>
        <div class="feedback-result" style="margin-top:8px;font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted);"></div>
      </div>`;
  }

  function attachFeedbackHandlers(root) {
    const box = root.querySelector(".feedback-box");
    if (!box) return;
    let selected = null;
    box.querySelectorAll(".feedback-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selected = btn.dataset.value === "true";
        box.querySelectorAll(".feedback-btn").forEach((b) => b.classList.remove("is-selected", "correct", "incorrect"));
        btn.classList.add("is-selected", selected ? "correct" : "incorrect");
      });
    });
    box.querySelector(".feedback-submit").addEventListener("click", async () => {
      if (selected === null) {
        box.querySelector(".feedback-result").textContent = "Pick Correct or Incorrect first.";
        return;
      }
      try {
        await BeconAPI.submitFeedback({
          correct: selected,
          input_mode: box.dataset.inputMode,
          predicted_label: box.dataset.predictedLabel,
          notes: box.querySelector(".feedback-note").value,
        });
        box.querySelector(".feedback-result").textContent = "Thanks — feedback recorded.";
      } catch (e) {
        box.querySelector(".feedback-result").textContent = `Couldn't submit feedback: ${e.message}`;
      }
    });
  }

  // ── Text / URL result rendering ──
  function renderTextResult(container, result, inputMode, extractionHtml = "") {
    const stats = result.text_stats || {};
    const statsHtml = `
      <div class="evidence-stat"><span>Words</span><strong>${stats.word_count ?? "—"}</strong></div>
      <div class="evidence-stat"><span>Sentences</span><strong>${stats.sentence_count ?? "—"}</strong></div>
      <div class="evidence-stat"><span>Avg sentence length</span><strong>${stats.avg_sentence_length ?? "—"}</strong></div>
      <div class="evidence-stat"><span>Exclamation marks</span><strong>${stats.exclamation_marks ?? "—"}</strong></div>
      <div class="evidence-stat"><span>Uppercase word ratio</span><strong>${stats.uppercase_word_ratio_pct ?? "—"}%</strong></div>`;

    const phraseChips = (result.suspicious_phrases || [])
      .map((p) => `<span class="phrase-chip">"${BeconUtils.escapeHtml(p.phrase)}" → ${BeconUtils.escapeHtml(p.category)}</span>`)
      .join("");

    container.innerHTML = `
      <div class="dossier">
        ${extractionHtml}
        ${verdictChrome(result.label, result.confidence, result.probability_fake, result.probability_real)}
        ${reportBox(result.explanation, result.suspicious_phrases)}
        <div class="evidence-grid">
          ${evidencePanel("Text Stats", statsHtml)}
          ${evidencePanel("Flagged Phrases", phraseChips || "<p style='color:var(--text-muted);margin:0;'>None detected.</p>")}
        </div>
        <div class="chart-box" id="featureChart"></div>
        ${feedbackSection(inputMode, result.label)}
      </div>`;
    BeconCharts.renderFeatureImportance(container.querySelector("#featureChart"), result.top_features);
    attachFeedbackHandlers(container);
    container.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ── Image result rendering ──
  function renderImageResult(container, result, originalImageDataUrl) {
    const ocrHtml = result.has_ocr_text
      ? `<div class="evidence-panel" style="margin-top:12px;"><div class="evidence-panel__head"><span>OCR Extracted Text</span></div><div class="evidence-panel__body"><em>${BeconUtils.escapeHtml(result.ocr_text)}</em></div></div>`
      : (result.ocr_available ? `<p style="color:var(--text-muted);font-size:0.82rem;margin-top:8px;">No embedded text detected.</p>` : `<p style="color:var(--text-muted);font-size:0.82rem;margin-top:8px;">OCR engine unavailable in this deployment.</p>`);

    container.innerHTML = `
      <div class="dossier">
        ${verdictChrome(result.label, result.confidence)}
        ${reportBox(result.explanation, [])}
        <div class="media-analysis-grid">
          <figure>
            <img src="${originalImageDataUrl}" alt="original">
            <figcaption>Original image</figcaption>
          </figure>
          <figure>
            <img src="${result.heatmap_base64}" alt="forensic heatmap">
            <figcaption>Error-level / noise heatmap — brighter = more suspicious</figcaption>
          </figure>
        </div>
        ${ocrHtml}
        <div class="evidence-grid" style="margin-top:16px;">
          ${evidencePanel("Image Metadata", `
            <div class="evidence-stat"><span>Dimensions</span><strong>${result.image_metadata.width}×${result.image_metadata.height}</strong></div>
            <div class="evidence-stat"><span>Format</span><strong>${result.image_metadata.format}</strong></div>
            <div class="evidence-stat"><span>Size</span><strong>${result.image_metadata.size_kb} KB</strong></div>
          `)}
          ${evidencePanel("Score Breakdown", `
            <div class="evidence-stat"><span>Visual (forensics) score</span><strong>${result.visual_score}%</strong></div>
            <div class="evidence-stat"><span>OCR text score</span><strong>${result.text_score !== null ? result.text_score + "%" : "n/a"}</strong></div>
          `)}
        </div>
        ${feedbackSection("image", result.label)}
      </div>`;
    attachFeedbackHandlers(container);
    container.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ── Video result rendering ──
  function renderVideoResult(container, result) {
    const frames = result.frame_analysis.frames
      .map((f) => `
        <div class="frame-chip ${f.score >= 0.5 ? "is-flagged" : ""}">
          <img src="${f.thumbnail_base64}" alt="frame ${f.timestamp}">
          <div class="frame-chip__meta">${f.timestamp} · ${Math.round(f.score * 100)}%</div>
        </div>`)
      .join("");

    const audio = result.audio_analysis;
    const audioHtml = audio.has_speech
      ? `
        <div class="evidence-panel">
          <div class="evidence-panel__head"><span>Audio Transcript</span></div>
          <div class="evidence-panel__body">
            <em>"${BeconUtils.escapeHtml(audio.transcription.slice(0, 400))}${audio.transcription.length > 400 ? "…" : ""}"</em>
            <div class="evidence-stat" style="margin-top:8px;"><span>Text verdict</span><strong>${audio.text_label} (${audio.text_score}%)</strong></div>
          </div>
        </div>`
      : `<p style="color:var(--text-muted);font-size:0.82rem;">${BeconUtils.escapeHtml(audio.unavailable_reason || "No speech detected.")}</p>`;

    container.innerHTML = `
      <div class="dossier">
        ${verdictChrome(result.label, result.confidence)}
        ${reportBox(result.explanation, [])}
        <div class="section-title" style="margin-top:20px;">Frame-by-frame analysis (${result.frame_analysis.total_frames_analyzed} frames, ${result.frame_analysis.flagged_frames} flagged)</div>
        <div class="frame-strip">${frames}</div>
        <div class="evidence-grid" style="margin-top:16px;">
          ${evidencePanel("Video Metadata", `
            <div class="evidence-stat"><span>Duration</span><strong>${BeconUtils.formatDuration(result.video_metadata.duration_seconds)}</strong></div>
            <div class="evidence-stat"><span>Resolution</span><strong>${result.video_metadata.width}×${result.video_metadata.height}</strong></div>
          `)}
          ${evidencePanel("Fusion Weights", `
            <div class="evidence-stat"><span>Frame</span><strong>${result.fusion_weights.frame}</strong></div>
            <div class="evidence-stat"><span>Audio</span><strong>${result.fusion_weights.audio}</strong></div>
            <div class="evidence-stat"><span>Metadata</span><strong>${result.fusion_weights.meta}</strong></div>
          `)}
        </div>
        <div style="margin-top:16px;">${audioHtml}</div>
        ${feedbackSection("video", result.label)}
      </div>`;
    attachFeedbackHandlers(container);
    container.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function extractionHeader(extraction) {
    if (!extraction) return "";
    return `
      <div class="report-box__header" style="border:none;margin-bottom:0;padding-bottom:0;">
        <span>Source: ${BeconUtils.escapeHtml(extraction.source_domain || "unknown")}</span>
        <span>${extraction.author ? "By " + BeconUtils.escapeHtml(extraction.author) : ""}</span>
      </div>
      ${extraction.title ? `<h3 style="font-family:var(--font-display);color:var(--text-bright);margin:8px 0 0;">${BeconUtils.escapeHtml(extraction.title)}</h3>` : ""}`;
  }

  return {
    switchMainTab, switchInputMode, showLoading, hideLoading, showError,
    renderTextResult, renderImageResult, renderVideoResult, extractionHeader,
  };
})();
