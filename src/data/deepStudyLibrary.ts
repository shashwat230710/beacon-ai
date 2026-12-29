import { ClaimType, DeepStudyReport, VerdictLabel, VerificationResourceLink } from '../types';

export interface MediaStudyGuide {
  id: ClaimType;
  title: string;
  subtitle: string;
  overview: string;
  keyTakeaway: string;
  fakeSignals: Array<{ signal: string; explanation: string }>;
  realSignals: Array<{ signal: string; explanation: string }>;
  caseStudy: {
    title: string;
    category: string;
    scenario: string;
    howToVerify: string;
    outcome: string;
  };
  verificationSteps: Array<{ id: string; step: string; detail: string }>;
  recommendedTools: VerificationResourceLink[];
}

export interface ForensicQuizCase {
  id: string;
  mediaType: ClaimType;
  headline: string;
  excerpt: string;
  metadataHint: string;
  correctVerdict: VerdictLabel;
  explanation: string;
  signalsToNotice: string[];
}

export const OSINT_RESOURCE_DIRECTORY: Array<
  VerificationResourceLink & { mediaTypes: ClaimType[]; region: string }
> = [
  {
    name: 'Google Fact Check Explorer',
    category: 'Fact-Check Registry',
    description: 'Search ClaimReview-indexed fact checks published by accredited global newsrooms and IFCN signatories.',
    url: 'https://toolbox.google.com/factcheck/explorer',
    mediaTypes: ['text', 'url', 'video', 'image'],
    region: 'Global',
  },
  {
    name: 'Reuters Fact Check',
    category: 'Fact-Check Registry',
    description: 'Primary wire verification desk debunking viral claims, altered visuals, and misleading social posts.',
    url: 'https://www.reuters.com/fact-check/',
    mediaTypes: ['text', 'image', 'video', 'url'],
    region: 'Global',
  },
  {
    name: 'AFP Fact Check',
    category: 'Fact-Check Registry',
    description: 'Multilingual digital investigation network specializing in visual verification and viral video context.',
    url: 'https://factcheck.afp.com/',
    mediaTypes: ['text', 'image', 'video', 'audio'],
    region: 'Global',
  },
  {
    name: 'AP Fact Check',
    category: 'Fact-Check Registry',
    description: 'Associated Press accountability desk verifying political claims, economic data, and breaking media.',
    url: 'https://apnews.com/hub/ap-fact-check',
    mediaTypes: ['text', 'url', 'video'],
    region: 'Global',
  },
  {
    name: 'Snopes',
    category: 'Fact-Check Registry',
    description: 'Long-running independent archive investigating urban legends, viral hoaxes, and manipulated media.',
    url: 'https://www.snopes.com/',
    mediaTypes: ['text', 'image', 'url'],
    region: 'US / Global',
  },
  {
    name: 'PolitiFact',
    category: 'Fact-Check Registry',
    description: 'Nonpartisan verification desk grading public statements across a six-tier truthfulness rubric (LIAR corpus source).',
    url: 'https://www.politifact.com/',
    mediaTypes: ['text', 'video', 'audio'],
    region: 'US',
  },
  {
    name: 'Full Fact',
    category: 'Fact-Check Registry',
    description: 'UK independent fact-checking charity publishing methodology guides and automated claim monitoring research.',
    url: 'https://fullfact.org/',
    mediaTypes: ['text', 'url'],
    region: 'UK / Global',
  },
  {
    name: 'FotoForensics (ELA Lab)',
    category: 'OSINT Tool',
    description: 'Reference online workstation for Error Level Analysis, JPEG quantization tables, and EXIF inspection.',
    url: 'https://fotoforensics.com/',
    mediaTypes: ['image'],
    region: 'Open Tool',
  },
  {
    name: 'C2PA Content Credentials Verify',
    category: 'Provenance Standard',
    description: 'Cryptographic provenance inspector checking camera signatures and AI generation disclosures embedded via C2PA.',
    url: 'https://contentcredentials.org/verify',
    mediaTypes: ['image', 'video', 'audio'],
    region: 'Open Standard',
  },
  {
    name: 'InVID & WeVerify Verification Plugin',
    category: 'OSINT Tool',
    description: 'Journalist toolkit for video keyframe extraction, reverse thumbnail search, metadata analysis, and deepfake checks.',
    url: 'https://www.invid-project.eu/tools-and-services/invid-verification-plugin/',
    mediaTypes: ['video', 'image'],
    region: 'EU / Open Tool',
  },
  {
    name: 'TinEye Reverse Image Search',
    category: 'OSINT Tool',
    description: 'Traces the earliest indexed appearance of an image to expose old photos recycled in new breaking-news hoaxes.',
    url: 'https://tineye.com/',
    mediaTypes: ['image', 'video'],
    region: 'Open Tool',
  },
  {
    name: 'Internet Archive Wayback Machine',
    category: 'OSINT Tool',
    description: 'Inspect historical snapshots of websites, deleted headlines, domain ownership shifts, and stealth edits.',
    url: 'https://web.archive.org/',
    mediaTypes: ['url', 'text'],
    region: 'Global Archive',
  },
  {
    name: 'Bellingcat Online Investigation Toolkit',
    category: 'OSINT Tool',
    description: 'Comprehensive open-source intelligence directory for geolocation, chronolocation, satellite imagery, and verification.',
    url: 'https://bellingcat.gitbook.io/toolkit',
    mediaTypes: ['image', 'video', 'url', 'audio'],
    region: 'Open Research',
  },
  {
    name: 'Poynter IFCN Code of Principles',
    category: 'Provenance Standard',
    description: 'International Fact-Checking Network registry verifying nonpartisanship, source transparency, and corrections policies.',
    url: 'https://ifcncodeofprinciples.poynter.org/',
    mediaTypes: ['text', 'url'],
    region: 'International',
  },
  {
    name: 'WHOIS / ICANN Domain Lookup',
    category: 'OSINT Tool',
    description: 'Verify domain registration dates, registrar jurisdictions, and newly registered impersonation domains.',
    url: 'https://lookup.icann.org/',
    mediaTypes: ['url'],
    region: 'Global Registry',
  },
  {
    name: 'Alt News',
    category: 'Fact-Check Registry',
    description: 'IFCN-accredited Indian fact-checking newsroom debunking viral WhatsApp forwards, Hindi/Marathi claims, and manipulated media.',
    url: 'https://www.altnews.in/',
    mediaTypes: ['text', 'image', 'video', 'url'],
    region: 'India / Multilingual',
  },
  {
    name: 'BOOM Fact Check',
    category: 'Fact-Check Registry',
    description: 'Independent digital journalism desk verifying viral forwards, financial scams, and AI deepfakes in English, Hindi, and regional languages.',
    url: 'https://www.boomlive.in/fact-check',
    mediaTypes: ['text', 'image', 'video', 'audio', 'url'],
    region: 'India / Global',
  },
  {
    name: 'Google Lens Reverse Image Search',
    category: 'OSINT Tool',
    description: 'Visual similarity search to trace recycled photos, screenshots, and video keyframes back to their original upload.',
    url: 'https://lens.google.com/',
    mediaTypes: ['image', 'video'],
    region: 'Open Tool',
  },
  {
    name: 'Information Futures Lab Verification Handbook',
    category: 'Academic Reference',
    description: 'Peer-reviewed newsroom curriculum covering lateral reading, eyewitness media verification, and synthetic audio audits.',
    url: 'https://datajournalism.com/read/handbook/verification-3',
    mediaTypes: ['text', 'image', 'video', 'audio', 'url'],
    region: 'Academic',
  },
];

