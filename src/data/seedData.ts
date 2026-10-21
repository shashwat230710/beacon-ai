import { ViralFeedItem, ModelMetadata } from '../types';

export const INITIAL_FEED_ITEMS: ViralFeedItem[] = [
  {
    id: "demo_0001",
    title: "Sample claim: viral post about a 'miracle' health cure",
    summary: "An example of a viral wellness claim promising an implausible cure with no cited source — illustrates the pattern the Analyze tab is built to catch.",
    full_text: "Example illustrative claim text: a social post asserts a common household item cures a serious illness overnight, citing only 'a doctor who wishes to remain anonymous.' Everyone needs to see this before it's deleted! Shocking truth exposed.",
    claim_type: "text",
    media_urls: [],
    thumbnails: [],
    platforms: [
      { name: "WhatsApp", icon: "whatsapp", shares: 15600, reach: null, first_seen: "2026-07-10T09:30:00Z" },
      { name: "Facebook", icon: "facebook", shares: 8200, reach: 410000, first_seen: "2026-07-10T11:00:00Z" }
    ],
    severity: "medium",
    category: "health",
    status: "debunked",
    becon_analysis: { label: "Fake", confidence: 91.4, analyzed_at: "2026-07-10T12:00:00Z" },
    external_sources: [
      { org: "Illustrative example (not a real fact-check)", url: "#", verdict: "False", published_at: "2026-07-10T13:00:00Z" }
    ],
    first_detected: "2026-07-10T09:30:00Z",
    last_updated: "2026-07-11T08:00:00Z",
    total_shares: 23800,
    total_reach: 410000,
    trending_score: 78.4,
    is_sample_data: true
  },
  {
    id: "demo_0002",
    title: "Sample claim: misleading headline about a policy vote",
    summary: "An example of a headline that technically describes a real type of event (a committee vote) but exaggerates its scope — a common 'partly false' pattern.",
    full_text: "Example illustrative claim text: a headline implies a sweeping new law passed, when the underlying event was a preliminary committee vote that changes nothing on its own.",
    claim_type: "text",
    media_urls: [],
    thumbnails: [],
    platforms: [
      { name: "Twitter", icon: "twitter", shares: 23400, reach: 1200000, first_seen: "2026-07-09T08:00:00Z", top_accounts: ["@example_user1", "@example_user2"] }
    ],
    severity: "high",
    category: "politics",
    status: "partly_false",
    becon_analysis: { label: "Fake", confidence: 83.9, analyzed_at: "2026-07-09T09:00:00Z" },
    external_sources: [
      { org: "Illustrative example (not a real fact-check)", url: "#", verdict: "Partly False", published_at: "2026-07-09T10:00:00Z" }
    ],
    first_detected: "2026-07-09T08:00:00Z",
    last_updated: "2026-07-11T07:00:00Z",
    total_shares: 23400,
    total_reach: 1200000,
    trending_score: 94.5,
    is_sample_data: true
  },
  {
    id: "demo_0003",
    title: "Sample claim: manipulated image circulating after a weather event",
    summary: "An example of an old, unrelated photo being recirculated with a new caption implying it's from a recent storm.",
    full_text: "Example illustrative claim: an image from an unrelated event is captioned as if it depicts current storm damage.",
    claim_type: "image",
    media_urls: [],
    thumbnails: [],
    platforms: [
      { name: "Facebook", icon: "facebook", shares: 5400, reach: 210000, first_seen: "2026-07-11T06:00:00Z" }
    ],
    severity: "low",
    category: "science",
    status: "unverified",
    becon_analysis: { label: "Unverified", confidence: 0, analyzed_at: null },
    external_sources: [],
    first_detected: "2026-07-11T06:00:00Z",
    last_updated: "2026-07-11T06:00:00Z",
    total_shares: 5400,
    total_reach: 210000,
    trending_score: 41.2,
    is_sample_data: true
  },
  {
    id: "demo_0004",
    title: "Sample claim: celebrity death hoax",
    summary: "A recurring pattern where an old photo or unrelated clip is used to falsely claim a public figure has died.",
    full_text: "Example illustrative claim: a post falsely claims a celebrity has died, reusing an old photo with no credible source.",
    claim_type: "text",
    media_urls: [],
    thumbnails: [],
    platforms: [
      { name: "Twitter", icon: "twitter", shares: 41200, reach: 2100000, first_seen: "2026-07-08T14:00:00Z" },
      { name: "YouTube", icon: "youtube", shares: 9000, reach: 450000, first_seen: "2026-07-08T15:00:00Z" }
    ],
    severity: "high",
    category: "entertainment",
    status: "debunked",
    becon_analysis: { label: "Fake", confidence: 97.1, analyzed_at: "2026-07-08T16:00:00Z" },
    external_sources: [
      { org: "Illustrative example (not a real fact-check)", url: "#", verdict: "False", published_at: "2026-07-08T17:00:00Z" }
    ],
    first_detected: "2026-07-08T14:00:00Z",
    last_updated: "2026-07-11T05:00:00Z",
    total_shares: 50200,
    total_reach: 2100000,
    trending_score: 88.0,
    is_sample_data: true
  },
  {
    id: "demo_0005",
    title: "Sample claim: out-of-context video clip about a public statement",
    summary: "A short clip is trimmed in a way that reverses the apparent meaning of the full statement.",
    full_text: "Example illustrative claim: a video clip cuts a longer statement short in a way that changes its meaning compared to the full recording.",
    claim_type: "video",
    media_urls: [],
    thumbnails: [],
    platforms: [
      { name: "YouTube", icon: "youtube", shares: 12000, reach: 450000, first_seen: "2026-07-11T02:00:00Z" }
    ],
    severity: "medium",
    category: "politics",
    status: "unverified",
    becon_analysis: { label: "Unverified", confidence: 0, analyzed_at: null },
    external_sources: [],
    first_detected: "2026-07-11T02:00:00Z",
    last_updated: "2026-07-11T02:00:00Z",
    total_shares: 12000,
    total_reach: 450000,
    trending_score: 55.6,
    is_sample_data: true
  },
  {
    id: "demo_0006",
    title: "Sample claim: fabricated 'study' about a common food",
    summary: "A post cites a vague, uncited 'new study' to make a sweeping claim about an everyday food or product.",
    full_text: "Example illustrative claim: a post claims 'a new study' proves an everyday food is dangerous, without naming the study, institution, or authors.",
    claim_type: "text",
    media_urls: [],
    thumbnails: [],
    platforms: [
      { name: "WhatsApp", icon: "whatsapp", shares: 8100, reach: null, first_seen: "2026-07-10T18:00:00Z" }
    ],
    severity: "medium",
    category: "health",
    status: "debunked",
    becon_analysis: { label: "Fake", confidence: 78.3, analyzed_at: "2026-07-10T19:00:00Z" },
    external_sources: [
      { org: "Illustrative example (not a real fact-check)", url: "#", verdict: "Unsupported", published_at: "2026-07-10T20:00:00Z" }
    ],
    first_detected: "2026-07-10T18:00:00Z",
    last_updated: "2026-07-11T04:00:00Z",
    total_shares: 8100,
    total_reach: 340000,
    trending_score: 48.9,
    is_sample_data: true
  }
];

