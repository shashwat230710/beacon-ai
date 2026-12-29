import React, { useState, useMemo, useEffect } from 'react';
import { ExternalLink, Search, RotateCcw, CheckCircle2, XCircle } from 'lucide-react';
import heroNewsroomImg from '../assets/images/hero_newsroom_command_1797388465587.jpg';
import imgForensicsPhoto from '../assets/images/modality_image_forensics_1797388466036.jpg';
import videoDeepfakePhoto from '../assets/images/modality_video_deepfake_1797388469441.jpg';
import audioVoicePhoto from '../assets/images/modality_audio_voice_1797388468478.jpg';
import archiveStudyImg from '../assets/images/forensic_archive_study_1797383419285.jpg';
import {
  MEDIA_STUDY_GUIDES,
  FORENSIC_QUIZ_CASES,
  OSINT_RESOURCE_DIRECTORY,
} from '../data/deepStudyLibrary';
import { ClaimType, VerdictLabel } from '../types';
import { RevealOnScroll, SpotlightCard } from './InteractiveEffects';

interface StudyHubTabProps {
  initialMediaType?: ClaimType;
  onTryAnalyzeMode: (mode: ClaimType) => void;
}

const MEDIA_TABS: Array<{
  id: ClaimType;
  label: string;
  activeClass: string;
  accentText: string;
  spotlight: 'blue' | 'violet' | 'amber' | 'emerald' | 'rose';
  photo: string;
  photoAlt: string;
  caption: string;
}> = [
  {
    id: 'text',
    label: 'Text & Articles',
    activeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
    accentText: 'text-sky-400',
    spotlight: 'blue',
    photo: heroNewsroomImg,
    photoAlt: 'Evening broadcast newsroom desk reviewing global news wire dispatches and editorial texts',
    caption: 'Fig. 1 — Newsroom wire desk & multi-source textual corroboration.',
  },
  {
    id: 'image',
    label: 'Images & Photos',
    activeClass: 'bg-violet-500/20 text-violet-200 border-violet-400/50',
    accentText: 'text-violet-400',
    spotlight: 'violet',
    photo: imgForensicsPhoto,
    photoAlt: 'Optical loupe inspecting dark contact sheets beside an ELA thermal heatmap monitor',
    caption: 'Fig. 2 — Optical contact sheet review & Q=88 Error Level Analysis heatmap.',
  },
  {
    id: 'video',
    label: 'Video & Deepfakes',
    activeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
    accentText: 'text-amber-400',
    spotlight: 'amber',
    photo: videoDeepfakePhoto,
    photoAlt: 'Dark video forensics editing bay displaying temporal scopes and keyframe timelines',
    caption: 'Fig. 3 — Multi-frame temporal timeline & inter-frame luminance scope.',
  },
  {
    id: 'audio',
    label: 'Audio & Voice',
    activeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
    accentText: 'text-emerald-400',
    spotlight: 'emerald',
    photo: audioVoicePhoto,
    photoAlt: 'Condenser studio microphone beside an acoustic spectrogram and emerald waveform display',
    caption: 'Fig. 4 — Studio acoustic waveform & voice-clone noise-floor inspection.',
  },
  {
    id: 'url',
    label: 'URLs & Domains',
    activeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
    accentText: 'text-rose-400',
    spotlight: 'rose',
    photo: archiveStudyImg,
    photoAlt: 'Archival media verification light table with provenance dossiers and domain reference logs',
    caption: 'Fig. 5 — Archival provenance inspection & domain pedigree verification.',
  },
];

