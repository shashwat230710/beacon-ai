// app.js — wires together tabs, input modes, and the analyze dispatcher.
document.addEventListener("DOMContentLoaded", () => {
  const state = {
    inputMode: "text",
    isLoading: false,
  };

  // ── Tabs ──
  BeconUtils.qsa(".main-tab").forEach((btn) => {
    btn.addEventListener("click", () => BeconUI.switchMainTab(btn.dataset.tab));
  });
  document.getElementById("heroBeginBtn")?.addEventListener("click", () => {
    BeconUI.switchMainTab("analyze");
    document.getElementById("tab-analyze").scrollIntoView({ behavior: "smooth" });
  });
  ["navModelInfo", "navHowItWorks"].forEach((id) => {
    document.getElementById(id)?.addEventListener("click", (e) => {
      e.preventDefault();
      BeconUI.switchMainTab("dashboard");
      document.getElementById("tab-dashboard").scrollIntoView({ behavior: "smooth" });
    });
  });
  document.getElementById("footerPrivacy")?.addEventListener("click", (e) => {
    e.preventDefault();
    alert("Demo build: text you analyze is sent to this server for classification and is not stored beyond the request, except optional feedback notes you explicitly submit (saved to backend/data/feedback/feedback.csv).");
  });

  // ── Input modes ──
  BeconUtils.qsa(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.inputMode = btn.dataset.mode;
      BeconUI.switchInputMode(state.inputMode);
    });
  });

  // ── Text panel ──
  const textArea = document.getElementById("textInput");
  const charCount = document.getElementById("charCount");
  textArea?.addEventListener("input", () => {
    charCount.textContent = `Characters: ${textArea.value.length.toLocaleString()} / 50,000`;
  });

  // ── Upload handlers ──
  const imageHandler = new MediaUpload.ImageUploadHandler("imageDropZone", "imagePreview");
  const videoHandler = new MediaUpload.VideoUploadHandler("videoInputContainer", "videoPreview");

  // ── Feed module ──
  ViralFeed.init();

  // ── Analyze buttons ──
  document.getElementById("analyzeTextBtn")?.addEventListener("click", () => runAnalysis("text"));
  document.getElementById("analyzeImageBtn")?.addEventListener("click", () => runAnalysis("image"));
  document.getElementById("analyzeVideoBtn")?.addEventListener("click", () => runAnalysis("video"));
  document.getElementById("analyzeUrlBtn")?.addEventListener("click", () => runAnalysis("url"));

  async function runAnalysis(mode) {
    if (state.isLoading) return;

    const resultsEl = document.getElementById("resultsContainer");
    const loadingEl = document.getElementById("loadingContainer");
    resultsEl.innerHTML = "";
    resultsEl.style.display = "none";

    let validationError = null;
    if (mode === "text") {
      const text = textArea.value.trim();
      if (text.length < 20) validationError = "Please enter at least 20 characters.";
    } else if (mode === "image") {
      if (!imageHandler.getFile()) validationError = "Please choose an image first.";
    } else if (mode === "video") {
      if (videoHandler.mode === "upload" && !videoHandler.getFile()) validationError = "Please choose a video file first.";
      if (videoHandler.mode === "url" && !videoHandler.getUrl()) validationError = "Please paste a video URL first.";
    } else if (mode === "url") {
      const url = document.getElementById("urlInput").value.trim();
      if (!url) validationError = "Please paste a URL first.";
    }

    if (validationError) {
      BeconUI.showError(resultsEl, validationError);
      return;
    }

    state.isLoading = true;
    const stopLoading = BeconUI.showLoading(loadingEl);

    try {
      if (mode === "text") {
        const text = textArea.value.trim();
        const { result } = await BeconAPI.predictText(text);
        finish(() => BeconUI.renderTextResult(resultsEl, result, "text"));

      } else if (mode === "image") {
        const file = imageHandler.getFile();
        const dataUrl = await fileToDataUrl(file);
        const { result } = await BeconAPI.predictImage(file);
        finish(() => BeconUI.renderImageResult(resultsEl, result, dataUrl));

      } else if (mode === "video") {
        if (videoHandler.mode === "upload") {
          const file = videoHandler.getFile();
          const { result } = await BeconAPI.predictVideo(file);
          finish(() => BeconUI.renderVideoResult(resultsEl, result));
        } else {
          const url = videoHandler.getUrl();
          const { result } = await BeconAPI.predictVideoUrl(url);
          finish(() => BeconUI.renderVideoResult(resultsEl, result));
        }

      } else if (mode === "url") {
        const url = document.getElementById("urlInput").value.trim();
        const { result } = await BeconAPI.predictUrl(url);
        finish(() => BeconUI.renderTextResult(resultsEl, result, "url", BeconUI.extractionHeader(result.extraction)));
      }
    } catch (e) {
      stopLoading();
      BeconUI.hideLoading(loadingEl);
      BeconUI.showError(resultsEl, e.message || "Something went wrong.");
    } finally {
      state.isLoading = false;
    }

    function finish(renderFn) {
      stopLoading();
      BeconUI.hideLoading(loadingEl);
      resultsEl.style.display = "block";
      renderFn();
    }
  }

  function fileToDataUrl(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.readAsDataURL(file);
    });
  }

  // ── Dashboard tab: model info ──
  async function loadDashboard() {
    try {
      const data = await BeconAPI.getModelInfo();
      const meta = data.text_model || {};
      document.getElementById("dashModelType").textContent = meta.model_type || "—";
      document.getElementById("dashAccuracy").textContent = meta.accuracy_on_holdout ? `${(meta.accuracy_on_holdout * 100).toFixed(1)}%` : "—";
      document.getElementById("dashTrainingSize").textContent = meta.training_examples ?? "—";
      document.getElementById("dashVocabSize").textContent = meta.vocabulary_size ?? "—";
      document.getElementById("dashTrainedAt").textContent = meta.trained_at ? new Date(meta.trained_at).toLocaleString() : "—";
    } catch (e) {
      console.error("Could not load model info", e);
    }
  }
  loadDashboard();
});