export const MEDIA_STUDY_GUIDES: Record<ClaimType, MediaStudyGuide> = {
  text: {
    id: 'text',
    title: 'Text, Headlines & Articles',
    subtitle: 'Linguistic stylometrics, attribution auditing, and propaganda taxonomy',
    overview:
      'Fabricated articles and deceptive social posts rarely fail on grammar alone. They rely on predictable rhetorical structures: curiosity gaps, emotional urgency, unnamed "insiders," and absolutist phrasing designed to bypass deliberate reading.',
    keyTakeaway:
      'Never judge credibility by tone alone — combine stylistic diagnostics with lateral reading across at least two independent primary wire services.',
    fakeSignals: [
      {
        signal: 'Vague or Unverifiable Authority',
        explanation: 'Appeals to "anonymous doctors," "leaked insider memos," or "studies show" without naming an author, journal, or docket.',
      },
      {
        signal: 'Viral Urgency & Suppression Framing',
        explanation: 'Phrases like "share before it is deleted" or "they do not want you to see this" exploit fear of censorship to trigger uncritical sharing.',
      },
      {
        signal: 'Absolutist Quantifiers & Hyperbole',
        explanation: 'Unhedged claims ("100% cure," "destroys overnight," "everyone knows") contrast sharply with empirical journalism and scientific reporting.',
      },
      {
        signal: 'Typographical & Punctuation Escalation',
        explanation: 'Clustered exclamation marks, ALL-CAPS trigger words, and abnormally short punchy sentences engineered for social feeds.',
      },
    ],
    realSignals: [
      {
        signal: 'Named Institutional & Primary Attribution',
        explanation: 'Cites specific agencies, peer-reviewed journals, docket numbers, or named spokespeople speaking on the record.',
      },
      {
        signal: 'Calibrated Epistemic Hedging',
        explanation: 'Uses precise qualifiers ("preliminary findings," "estimated," "within 48 hours") that reflect the actual certainty of evidence.',
      },
      {
        signal: 'Verifiable Temporal & Geographic Anchors',
        explanation: 'Provides datelines, publication dates, sample sizes, and links to public filings or official portals.',
      },
      {
        signal: 'Balanced Lexical Entropy',
        explanation: 'Demonstrates varied vocabulary and steady sentence rhythm without repetitive emotional trigger loops.',
      },
    ],
    caseStudy: {
      title: 'The "Preprint Distortion" Health Hoax',
      category: 'Health & Science Disinformation',
      scenario:
        'A viral blog takes an unreviewed in-vitro laboratory note showing a spice extract slowed cells in a petri dish and rewrites it as "Anonymous doctors reveal household kitchen spice cures disease in 24 hours."',
      howToVerify:
        'Search the exact study title or researcher name on PubMed or Google Scholar, check whether the result was human clinical data or cell-culture only, and cross-check Reuters or AFP Fact Check.',
      outcome:
        'Distinguishing between preliminary laboratory observations and clinical human outcomes exposes over 70% of viral health misinformation.',
    },
    verificationSteps: [
      {
        id: 'text-1',
        step: 'Practice Lateral Reading',
        detail: 'Open a new tab and search the publisher name plus "fact check" or "reliability" rather than reading only the article\'s About page.',
      },
      {
        id: 'text-2',
        step: 'Trace the Primary Source',
        detail: 'Follow every quote or statistic back to its original filing, academic paper, or wire dispatch. If links loop only to other blogs, treat as unverified.',
      },
      {
        id: 'text-3',
        step: 'Check Publication Date & Context',
        detail: 'Confirm whether an older routine announcement is being repackaged as urgent breaking news.',
      },
      {
        id: 'text-4',
        step: 'Cross-Check Accredited Wire Services',
        detail: 'Major breaking events are corroborated independently by AP, Reuters, AFP, or local public records within minutes.',
      },
    ],
    recommendedTools: OSINT_RESOURCE_DIRECTORY.filter((r) => r.mediaTypes.includes('text')).slice(0, 5),
  },

  image: {
    id: 'image',
    title: 'Photographs & Visual Media',
    subtitle: 'Error Level Analysis (ELA), PRNU sensor noise, chromatic dispersion, and provenance',
    overview:
      'Visual misinformation falls into three primary classes: out-of-context recycled photos ("cheapfakes"), spliced or edited composites, and fully synthetic AI-generated imagery. Pixel forensics and provenance checks work together to distinguish them.',
    keyTakeaway:
      'Most viral fake photos are authentic old pictures given a false caption. Always run reverse image search BEFORE assuming an image was Photoshopped.',
    fakeSignals: [
      {
        signal: 'Localized ELA Compression Hotspots',
        explanation: 'Pasted text, altered signs, or spliced subjects undergo fewer JPEG save cycles than the original background, glowing brighter in Error Level Analysis.',
      },
      {
        signal: 'Sensor Noise (PRNU) Mismatch',
        explanation: 'Every physical camera sensor leaves a faint, uniform high-frequency noise pattern. Spliced regions or AI inpainting disrupt this noise uniformity.',
      },
      {
        signal: 'Chromatic Aberration & Shadow Conflict',
        explanation: 'Real lenses create predictable red/blue color fringing near high-contrast edges and physically consistent shadow angles across the scene.',
      },
      {
        signal: 'Stripped EXIF or Synthetic Generator Tags',
        explanation: 'Presence of editing software markers (Photoshop, GIMP) or AI metadata (Midjourney, Stable Diffusion, ComfyUI) flags post-capture modification.',
      },
    ],
    realSignals: [
      {
        signal: 'Uniform Compression Error Floor',
        explanation: 'Unedited single-generation photographs show consistent ELA intensity across edges of similar contrast throughout the frame.',
      },
      {
        signal: 'Cryptographic Content Credentials (C2PA)',
        explanation: 'Modern press cameras and newsrooms increasingly attach tamper-evident C2PA manifests verifying capture hardware and edit history.',
      },
      {
        signal: 'Consistent Weather, Shadows & Signage',
        explanation: 'Sun elevation, architectural landmarks, vehicle plates, and historical weather archives align with the claimed time and location.',
      },
      {
        signal: 'Earliest Reverse-Search Match Fits Timeline',
        explanation: 'TinEye or Google Lens confirms no earlier indexed copies existed prior to the claimed event date.',
      },
    ],
    caseStudy: {
      title: 'Recycled Storm & Disaster Photography',
      category: 'Out-of-Context Visual Misinformation',
      scenario:
        'Hours after a regional hurricane makes landfall, a dramatic flooded airport photograph gains 100,000 shares. Pixel forensics shows clean compression — because the photo is real, but taken six years earlier in a different country.',
      howToVerify:
        'Upload the image to TinEye sorted by "Oldest," inspect background airline tail logos and road signs, and verify local weather radar for that timestamp.',
      outcome:
        'Reverse-chronological provenance search catches recycled imagery that purely pixel-based deepfake detectors would classify as authentic.',
    },
    verificationSteps: [
      {
        id: 'img-1',
        step: 'Run Reverse Image Search (Oldest First)',
        detail: 'Check TinEye and Google Lens to verify whether the image appeared online months or years before the claimed event.',
      },
      {
        id: 'img-2',
        step: 'Inspect ELA Heatmap & Noise Uniformity',
        detail: 'Compare suspicious objects, faces, or overlaid text against background edges of equivalent contrast in the ELA overlay.',
      },
      {
        id: 'img-3',
        step: 'Audit Metadata & C2PA Credentials',
        detail: 'Check whether EXIF camera headers survive (note: social platforms strip EXIF automatically) or verify cryptographic C2PA provenance.',
      },
      {
        id: 'img-4',
        step: 'Verify Physical & Environmental Clues',
        detail: 'Examine shadow directions, reflections in water/glass, fine typography on signs, and anatomical consistency on hands and backgrounds.',
      },
    ],
    recommendedTools: OSINT_RESOURCE_DIRECTORY.filter((r) => r.mediaTypes.includes('image')).slice(0, 5),
  },

  video: {
    id: 'video',
    title: 'Video Clips & Deepfakes',
    subtitle: 'Temporal keyframe forensics, inter-frame consistency, and context verification',
    overview:
      'Manipulated video spans two very different threats: "cheapfakes" (selectively trimmed clips, slowed speech, or misattributed footage from video games and past conflicts) and neural deepfakes (face swaps, lip-sync edits, and generative video).',
    keyTakeaway:
      'Deconstruct any suspicious video into static keyframes: reverse-search the frames for origin, and inspect temporal transitions for splices or synthetic flicker.',
    fakeSignals: [
      {
        signal: 'Inter-Frame Histogram & Luminance Spikes',
        explanation: 'Abrupt color-distribution jumps or compression resets between adjacent frames expose covert jump-cuts or inserted footage.',
      },
      {
        signal: 'Localized Sharpness & Boundary Blur',
        explanation: 'Face-swap and lip-sync pipelines often blend a lower-resolution neural mask onto a sharper background, creating telltale jaw, ear, or hairline softness.',
      },
      {
        signal: 'Audio-Visual Desynchronization',
        explanation: 'Slight millisecond lag between plosive consonants ("p", "b", "m") and lip closure, or room acoustics that do not match the visual environment.',
      },
      {
        signal: 'Missing Full-Context Preceding Seconds',
        explanation: 'Short 8–15 second clips that begin mid-sentence frequently invert the speaker\'s real meaning when compared to the full broadcast.',
      },
    ],
    realSignals: [
      {
        signal: 'Continuous Ambient Motion & Lighting',
        explanation: 'Consistent reflections in eyes/glasses, natural micro-expressions, and unbroken background activity (traffic, shadows, crowd movement).',
      },
      {
        signal: 'Corroborated Multi-Angle Broadcast Footage',
        explanation: 'Major public statements and events are captured by multiple cameras; locating the full C-SPAN, Reuters, or original livestream confirms context.',
      },
      {
        signal: 'Stable Compression & Frame Sharpness Profile',
        explanation: 'Uniform noise grain and consistent encoding quality across both foreground subjects and static backgrounds.',
      },
    ],
    caseStudy: {
      title: 'Selectively Trimmed Speech & Video-Game Conflict Footage',
      category: 'Cheapfake & Misattributed Video',
      scenario:
        'A 12-second clip appears to show an official endorsing an extreme policy, while another viral clip presents dark night-vision video game footage (Arma 3) as live military action.',
      howToVerify:
        'Use InVID/WeVerify to extract keyframes, reverse-search the thumbnails, locate the full unedited transcript, and check physics/HUD artifacts in low-light clips.',
      outcome:
        'Extracting 6–8 keyframes and tracing the full source video debunks the majority of viral video misinformation within minutes.',
    },
    verificationSteps: [
      {
        id: 'vid-1',
        step: 'Extract & Reverse-Search Keyframes',
        detail: 'Capture distinct static frames (landmarks, chyrons, faces) and search them via TinEye or InVID to find the earliest upload.',
      },
      {
        id: 'vid-2',
        step: 'Locate the Full Unedited Recording',
        detail: 'Search the speaker\'s exact 5-word quote in quotation marks to find the full press conference or official transcript.',
      },
      {
        id: 'vid-3',
        step: 'Inspect Temporal Anomalies & Face Boundaries',
        detail: 'Scrub slowly through flagged keyframes looking for jawline warping, blinking irregularities, or unnatural lighting shifts.',
      },
      {
        id: 'vid-4',
        step: 'Chronolocate & Geolocate the Scene',
        detail: 'Match weather reports, sun shadows, street signs, and background audio against the claimed date and city.',
      },
    ],
    recommendedTools: OSINT_RESOURCE_DIRECTORY.filter((r) => r.mediaTypes.includes('video')).slice(0, 5),
  },

  audio: {
    id: 'audio',
    title: 'Audio, Voice Notes & AI Clones',
    subtitle: 'Spectral flatness, silence-floor auditing, splice discontinuities, and acoustic provenance',
    overview:
      'Modern neural text-to-speech (TTS) and voice cloning models can synthesize convincing public-figure audio from just seconds of reference speech. Forensic waveform and spectral analysis helps surface artifacts invisible to casual listening.',
    keyTakeaway:
      'Listen closely to the silence between words: authentic field recordings have continuous ambient room tone, whereas synthetic or spliced clips often drop to unnatural digital flatness.',
    fakeSignals: [
      {
        signal: 'Hyper-Uniform Digital Silence Floor',
        explanation: 'AI voice generators and clumsily edited clips often exhibit near-zero noise floors between syllables, lacking authentic room ambiance or natural breath intake.',
      },
      {
        signal: 'Abrupt Spectral & RMS Splice Jumps',
        explanation: 'Concatenating words from different recordings produces sudden discontinuities in background hiss, reverberation, and zero-crossing rate.',
      },
      {
        signal: 'High-Frequency Spectral Smoothness / Metallic Artifacts',
        explanation: 'Neural vocoders often smear frequencies above 6–8 kHz or introduce subtle phase-buzzing on sibilant sounds ("s", "sh", "t").',
      },
      {
        signal: 'Unverified Single-Channel Leakage',
        explanation: '"Leaked" audio circulating exclusively via anonymous messaging forwards without any corroborating witness or institutional confirmation.',
      },
    ],
    realSignals: [
      {
        signal: 'Consistent Ambient Room Tone & Breath Cadence',
        explanation: 'Natural human speech includes irregular micro-pauses, organic inhalations, and uninterrupted background room acoustics.',
      },
      {
        signal: 'Rich Harmonic Roll-Off & Natural Dynamic Range',
        explanation: 'Authentic microphone captures preserve smooth high-frequency vocal harmonics without vocoder banding or abrupt amplitude gating.',
      },
      {
        signal: 'Corroborating Video or Official Transcript',
        explanation: 'Authentic public remarks are backed by press pool recordings, meeting minutes, or on-the-record confirmations.',
      },
    ],
    caseStudy: {
      title: 'Election-Eve Synthetic "Leaked Call" Audio',
      category: 'Neural Voice Cloning Disinformation',
      scenario:
        'A 45-second audio recording purporting to capture a candidate making a scandalous private remark goes viral on messaging apps hours before polls open.',
      howToVerify:
        'Inspect the waveform silence floor for artificial zero-amplitude gaps, check high-frequency vocoder artifacts, trace the earliest posting account, and check official statements from both campaigns and IFCN desks.',
      outcome:
        'Acoustic splice analysis combined with provenance tracing rapidly flags synthetic voice clones designed to exploit breaking-news deadlines.',
    },
    verificationSteps: [
      {
        id: 'aud-1',
        step: 'Audit the Ambient Noise Floor',
        detail: 'Listen on headphones during pauses between sentences — sudden drops to dead digital silence indicate editing or TTS synthesis.',
      },
      {
        id: 'aud-2',
        step: 'Inspect Splice Points & Breathing Patterns',
        detail: 'Check flagged waveform discontinuities for abrupt changes in room echo, pitch contour, or missing physiological breaths.',
      },
      {
        id: 'aud-3',
        step: 'Analyze the Spoken Transcript Separately',
        detail: 'Paste or transcribe the audio claim into Text Analysis to check for viral manipulation scripts or impossible factual details.',
      },
      {
        id: 'aud-4',
        step: 'Trace Chain of Custody',
        detail: 'Identify who first published the recording, how they claim to have obtained it, and whether any accredited newsroom verified the raw file.',
      },
    ],
    recommendedTools: OSINT_RESOURCE_DIRECTORY.filter((r) => r.mediaTypes.includes('audio')).slice(0, 5),
  },

  url: {
    id: 'url',
    title: 'Websites, Domains & URLs',
    subtitle: 'Typosquatting detection, domain pedigree, pink-slime networks, and archival audits',
    overview:
      'Disinformation operators routinely register lookalike domains ("typosquatting") that mimic trusted newspapers or health agencies, or deploy automated networks of partisan "local news" portals designed to launder false narratives.',
    keyTakeaway:
      'Read the domain from right to left (before the first single slash). Attackers hide deceptive subdomains in front of cheap disposable top-level domains.',
    fakeSignals: [
      {
        signal: 'Typosquatting & Lookalike Impersonation',
        explanation: 'Domains like "reuters-breaking.xyz" or "bbc-news-alert.info" mimic respected mastheads while belonging to unrelated anonymous registrants.',
      },
      {
        signal: 'Subdomain Spoofing & High-Risk TLDs',
        explanation: 'URLs such as "nytimes.com.verify-feed.top" put a famous brand in the subdomain while the real registered host is "verify-feed.top".',
      },
      {
        signal: 'Recently Registered Domain & Missing Masthead',
        explanation: 'Legitimate publications list named editors, physical newsroom addresses, corrections policies, and multi-year Wayback Machine histories.',
      },
      {
        signal: 'Sensational URL Slug Architecture',
        explanation: 'Slugs stuffed with clickbait triggers ("shocking-leaked-truth-deleted") engineered for social preview cards.',
      },
    ],
    realSignals: [
      {
        signal: 'Established Domain History in Wayback Machine',
        explanation: 'Multi-year continuous archival snapshots showing consistent journalistic standards and transparent ownership.',
      },
      {
        signal: 'Transparent Editorial Masthead & Corrections Policy',
        explanation: 'Publicly listed journalists, editorial board accountability, and clear separation between news reporting and opinion.',
      },
      {
        signal: 'HTTPS & Institutional Registry Alignment',
        explanation: 'Official public health, academic, and government portals operate on verified .gov, .edu, .int, or long-standing accredited media domains.',
      },
    ],
    caseStudy: {
      title: 'Doppelganger Impersonation Domains',
      category: 'Domain Spoofing & Cloned Layouts',
      scenario:
        'A disinformation campaign clones the exact visual CSS and masthead of a European newspaper on a lookalike domain (changing `.com` to `.ltd` or `.info`) to publish a single fabricated breaking story.',
      howToVerify:
        'Inspect the exact root domain in the address bar, check domain creation date via ICANN WHOIS lookup, and search the article headline directly on the authentic publication\'s official homepage.',
      outcome:
        'Reading the root domain and checking registration age exposes cloned news sites in under 30 seconds.',
    },
    verificationSteps: [
      {
        id: 'url-1',
        step: 'Isolate the True Root Domain',
        detail: 'Check the exact string immediately before the first single "/" — ignore reassuring brand names placed in subdomains or URL paths.',
      },
      {
        id: 'url-2',
        step: 'Inspect Registration Age via ICANN WHOIS',
        detail: 'Check when the domain was registered; breaking-news sites created days or weeks ago warrant heightened skepticism.',
      },
      {
        id: 'url-3',
        step: 'Check Historical Snapshots on Wayback Machine',
        detail: 'Verify whether the site has a real editorial archive or recently pivoted from an expired parked domain.',
      },
      {
        id: 'url-4',
        step: 'Audit Masthead, Bylines & Corrections Policy',
        detail: 'Confirm that listed authors have verifiable external reporting portfolios and that the outlet publishes corrections.',
      },
    ],
    recommendedTools: OSINT_RESOURCE_DIRECTORY.filter((r) => r.mediaTypes.includes('url')).slice(0, 5),
  },
};

