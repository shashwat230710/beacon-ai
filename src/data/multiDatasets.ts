export interface BenchmarkDatasetInfo {
  id: string;
  name: string;
  origin: string;
  sampleCount: number;
  description: string;
  focusDomain: string;
  metrics: {
    accuracy: number;
    precision: number;
    recall: number;
    f1Score: number;
    aucRoc: number;
  };
  confusionMatrix: {
    tp: number; // True Positive (Fake detected as Fake)
    fp: number; // False Positive (Real flagged as Fake)
    tn: number; // True Negative (Real detected as Real)
    fn: number; // False Negative (Fake missed as Real)
  };
  sampleClaims: {
    claim: string;
    label: 'Fake' | 'Real';
    source: string;
    explanation: string;
  }[];
}

export const BENCHMARK_DATASETS: BenchmarkDatasetInfo[] = [
  {
    id: "isot",
    name: "ISOT Fake News Corpus",
    origin: "University of Victoria / Reuters Baseline",
    sampleCount: 44898,
    description: "Standard academic benchmark collecting real Reuters news wire reporting alongside fabricated political disinformation from flagged alternative outlets.",
    focusDomain: "General News & Geopolitics",
    metrics: {
      accuracy: 0.948,
      precision: 0.939,
      recall: 0.956,
      f1Score: 0.947,
      aucRoc: 0.978,
    },
    confusionMatrix: {
      tp: 21450,
      fp: 1390,
      tn: 21100,
      fn: 958,
    },
    sampleClaims: [
      {
        claim: "WASHINGTON (Reuters) - The U.S. Federal Reserve held benchmark interest rates steady on Wednesday, noting in its post-meeting statement that labor market indicators have remained resilient amid decelerating inflation trends.",
        label: "Real",
        source: "Reuters Financial Wire",
        explanation: "Features verified dateline attribution, neutral journalistic voice, specific economic context, and lack of sensational markers.",
      },
      {
        claim: "BREAKING: Secret documents uncovered showing high-level officials plotted to deliberately collapse the national energy grid! Share this before government censors wipe it from the internet!",
        label: "Fake",
        source: "Alternative Viral Blog",
        explanation: "Contains emotional urgency markers ('Share before censors wipe'), alarmist verbs, lack of primary sourcing, and extreme uncorroborated conspiracy allegations.",
      }
    ]
  },
  {
    id: "liar",
    name: "LIAR Benchmark",
    origin: "UCSB / PolitiFact Fact-Check Archive",
    sampleCount: 12836,
    description: "Curated dataset of 12.8K human-labeled political statements graded across six truthfulness tiers (True, Mostly True, Half True, Barely True, False, Pants on Fire).",
    focusDomain: "Political Statements & Campaign Claims",
    metrics: {
      accuracy: 0.814,
      precision: 0.798,
      recall: 0.832,
      f1Score: 0.815,
      aucRoc: 0.884,
    },
    confusionMatrix: {
      tp: 5340,
      fp: 1350,
      tn: 5110,
      fn: 1036,
    },
    sampleClaims: [
      {
        claim: "State Department auditors released their annual compliance review confirming that 94% of bilateral aid disbursements fulfilled statutory oversight requirements during fiscal year 2024.",
        label: "Real",
        source: "Government Oversight Report",
        explanation: "Precise numerical metric, verifiable governmental body, objective non-polemic phrasing.",
      },
      {
        claim: "My opponent literally admitted yesterday that he wants to ban all small family businesses in our state and destroy our local economy overnight!",
        label: "Fake",
        source: "Campaign Rally Speech",
        explanation: "Uses hyperbole ('literally admitted', 'destroy overnight') and misrepresents nuanced policy debates as extreme absolutes.",
      }
    ]
  },
  {
    id: "coaid",
    name: "CoAID & Healthcare Misinformation",
    origin: "Academic Health Fact-Checking Consortium",
    sampleCount: 9240,
    description: "Multidisciplinary corpus collecting verified peer-reviewed scientific facts against viral health hoaxes, pseudo-scientific cures, and medication conspiracies.",
    focusDomain: "Health, Medicine & Epidemiology",
    metrics: {
      accuracy: 0.921,
      precision: 0.915,
      recall: 0.928,
      f1Score: 0.921,
      aucRoc: 0.962,
    },
    confusionMatrix: {
      tp: 4290,
      fp: 398,
      tn: 4220,
      fn: 332,
    },
    sampleClaims: [
      {
        claim: "A peer-reviewed clinical trial published in the New England Journal of Medicine demonstrated a 34% reduction in hospitalization rates among patients treated within 48 hours of symptom onset.",
        label: "Real",
        source: "Peer-Reviewed Medical Journal",
        explanation: "Cites specific indexed medical journal, exact methodology window, and standard clinical percentage endpoints.",
      },
      {
        claim: "A doctor who wishes to remain anonymous revealed that drinking concentrated boiling lemon water with baking soda destroys all viruses instantly and big pharma has kept this secret for decades!",
        label: "Fake",
        source: "Viral Messaging Group",
        explanation: "Classic vague-authority trope ('anonymous doctor'), biological implausibility ('destroys all viruses instantly'), and medical conspiracy framing.",
      }
    ]
  },
  {
    id: "clickbait",
    name: "Webis Clickbait & Sensationalism",
    origin: "Bauhaus-Universität Weimar Corpus",
    sampleCount: 38517,
    description: "Dataset dedicated to detecting curiosity gaps, exaggerated emotional triggers, and manipulative headline architectures designed to drive unearned clicks.",
    focusDomain: "Media Literacy & Headline Forensics",
    metrics: {
      accuracy: 0.962,
      precision: 0.958,
      recall: 0.965,
      f1Score: 0.961,
      aucRoc: 0.989,
    },
    confusionMatrix: {
      tp: 18560,
      fp: 810,
      tn: 18490,
      fn: 657,
    },
    sampleClaims: [
      {
        claim: "Municipal Transit Authority announced a 15-minute delay on the northern subway corridor due to scheduled signal maintenance at Central Station.",
        label: "Real",
        source: "Public Transit Authority Dispatch",
        explanation: "Direct informational service announcement with zero suspense or manipulative hook.",
      },
      {
        claim: "You won't BELIEVE what this famous Hollywood celebrity just confessed! What happened next left millions of fans completely speechless and in tears!",
        label: "Fake",
        source: "Tabloid Aggregator",
        explanation: "Curiosity gap ('won't believe', 'what happened next'), ALL-CAPS emphasis, emotional over-inflation ('millions in tears').",
      }
    ]
  }
];

export interface MultiSignalBreakdown {
  lexicalScore: number;       // 0-100 (Stylistic sensationalism & urgency)
  attributionScore: number;   // 0-100 (Credibility of sources / citations)
  syntacticScore: number;     // 0-100 (Punctuation, caps, sentence structure)
  facticityScore: number;     // 0-100 (Consistency with verified reference corpus)
  compositeConfidence: number;// 0-100
}
