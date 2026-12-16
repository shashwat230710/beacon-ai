import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import newsroomImg from '../assets/images/hero_newsroom_command_1797388465587.jpg';
import imageForensicsImg from '../assets/images/modality_image_forensics_1797388466036.jpg';
import videoForensicsImg from '../assets/images/modality_video_deepfake_1797388469441.jpg';
import audioForensicsImg from '../assets/images/modality_audio_voice_1797388468478.jpg';
import { ClaimType } from '../types';
import { RevealOnScroll, SpotlightCard, SpotlightTone } from './InteractiveEffects';

interface ForensicShowcaseProps {
  onSelectModality: (mode: ClaimType) => void;
}

interface ModalityTile {
  mode: ClaimType;
  kicker: string;
  title: string;
  summary: string;
  image: string;
  alt: string;
  tone: SpotlightTone;
  accentText: string;
  hoverBorder: string;
  fallbackGradient: string;
}

const MODALITY_TILES: ModalityTile[] = [
  {
    mode: 'text',
    kicker: 'NLP · SemEval Propaganda',
    title: 'Text & Live Claim Audit',
    summary: 'Fuses unigram & bigram TF-IDF, lexical entropy, and source attribution rules in milliseconds.',
    image: newsroomImg,
    alt: 'Evening newsroom verification desk monitoring live global headlines and data graphs',
    tone: 'blue',
    accentText: 'text-sky-400',
    hoverBorder: 'hover:border-sky-400/60',
    fallbackGradient: 'from-sky-950 to-slate-900',
  },
  {
    mode: 'image',
    kicker: '5-Signal Computer Vision',
    title: 'Image ELA & EXIF Lab',
    summary: 'Exposes spliced composites via Error Level Analysis heatmaps, PRNU noise, and binary headers.',
    image: imageForensicsImg,
    alt: 'Optical forensic loupe on photographic contact sheets beside a violet thermal heatmap monitor',
    tone: 'violet',
    accentText: 'text-violet-400',
    hoverBorder: 'hover:border-violet-400/60',
    fallbackGradient: 'from-violet-950 to-slate-900',
  },
  {
    mode: 'video',
    kicker: '8-Keyframe Temporal Audit',
    title: 'Video & Deepfake Scan',
    summary: 'Measures per-frame compression anomalies, chi-square histogram jumps, and sharpness drift.',
    image: videoForensicsImg,
    alt: 'Dark video forensics editing suite with amber and blue waveform scopes and control dial',
    tone: 'amber',
    accentText: 'text-amber-400',
    hoverBorder: 'hover:border-amber-400/60',
    fallbackGradient: 'from-amber-950 to-slate-900',
  },
  {
    mode: 'audio',
    kicker: 'Web Audio PCM Forensics',
    title: 'Voice-Clone & Splice DSP',
    summary: 'Inspects digital silence-floor flatness, abrupt splice jumps, and vocoder frequency smoothness.',
    image: audioForensicsImg,
    alt: 'Studio condenser microphone beside a glowing emerald and teal acoustic waveform analyzer',
    tone: 'emerald',
    accentText: 'text-emerald-400',
    hoverBorder: 'hover:border-emerald-400/60',
    fallbackGradient: 'from-emerald-950 to-slate-900',
  },
];

export const ForensicShowcase: React.FC<ForensicShowcaseProps> = ({ onSelectModality }) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <section aria-label="Multi-modal forensic labs" className="border-b border-slate-800/80 py-10">
      <RevealOnScroll>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tabular text-xs font-medium text-violet-400">
              Interactive Forensic Labs
            </p>
            <h2 className="font-editorial mt-1 text-2xl font-bold text-slate-50">
              Inspect every medium with dedicated signal pipelines
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Select any lab card to launch that inspection mode below
          </p>
        </div>
      </RevealOnScroll>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {MODALITY_TILES.map((tile, idx) => (
          <RevealOnScroll key={tile.mode} delayMs={idx * 70}>
            <SpotlightCard
              tone={tile.tone}
              className={`group flex h-full flex-col rounded-xl border border-slate-800 bg-[#111827] ${tile.hoverBorder}`}
            >
              <button
                type="button"
                onClick={() => onSelectModality(tile.mode)}
                className="flex h-full w-full flex-col bg-transparent p-0 text-left"
              >
                <div
                  className={`relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br ${tile.fallbackGradient}`}
                >
                  {!failedImages[tile.mode] ? (
                    <img
                      src={tile.image}
                      alt={tile.alt}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [tile.mode]: true }))
                      }
                      className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-4 text-center">
                      <span className={`font-editorial text-sm font-semibold ${tile.accentText}`}>
                        {tile.title}
                      </span>
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111827] via-[#111827]/25 to-transparent"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className={`font-mono-tabular text-[11px] font-semibold ${tile.accentText}`}>
                      {tile.kicker}
                    </p>
                    <h3 className="font-editorial mt-1 flex items-center justify-between gap-2 text-base font-bold text-slate-50">
                      <span>{tile.title}</span>
                      <ArrowUpRight
                        className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${tile.accentText}`}
                        aria-hidden="true"
                      />
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {tile.summary}
                    </p>
                  </div>
                </div>
              </button>
            </SpotlightCard>
          </RevealOnScroll>
        ))}
      </div>
    </section>
  );
};