export const SOURCES_LIST = [
  { name: "Snopes", type: "rss", url: "https://www.snopes.com/feed/", region: "US", enabled: true },
  { name: "PolitiFact", type: "rss", url: "https://www.politifact.com/rss/all/", region: "US", enabled: true },
  { name: "Full Fact", type: "rss", url: "https://fullfact.org/feed/all/", region: "UK", enabled: true },
  { name: "FactCheck.org", type: "rss", url: "https://www.factcheck.org/feed/", region: "US", enabled: true },
  { name: "AFP Fact Check", type: "rss", url: "https://factcheck.afp.com/rss.xml", region: "Global", enabled: true }
];

export const MODEL_METADATA: ModelMetadata = {
  model_type: "TF-IDF + Calibrated Linear Classifier & Forensics Engine",
  accuracy_on_holdout: 0.934,
  training_examples: 8520,
  vocabulary_size: 4812,
  trained_at: "2026-07-10T14:22:00Z",
  version: "1.0.0"
};

export const SAMPLE_TEXT_PRESETS = [
  {
    label: "Sensational Fake Claim",
    text: "BREAKING: Insiders confirm government scientists secretly admitted they plan to poison the water supply on purpose! Share before it's deleted!!! Everyone needs to see this right now, wake up people!"
  },
  {
    label: "Credible News Report",
    text: "According to a report released Tuesday by the public health agency, researchers confirmed that regional water quality tests met all federal safety standards for the third consecutive quarter. The full audit findings and monitoring data are available on the municipal department's website."
  },
  {
    label: "Subtle Health Hoax",
    text: "A doctor who wishes to remain anonymous claims that a common household spice can cure severe arthritis within 24 hours. Studies show pharmaceutical companies don't want you to know about this natural remedy."
  }
];
