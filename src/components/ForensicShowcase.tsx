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
    kicker: 'Claims · EN / हिन्दी / मराठी',
    title: 'Claim Check & Scam Shield',
    summary:
      'Pulls out checkable claims against live sources, catches digital arrest & KYC scams, and shows style signals honestly.',
    image: newsroomImg,
    alt: 'Evening newsroom verification desk monitoring live global headlines and data graphs',
    tone: 'blue',
    accentText: 'text-sky-400',
    hoverBorder: 'hover:border-sky-400/60',
    fallbackGradient: 'from-sky-950 to-slate-900',
  },
  {
    mode: 'image',
    kicker: 'C2PA · Screenshot OCR · ELA',
    title: 'Provenance & Screenshot Lab',
    summary:
      'Reads C2PA manifest origin (gpt-image, camera captures), extracts WhatsApp screenshot text, and checks ELA clues.',
    image: imageForensicsImg,
    alt: 'Optical forensic loupe on photographic contact sheets beside a violet thermal heatmap monitor',
    tone: 'violet',
    accentText: 'text-violet-400',
    hoverBorder: 'hover:border-violet-400/60',
    fallbackGradient: 'from-violet-950 to-slate-900',
  },
  {
    mode: 'video',
    kicker: '8-Keyframe Timeline & Context',
    title: 'Video Keyframe Inspector',
    summary:
      'Extracts keyframes for reverse search alongside supporting temporal jump and sharpness drift indicators.',
    image: videoForensicsImg,
    alt: 'Dark video forensics editing suite with amber and blue waveform scopes and control dial',
    tone: 'amber',
    accentText: 'text-amber-400',
    hoverBorder: 'hover:border-amber-400/60',
    fallbackGradient: 'from-amber-950 to-slate-900',
  },
  {
    mode: 'audio',
    kicker: 'Waveform & Voice-Clone Clues',
    title: 'Voice Note & Splice DSP',
    summary:
      'Surfaces digital silence-floor flatness and abrupt splice jumps alongside optional spoken transcript checking.',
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
    <section aria-label="Verification pipelines" className="border-b border-slate-800/80 py-10">
      <RevealOnScroll direction="up">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tabular text-xs font-medium text-violet-400">
              Provenance-First Verification Pipelines
            </p>
            <h2 className="font-editorial mt-1 text-2xl font-bold text-slate-50">
              Check origin and factual truth across every medium
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Hover any card or click to jump directly into the unified verification box
          </p>
        </div>
      </RevealOnScroll>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {MODALITY_TILES.map((tile, idx) => (
          <RevealOnScroll key={tile.mode} delayMs={idx * 75} direction="scale">
            <SpotlightCard
              tone={tile.tone}
              tilt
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