export const FORENSIC_QUIZ_CASES: ForensicQuizCase[] = [
  {
    id: 'quiz-1',
    mediaType: 'text',
    headline: 'Viral Messaging Forward on Municipal Water',
    excerpt:
      '"URGENT!! A senior engineer who must remain anonymous just leaked internal memos proving city tap water will be shut off for 14 days starting Friday! Media is hiding this — forward to every family group BEFORE IT IS DELETED!"',
    metadataHint: 'Source: Forwarded many times on encrypted chat · No linked municipal notice',
    correctVerdict: 'Claim contradicted',
    explanation:
      'Combines four high-confidence manipulation markers: vague anonymous authority, fear-based urgency, censorship conspiracy framing, and explicit circulation pressure with zero link to any municipal utility notice.',
    signalsToNotice: ['Vague Authority ("anonymous senior engineer")', 'Urgency / Suppression ("BEFORE IT IS DELETED")', 'Zero primary utility citation'],
  },
  {
    id: 'quiz-2',
    mediaType: 'text',
    headline: 'Quarterly Economic Wire Dispatch',
    excerpt:
      '"FRANKFURT (Reuters) — Euro zone inflation eased to 2.4% year-on-year in November according to preliminary Eurostat estimates published Tuesday, matching median forecasts in a survey of 38 economists."',
    metadataHint: 'Source: Accredited wire format · Specific statistical agency & survey count',
    correctVerdict: 'Claim supported',
    explanation:
      'Exhibits standard wire-service attribution (named statistical agency Eurostat, concrete dateline, calibrated "preliminary estimates" hedging, and verifiable quantitative baseline).',
    signalsToNotice: ['Named institutional source (Eurostat)', 'Calibrated hedging ("preliminary estimates")', 'Verifiable numerical specificity'],
  },
  {
    id: 'quiz-3',
    mediaType: 'image',
    headline: 'Breaking Weather Photo on Social Feed',
    excerpt:
      'A dramatic photograph of a submerged subway station goes viral during a coastal storm. ELA compression looks completely uniform, shadows are physically consistent, and EXIF is stripped — but TinEye returns an identical match from 2016 in another city.',
    metadataHint: 'ELA Score: 18% (Uniform) · Reverse Image Match: Indexed Oct 2016',
    correctVerdict: 'Claim contradicted',
    explanation:
      'This is a classic "cheapfake" (out-of-context recycled photograph). The pixels themselves are real, which is why ELA is low, yet the claim is contradicted because reverse image search proves the photo depicts a 2016 flood.',
    signalsToNotice: ['Authentic pixels do not guarantee a true caption', 'Reverse image search overrides clean ELA', 'Check earliest indexed date'],
  },
  {
    id: 'quiz-4',
    mediaType: 'image',
    headline: 'AI Graphic Carrying Content Credentials',
    excerpt:
      'A viral infographic image includes a C2PA manifest naming OpenAI gpt-image-1 and trainedAlgorithmicMedia in its assertions.',
    metadataHint: 'C2PA Assertion: trainedAlgorithmicMedia · Issuer: OpenAI gpt-image-1',
    correctVerdict: 'Likely AI-generated',
    explanation:
      'Honest Content Credentials (C2PA) do not make an image authentic — you must inspect what the manifest declares about origin. Here it explicitly discloses AI generation.',
    signalsToNotice: ['Inspect C2PA origin assertion', 'Honest AI credentials mean Likely AI-generated', 'Still check whether any text claim is true separately'],
  },
  {
    id: 'quiz-5',
    mediaType: 'audio',
    headline: 'Purported "Leaked" Executive Voice Note',
    excerpt:
      'A 30-second audio clip claims to capture a bank CEO predicting imminent collapse. Waveform inspection shows dead digital silence (-96 dB) between every clause, no audible breath intakes, and metallic smoothing above 7 kHz.',
    metadataHint: 'Silence Floor Uniformity: 91% · High-Frequency Roll-off: Synthetic vocoder pattern',
    correctVerdict: 'Likely AI-generated',
    explanation:
      'Authentic covert phone recordings carry continuous room ambiance, microphone hiss, and irregular breathing. Uniform digital silence floors paired with upper-band vocoder smoothing strongly indicate neural TTS voice cloning.',
    signalsToNotice: ['Zero-noise digital silence gaps', 'Absence of physiological breathing', 'High-frequency vocoder smearing'],
  },
  {
    id: 'quiz-6',
    mediaType: 'image',
    headline: 'WhatsApp Forwarded Photo With Stripped Metadata',
    excerpt:
      'A forwarded photo has no EXIF camera header and no C2PA signature because WhatsApp strips metadata automatically on upload. No reverse-search match or watermark is found.',
    metadataHint: 'EXIF: Stripped by messaging app · C2PA: None · Reverse Search: No prior match',
    correctVerdict: 'Not enough evidence',
    explanation:
      'Missing metadata or a missing watermark proves nothing — never let it count toward "real" or "fake." Treat the image as Not enough evidence until corroborated by independent sources.',
    signalsToNotice: ['Messaging apps strip EXIF by default', 'Missing watermark never proves authenticity', 'Corroborate through independent reporting'],
  },
];

