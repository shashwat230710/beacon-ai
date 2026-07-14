// media-upload.js — drag/drop + preview handling for image and video inputs.
const MediaUpload = (() => {
  const MAX_IMAGE_MB = 10;
  const MAX_VIDEO_MB = 100;

  class ImageUploadHandler {
    constructor(dropZoneId, previewId) {
      this.dropZone = document.getElementById(dropZoneId);
      this.preview = document.getElementById(previewId);
      this.file = null;
      this._initDragDrop();
    }

    _initDragDrop() {
      const zone = this.dropZone;
      const input = zone.querySelector('input[type="file"]');

      zone.addEventListener("click", () => input.click());
      input.addEventListener("change", (e) => {
        if (e.target.files[0]) this.handleFile(e.target.files[0]);
      });

      ["dragover", "dragenter"].forEach((evt) =>
        zone.addEventListener(evt, (e) => {
          e.preventDefault();
          zone.classList.add("is-dragover");
        })
      );
      ["dragleave", "drop"].forEach((evt) =>
        zone.addEventListener(evt, (e) => {
          e.preventDefault();
          zone.classList.remove("is-dragover");
        })
      );
      zone.addEventListener("drop", (e) => {
        const file = e.dataTransfer.files[0];
        if (file) this.handleFile(file);
      });

      document.addEventListener("paste", (e) => {
        if (!zone.closest(".input-panel").classList.contains("is-active")) return;
        const item = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith("image/"));
        if (item) this.handleFile(item.getAsFile());
      });
    }

    handleFile(file) {
      if (!file.type.startsWith("image/")) {
        alert("Please choose an image file (JPG, PNG, or WebP).");
        return;
      }
      if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
        alert(`Image too large. Maximum size is ${MAX_IMAGE_MB}MB.`);
        return;
      }
      this.file = file;
      const reader = new FileReader();
      reader.onload = (e) => this.showPreview(e.target.result, file);
      reader.readAsDataURL(file);
    }

    showPreview(dataUrl, file) {
      const img = new Image();
      img.onload = () => {
        this.preview.innerHTML = `
          <div class="preview-row">
            <img class="preview-thumb" src="${dataUrl}" alt="preview">
            <div class="preview-meta">
              <strong>${BeconUtils.escapeHtml(file.name)}</strong>
              ${BeconUtils.formatBytes(file.size)} · ${img.width}×${img.height}px
            </div>
            <button type="button" class="preview-remove">✕ Remove</button>
          </div>`;
        this.preview.querySelector(".preview-remove").addEventListener("click", () => this.removeFile());
        this.dropZone.style.display = "none";
        this.preview.style.display = "block";
      };
      img.src = dataUrl;
    }

    removeFile() {
      this.file = null;
      this.preview.innerHTML = "";
      this.preview.style.display = "none";
      this.dropZone.style.display = "block";
      this.dropZone.querySelector('input[type="file"]').value = "";
    }

    getFile() {
      return this.file;
    }
  }

  class VideoUploadHandler {
    constructor(containerId, previewId) {
      this.container = document.getElementById(containerId);
      this.preview = document.getElementById(previewId);
      this.file = null;
      this.mode = "upload"; // 'upload' | 'url'
      this._initDragDrop();
      this._initTabToggle();
    }

    _initTabToggle() {
      const toggle = this.container.querySelector(".tab-toggle");
      if (!toggle) return;
      toggle.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
          toggle.querySelectorAll("button").forEach((b) => b.classList.remove("is-active"));
          btn.classList.add("is-active");
          this.mode = btn.dataset.mode;
          this.container.querySelectorAll(".video-subpanel").forEach((p) => (p.style.display = "none"));
          this.container.querySelector(`[data-panel="${this.mode}"]`).style.display = "block";
        });
      });
    }

    _initDragDrop() {
      const zone = this.container.querySelector(".drop-zone");
      if (!zone) return;
      const input = zone.querySelector('input[type="file"]');
      zone.addEventListener("click", () => input.click());
      input.addEventListener("change", (e) => {
        if (e.target.files[0]) this.handleVideoFile(e.target.files[0]);
      });
      ["dragover", "dragenter"].forEach((evt) =>
        zone.addEventListener(evt, (e) => {
          e.preventDefault();
          zone.classList.add("is-dragover");
        })
      );
      ["dragleave", "drop"].forEach((evt) =>
        zone.addEventListener(evt, (e) => {
          e.preventDefault();
          zone.classList.remove("is-dragover");
        })
      );
      zone.addEventListener("drop", (e) => {
        const file = e.dataTransfer.files[0];
        if (file) this.handleVideoFile(file);
      });
    }

    async handleVideoFile(file) {
      if (!file.type.startsWith("video/")) {
        alert("Please choose a video file (MP4, MOV, or WebM).");
        return;
      }
      if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
        alert(`Video too large. Maximum size is ${MAX_VIDEO_MB}MB.`);
        return;
      }
      this.file = file;
      this.urlValue = null;
      const [thumb, duration] = await Promise.all([this.extractThumbnail(file), this.getVideoDuration(file)]);
      this.showPreview(thumb, file, duration);
    }

    extractThumbnail(file) {
      return new Promise((resolve) => {
        const video = document.createElement("video");
        video.preload = "metadata";
        video.src = URL.createObjectURL(file);
        video.muted = true;
        video.addEventListener("loadeddata", () => {
          video.currentTime = Math.min(1, (video.duration || 1) / 2);
        });
        video.addEventListener("seeked", () => {
          const canvas = document.createElement("canvas");
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          canvas.getContext("2d").drawImage(video, 0, 0);
          resolve(canvas.toDataURL("image/jpeg", 0.8));
          URL.revokeObjectURL(video.src);
        });
        video.addEventListener("error", () => resolve(null));
      });
    }

    getVideoDuration(file) {
      return new Promise((resolve) => {
        const video = document.createElement("video");
        video.preload = "metadata";
        video.src = URL.createObjectURL(file);
        video.addEventListener("loadedmetadata", () => {
          resolve(video.duration);
          URL.revokeObjectURL(video.src);
        });
        video.addEventListener("error", () => resolve(0));
      });
    }

    showPreview(thumbDataUrl, file, duration) {
      this.preview.innerHTML = `
        <div class="preview-row">
          ${thumbDataUrl ? `<img class="preview-thumb scanline-wrap" src="${thumbDataUrl}" alt="preview">` : ""}
          <div class="preview-meta">
            <strong>${BeconUtils.escapeHtml(file.name)}</strong>
            Duration: ${BeconUtils.formatDuration(duration || 0)} · ${BeconUtils.formatBytes(file.size)}
          </div>
          <button type="button" class="preview-remove">✕ Remove</button>
        </div>`;
      this.preview.querySelector(".preview-remove").addEventListener("click", () => this.removeFile());
      this.preview.style.display = "block";
    }

    removeFile() {
      this.file = null;
      this.preview.innerHTML = "";
      this.preview.style.display = "none";
      const input = this.container.querySelector('input[type="file"]');
      if (input) input.value = "";
    }

    getFile() {
      return this.file;
    }

    getUrl() {
      const input = this.container.querySelector('[data-panel="url"] input[type="url"], [data-panel="url"] input[type="text"]');
      return input ? input.value.trim() : "";
    }
  }

  return { ImageUploadHandler, VideoUploadHandler };
})();
