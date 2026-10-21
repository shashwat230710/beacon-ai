# Becon AI — Fake News & Misinformation Detector (React Edition)

A full-stack, multi-modal misinformation-analysis web app ported to **React + TypeScript + Vite**: paste text, upload an image or video, or drop in a URL, and receive an explainable evidence dossier. Built with the signature "Investigative Noir" visual language — dark classified dossier aesthetic, rubber stamps, feature importance distributions, and three primary tabs (**Analyze**, **Browse Viral**, and **Dashboard**).

---

## Architecture & Features

### 1. Multi-Modal Analysis Engine
- **Text Analysis:** Evaluates linguistic markers, sensationalism, urgency patterns, punctuation, and uppercase ratio. Computes top contributing term features (fake-leaning vs. real-leaning) with horizontal distribution charts and transparent stylistic indicators.
- **Image Forensics:** In-browser Error Level Analysis (ELA) using canvas JPEG diffing alongside 8×8 grid noise-consistency variance calculations. Generates an authentic thermal error heatmap (red/amber/black palette) highlighting spliced or recompressed regions.
- **Video Temporal Analysis:** HTML5 video element integration with canvas keyframe extraction across timestamps, computing per-frame manipulation likelihood, metadata, and fusion scoring.
- **URL Article Extractor:** Analyzes article URLs, extracts domain attribution, and inspects extracted text.

### 2. Viral Threat Feed
- Curated tracking of viral misinformation patterns across major platforms (Twitter, Facebook, WhatsApp, YouTube, Telegram, Instagram, Reddit).
- Multi-dimensional filters (Platform, Category, Status, Sort order).
- Live metrics: Active Threats, Debunked Today, Shares Today, Detection Rate.
- Classified Threat Dossier inspection modal for in-depth claim exploration and external source references.

### 3. Model Information & Transparency Dossier
- Complete breakdown of pipeline steps (Input → Extract & Clean → Analyze Features → Classify → Report).
- Holdout accuracy, training size, and vocabulary metrics.
- Complete "What's real vs. what's a stand-in" transparency panel and fact-checking source index (Snopes, PolitiFact, Full Fact, FactCheck.org, AFP Fact Check).

---

## Getting Started

### Development
```bash
npm install
npm run dev
```
The development server will listen on `http://0.0.0.0:3000`.

### Production Build
```bash
npm run build
npm run preview
```