export function buildContextualDeepStudy(
  mediaType: ClaimType,
  verdict: VerdictLabel,
  context?: { queryText?: string; url?: string }
): DeepStudyReport {
  const guide = MEDIA_STUDY_GUIDES[mediaType];

  const verdictHeadlineMap: Record<VerdictLabel, string> = {
    'Origin confirmed': `Signed capture credentials were verified for this ${mediaType} — still verify any caption or claim separately.`,
    'Likely AI-generated': `Synthetic origin credentials or strong manipulation signals were detected in this ${mediaType} — check provenance and context before sharing.`,
    'Claim contradicted': `High-risk scam patterns or independent sources dispute this ${mediaType} claim — pause and verify through official channels.`,
    'Claim supported': `Independent reliable sources align with this ${mediaType} claim — review the cited references below.`,
    'Not enough evidence': `Available signals for this ${mediaType} are weak, incomplete, or unproven — run Live Evidence Claim Check or Reverse Image Search.`,
  };

  const resources: VerificationResourceLink[] = guide.recommendedTools.map((tool) => ({ ...tool }));

  if ((mediaType === 'text' || mediaType === 'url') && context?.queryText) {
    const snippet = context.queryText.replace(/\s+/g, ' ').trim().slice(0, 110);
    if (snippet.length > 12) {
      resources.unshift({
        name: 'Search This Claim on Google Fact Check Explorer',
        category: 'Fact-Check Registry',
        description: 'Run an immediate live lookup of this excerpt across IFCN-accredited fact-checking databases.',
        url: `https://toolbox.google.com/factcheck/explorer/search/${encodeURIComponent(snippet)}`,
      });
    }
  }

  if (mediaType === 'url' && context?.url) {
    const cleanUrl = context.url.startsWith('http') ? context.url : `https://${context.url}`;
    resources.unshift({
      name: 'Inspect Domain History on Wayback Machine',
      category: 'OSINT Tool',
      description: 'Check historical snapshots and verify whether this URL belongs to an established publication.',
      url: `https://web.archive.org/web/*/${encodeURIComponent(cleanUrl)}`,
    });
  }

  return {
    media_type: mediaType,
    headline_takeaway: verdictHeadlineMap[verdict],
    forensic_mechanism: guide.overview,
    common_deception_vectors: guide.fakeSignals.map((s) => `${s.signal}: ${s.explanation}`),
    authenticity_markers: guide.realSignals.map((s) => `${s.signal}: ${s.explanation}`),
    verification_checklist: guide.verificationSteps,
    resources: resources.slice(0, 6),
  };
}
