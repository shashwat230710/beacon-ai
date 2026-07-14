// api.js — thin wrapper around fetch() for every backend endpoint.
const BeconAPI = (() => {
  const BASE = ""; // same-origin; Flask serves both frontend and API

  async function handle(resp) {
    let data;
    try {
      data = await resp.json();
    } catch {
      throw new Error(`Server returned an unexpected response (HTTP ${resp.status}).`);
    }
    if (!resp.ok || data.success === false) {
      throw new Error(data.error || `Request failed (HTTP ${resp.status}).`);
    }
    return data;
  }

  return {
    predictText(text) {
      return fetch(`${BASE}/api/predict/text`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      }).then(handle);
    },

    predictImage(file) {
      const form = new FormData();
      form.append("file", file);
      return fetch(`${BASE}/api/predict/image`, { method: "POST", body: form }).then(handle);
    },

    predictVideo(file) {
      const form = new FormData();
      form.append("file", file);
      return fetch(`${BASE}/api/predict/video`, { method: "POST", body: form }).then(handle);
    },

    predictVideoUrl(url) {
      return fetch(`${BASE}/api/predict/video-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      }).then(handle);
    },

    predictUrl(url) {
      return fetch(`${BASE}/api/predict/url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      }).then(handle);
    },

    getFeed(params = {}) {
      const query = new URLSearchParams(
        Object.fromEntries(Object.entries(params).filter(([, v]) => v !== null && v !== undefined && v !== ""))
      ).toString();
      return fetch(`${BASE}/api/feed?${query}`).then(handle);
    },

    getFeedStats() {
      return fetch(`${BASE}/api/feed/stats`).then(handle);
    },

    refreshFeed() {
      return fetch(`${BASE}/api/feed/refresh`, { method: "POST" }).then(handle);
    },

    getFeedSources() {
      return fetch(`${BASE}/api/feed/sources`).then(handle);
    },

    getModelInfo() {
      return fetch(`${BASE}/api/model/info`).then(handle);
    },

    getSuspiciousPhrases() {
      return fetch(`${BASE}/api/suspicious-phrases`).then(handle);
    },

    submitFeedback(payload) {
      return fetch(`${BASE}/api/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).then(handle);
    },
  };
})();