export const StudyHubTab: React.FC<StudyHubTabProps> = ({
  initialMediaType = 'text',
  onTryAnalyzeMode,
}) => {
  const [selectedMedia, setSelectedMedia] = useState<ClaimType>(initialMediaType);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, VerdictLabel>>({});
  const [resourceMediaFilter, setResourceMediaFilter] = useState<ClaimType | 'all'>('all');
  const [resourceCategoryFilter, setResourceCategoryFilter] = useState<string>('all');
  const [resourceQuery, setResourceQuery] = useState('');
  const [failedPhotos, setFailedPhotos] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSelectedMedia(initialMediaType);
  }, [initialMediaType]);

  const activeGuide = MEDIA_STUDY_GUIDES[selectedMedia];
  const activeTabMeta = MEDIA_TABS.find((t) => t.id === selectedMedia) || MEDIA_TABS[0];

  const quizStats = useMemo(() => {
    const answered = Object.keys(quizAnswers).length;
    const correct = FORENSIC_QUIZ_CASES.filter((c) => quizAnswers[c.id] === c.correctVerdict).length;
    return { answered, correct, total: FORENSIC_QUIZ_CASES.length };
  }, [quizAnswers]);

  const filteredResources = useMemo(() => {
    return OSINT_RESOURCE_DIRECTORY.filter((item) => {
      if (resourceMediaFilter !== 'all' && !item.mediaTypes.includes(resourceMediaFilter)) {
        return false;
      }
      if (resourceCategoryFilter !== 'all' && item.category !== resourceCategoryFilter) {
        return false;
      }
      if (resourceQuery.trim()) {
        const q = resourceQuery.trim().toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [resourceMediaFilter, resourceCategoryFilter, resourceQuery]);

  return (
    <div className="fade-in-panel space-y-12 py-8">
      {/* Editorial Header Banner with Dynamic Medium Photography */}
      <RevealOnScroll>
        <section className="grid grid-cols-1 items-stretch gap-8 border-b border-slate-800 pb-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className={`font-mono-tabular text-xs font-medium tracking-wider ${activeTabMeta.accentText}`}>
              Curriculum &amp; OSINT Reference Library
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-bold leading-tight text-slate-50 sm:text-4xl">
              Deep study: distinguishing authentic media from synthetic manipulation
            </h2>
            <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-slate-300">
              Automated classifiers surface statistical anomalies, but durable truth verification requires understanding how each medium is forged, recycled, or authenticated. Select any media format below to study its forensic anatomy, examine real-world case studies, and access primary verification tools.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onTryAnalyzeMode(selectedMedia)}
                className="min-h-[42px] whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/50 transition-all duration-150 hover:from-blue-500 hover:to-indigo-500"
              >
                Test {activeGuide.title} in Analyzer
              </button>
            </div>
          </div>

          <figure className="m-0 flex flex-col lg:col-span-5">
            <div className="group relative min-h-[240px] flex-1 overflow-hidden rounded-xl border border-slate-700/80 bg-[#111827] shadow-xl">
              {!failedPhotos[activeTabMeta.id] ? (
                <>
                  <img
                    key={activeTabMeta.id}
                    src={activeTabMeta.photo}
                    alt={activeTabMeta.photoAlt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedPhotos((prev) => ({ ...prev, [activeTabMeta.id]: true }))
                    }
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1120]/75 via-transparent to-transparent"
                  />
                </>
              ) : (
                <div className="flex h-full min-h-[240px] items-center justify-center p-6 text-center text-sm text-slate-400">
                  Forensic Verification Archive — {activeGuide.title}
                </div>
              )}
            </div>
            <figcaption className="mt-2.5 font-mono-tabular text-xs text-slate-400">
              {activeTabMeta.caption}
            </figcaption>
          </figure>
        </section>
      </RevealOnScroll>

      {/* Media Format Curriculum Selector */}
      <RevealOnScroll delayMs={60}>
        <section aria-label="Media format forensic study">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <p className="font-mono-tabular text-xs text-slate-400">01. Media-Specific Forensic Guides</p>
              <h3 className="font-editorial mt-1 text-2xl font-bold text-slate-50">
                Select a medium to inspect
              </h3>
            </div>

            <div
              role="tablist"
              aria-label="Media study formats"
              className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-[#0d1526] p-1.5"
            >
              {MEDIA_TABS.map((tab) => {
                const active = selectedMedia === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setSelectedMedia(tab.id)}
                    className={`min-h-[38px] whitespace-nowrap rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                      active
                        ? tab.activeClass
                        : 'border-transparent bg-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Media Study Monograph */}
          <div className="mt-6 space-y-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <p className={`font-mono-tabular text-xs font-semibold ${activeTabMeta.accentText}`}>
                  {activeGuide.subtitle}
                </p>
                <h4 className="font-editorial mt-1 text-2xl font-bold text-slate-50">
                  {activeGuide.title}
                </h4>
                <p className="mt-3 max-w-[68ch] text-base leading-relaxed text-slate-300">
                  {activeGuide.overview}
                </p>
              </div>
              <SpotlightCard
                accent={activeTabMeta.spotlight}
                className="rounded-xl border border-slate-700/80 bg-[#131d31] p-5 lg:col-span-4"
              >
                <p className={`font-mono-tabular text-xs font-semibold ${activeTabMeta.accentText}`}>
                  Core Field Principle
                </p>
                <p className="font-editorial mt-2 text-base italic leading-relaxed text-slate-100">
                  "{activeGuide.keyTakeaway}"
                </p>
              </SpotlightCard>
            </div>

            {/* Side-by-Side Anatomy of Fake vs Real */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <SpotlightCard
                accent="rose"
                className="rounded-xl border border-rose-500/25 bg-[#111827] p-6"
              >
                <div className="flex items-baseline justify-between border-b border-slate-800 pb-3">
                  <h5 className="font-editorial text-lg font-bold text-rose-400">
                    Signals of Manipulation or Fabrication
                  </h5>
                  <span className="font-mono-tabular text-xs text-slate-400">
                    {activeGuide.fakeSignals.length} markers
                  </span>
                </div>
                <dl className="mt-4 space-y-4">
                  {activeGuide.fakeSignals.map((item, idx) => (
                    <div key={idx} className="border-b border-slate-800/80 pb-3 last:border-b-0 last:pb-0">
                      <dt className="text-sm font-semibold text-slate-100">{item.signal}</dt>
                      <dd className="mt-1 ml-0 text-sm leading-relaxed text-slate-300">
                        {item.explanation}
                      </dd>
                    </div>
                  ))}
                </dl>
              </SpotlightCard>

              <SpotlightCard
                accent="emerald"
                className="rounded-xl border border-emerald-500/25 bg-[#111827] p-6"
              >
                <div className="flex items-baseline justify-between border-b border-slate-800 pb-3">
                  <h5 className="font-editorial text-lg font-bold text-emerald-400">
                    Signals of Authentic &amp; Verified Media
                  </h5>
                  <span className="font-mono-tabular text-xs text-slate-400">
                    {activeGuide.realSignals.length} markers
                  </span>
                </div>
                <dl className="mt-4 space-y-4">
                  {activeGuide.realSignals.map((item, idx) => (
                    <div key={idx} className="border-b border-slate-800/80 pb-3 last:border-b-0 last:pb-0">
                      <dt className="text-sm font-semibold text-slate-100">{item.signal}</dt>
                      <dd className="mt-1 ml-0 text-sm leading-relaxed text-slate-300">
                        {item.explanation}
                      </dd>
                    </div>
                  ))}
                </dl>
              </SpotlightCard>
            </div>

            {/* Deep Case Study & Field Workflow */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <article className="rounded-xl border border-slate-800 bg-[#131d31] p-6 lg:col-span-7">
                <p className={`font-mono-tabular text-xs font-medium ${activeTabMeta.accentText}`}>
                  Case Study · {activeGuide.caseStudy.category}
                </p>
                <h5 className="font-editorial mt-1 text-xl font-bold text-slate-50">
                  {activeGuide.caseStudy.title}
                </h5>
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-300">
                  <p className="m-0">
                    <strong className="text-slate-100">Scenario: </strong>
                    {activeGuide.caseStudy.scenario}
                  </p>
                  <p className="m-0">
                    <strong className="text-slate-100">Verification Protocol: </strong>
                    {activeGuide.caseStudy.howToVerify}
                  </p>
                  <p className="m-0 border-t border-slate-700/80 pt-3 text-slate-100">
                    <strong>Key Outcome: </strong>
                    {activeGuide.caseStudy.outcome}
                  </p>
                </div>
              </article>

              <div className="rounded-xl border border-slate-800 bg-[#111827] p-6 lg:col-span-5">
                <p className="font-mono-tabular text-xs text-slate-400">Standard Operating Procedure</p>
                <h5 className="font-editorial mt-1 text-xl font-bold text-slate-50">
                  4-Step Verification Routine
                </h5>
                <ol className="mt-4 space-y-3 pl-5 text-sm text-slate-300">
                  {activeGuide.verificationSteps.map((step) => (
                    <li key={step.id} className="leading-relaxed">
                      <strong className="text-slate-100">{step.step}: </strong>
                      {step.detail}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>
      </RevealOnScroll>

      {/* Interactive Media Literacy Lab: Spot the Manipulation */}
      <RevealOnScroll delayMs={80}>
        <section aria-label="Interactive forensic diagnostic lab" className="border-t border-slate-800 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono-tabular text-xs font-medium text-violet-400">
                02. Interactive Diagnostic Exercise
              </p>
              <h3 className="font-editorial mt-1 text-2xl font-bold text-slate-50">
                Media Verification Lab: Judge Origin &amp; Evidence Verdicts
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                Evaluate six realistic newsroom scenarios across text, photo, video, audio, and URLs to sharpen your verification instincts.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="font-mono-tabular text-sm text-slate-100">
                Score: <strong className="text-sky-400">{quizStats.correct}</strong> / {quizStats.total}
                <span className="ml-2 text-xs text-slate-400">
                  ({quizStats.answered} answered)
                </span>
              </div>
              {quizStats.answered > 0 && (
                <button
                  type="button"
                  onClick={() => setQuizAnswers({})}
                  className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-[#131d31] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset Lab
                </button>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {FORENSIC_QUIZ_CASES.map((item, idx) => {
              const chosen = quizAnswers[item.id];
              const isAnswered = Boolean(chosen);
              const isCorrect = chosen === item.correctVerdict;
              const quizAccent =
                item.mediaType === 'image'
                  ? 'violet'
                  : item.mediaType === 'video'
                    ? 'amber'
                    : item.mediaType === 'audio'
                      ? 'emerald'
                      : item.mediaType === 'url'
                        ? 'rose'
                        : 'blue';

              return (
                <SpotlightCard
                  key={item.id}
                  accent={quizAccent}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#111827] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono-tabular text-xs text-slate-400">
                      <span>
                        Case 0{idx + 1} · {item.mediaType.toUpperCase()}
                      </span>
                      {isAnswered && (
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            isCorrect ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {isCorrect ? (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {isCorrect ? 'Correct' : `Actual: ${item.correctVerdict}`}
                        </span>
                      )}
                    </div>

                    <h4 className="font-editorial mt-2 text-lg font-bold text-slate-50">
                      {item.headline}
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.excerpt}</p>
                    <p className="mt-2 font-mono-tabular text-xs text-slate-400">{item.metadataHint}</p>
                  </div>

                  <div className="mt-4 border-t border-slate-800 pt-4">
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          'Claim contradicted',
                          'Claim supported',
                          'Likely AI-generated',
                          'Not enough evidence',
                        ] as VerdictLabel[]
                      ).map((option) => {
                        const selected = chosen === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() =>
                              setQuizAnswers((prev) => ({ ...prev, [item.id]: option }))
                            }
                            aria-pressed={selected}
                            className={`btn-tactile min-h-[38px] flex-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors duration-150 ${
                              selected
                                ? option === 'Claim supported'
                                  ? 'border-emerald-500 bg-emerald-600 text-white'
                                  : option === 'Likely AI-generated'
                                    ? 'border-violet-500 bg-violet-600 text-white'
                                    : option === 'Not enough evidence'
                                      ? 'border-amber-500 bg-amber-600 text-white'
                                      : 'border-rose-500 bg-rose-600 text-white'
                                : 'border-slate-700 bg-[#0b1120] text-slate-200 hover:border-slate-500 hover:text-white'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <div className="mt-3 rounded-lg border border-slate-700/80 bg-[#0b1120] p-3.5 text-xs leading-relaxed text-slate-300">
                        <p className="m-0 font-semibold text-slate-100">
                          Forensic Explanation ({item.correctVerdict}):
                        </p>
                        <p className="mt-1 mb-2">{item.explanation}</p>
                        <p className="m-0 font-mono-tabular text-[11px] text-slate-400">
                          Key clues: {item.signalsToNotice.join(' · ')}
                        </p>
                      </div>
                    )}
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </section>
      </RevealOnScroll>

      {/* Authoritative Fact-Checking & OSINT Resource Directory */}
      <RevealOnScroll delayMs={100}>
        <section aria-label="Verification resource directory" className="border-t border-slate-800 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono-tabular text-xs font-medium text-emerald-400">
                03. Verified External Directory
              </p>
              <h3 className="font-editorial mt-1 text-2xl font-bold text-slate-50">
                Fact-Checking Registries, OSINT Tools &amp; Provenance Standards
              </h3>
            </div>
            <span className="font-mono-tabular text-xs text-slate-400">
              Showing {filteredResources.length} of {OSINT_RESOURCE_DIRECTORY.length} resources
            </span>
          </div>

          {/* Filter Controls */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="relative sm:col-span-5">
              <label htmlFor="resourceSearch" className="sr-only">
                Search verification resources
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="resourceSearch"
                type="search"
                value={resourceQuery}
                onChange={(e) => setResourceQuery(e.target.value)}
                placeholder="Search tools, registries, or standards..."
                className="min-h-[42px] w-full rounded-lg border border-slate-700 bg-[#0d1526] py-2 pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="resourceMediaFilter" className="sr-only">
                Filter by media type
              </label>
              <select
                id="resourceMediaFilter"
                value={resourceMediaFilter}
                onChange={(e) => setResourceMediaFilter(e.target.value as ClaimType | 'all')}
                className="min-h-[42px] w-full rounded-lg border border-slate-700 bg-[#0d1526] px-3 py-2 text-sm text-slate-100 focus:border-sky-500"
              >
                <option value="all">All Media Types</option>
                <option value="text">Text &amp; Articles</option>
                <option value="image">Images &amp; Photos</option>
                <option value="video">Video Clips</option>
                <option value="audio">Audio &amp; Voice</option>
                <option value="url">URLs &amp; Domains</option>
              </select>
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="resourceCatFilter" className="sr-only">
                Filter by resource category
              </label>
              <select
                id="resourceCatFilter"
                value={resourceCategoryFilter}
                onChange={(e) => setResourceCategoryFilter(e.target.value)}
                className="min-h-[42px] w-full rounded-lg border border-slate-700 bg-[#0d1526] px-3 py-2 text-sm text-slate-100 focus:border-sky-500"
              >
                <option value="all">All Resource Categories</option>
                <option value="Fact-Check Registry">Fact-Check Registries</option>
                <option value="OSINT Tool">OSINT Forensic Tools</option>
                <option value="Provenance Standard">Provenance Standards</option>
                <option value="Academic Reference">Academic &amp; Newsroom Guides</option>
              </select>
            </div>
          </div>

          {/* Clean Dark Directory Rows */}
          <div className="mt-5 divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-[#111827]">
            {filteredResources.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                No verification resources match your current filters.
              </div>
            ) : (
              filteredResources.map((res, idx) => (
                <div
                  key={idx}
                  className="flex flex-col justify-between gap-3 px-5 py-4 transition-colors hover:bg-slate-800/40 sm:flex-row sm:items-center"
                >
                  <div className="max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-slate-400">
                      <span className="text-sky-400">{res.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{res.region}</span>
                      <span aria-hidden="true">·</span>
                      <span>Covers: {res.mediaTypes.join(', ')}</span>
                    </div>
                    <h4 className="mt-1 font-sans text-base font-semibold text-slate-100">
                      {res.name}
                    </h4>
                    <p className="mt-0.5 text-sm text-slate-300">{res.description}</p>
                  </div>

                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-[#0b1120] px-3.5 py-2 text-xs font-semibold text-slate-200 no-underline transition-colors duration-150 hover:border-sky-500 hover:text-sky-300"
                  >
                    <span>Open Resource</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              ))
            )}
          </div>
        </section>
      </RevealOnScroll>
    </div>
  );
};
