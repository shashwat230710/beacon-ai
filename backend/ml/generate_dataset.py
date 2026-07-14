"""
generate_dataset.py
────────────────────
Builds the bundled demo dataset used to train Becon AI's text model.

IMPORTANT — HONESTY NOTE (read this before treating the model as more than a demo):
The original implementation plan assumes access to an 85,000-article corpus of
real, human-labeled news. That corpus isn't available in this environment (no
network access to dataset hosts, no file was supplied). Rather than fake the
model's competence, this script *synthesizes* a labeled dataset from templates
and vocabulary lists that encode well-documented linguistic markers of
misinformation (sensationalism, vague-authority appeals, urgency/fear language,
ALL-CAPS emphasis, excessive punctuation) versus measured, sourced, neutral
reporting style.

This gives you a real, working, end-to-end pipeline (the model genuinely
trains on this data and genuinely generalizes to the *style* signal it was
built to detect) — but it is a stylistic-pattern detector, not a fact-checker.
It will not know whether a claim is factually true; it estimates how much a
piece of text *reads like* known misinformation patterns. See README.md,
section "What's real vs. what's a stand-in", for the honest breakdown and for
how to swap in a real corpus (e.g. LIAR, FakeNewsNet, Kaggle Fake-and-real-news)
later — the training code in text_model_trainer.py does not need to change,
only this data-generation step gets replaced.
"""
import json
import os
import random

random.seed(42)

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "data", "raw")
OUT_PATH = os.path.join(OUT_DIR, "dataset.csv")

# ── Vocabulary banks ────────────────────────────────────────────────────────

TOPICS = {
    "politics": ["the government", "the senate", "the new policy", "the election commission",
                 "the president's office", "city council", "the parliament", "the ministry"],
    "health": ["a new vaccine", "the popular supplement", "hospitals nationwide", "the FDA",
               "a common painkiller", "the WHO", "a viral health trend", "the CDC"],
    "science": ["NASA", "a team of researchers", "the climate report", "a physics experiment",
                "the university study", "the space agency", "a new telescope", "the lab"],
    "technology": ["a leaked memo", "the tech company", "a new AI model", "the social platform",
                   "a software update", "the chip manufacturer", "an internal document", "the app"],
    "entertainment": ["the celebrity", "the award show", "the streaming service", "the film studio",
                       "the pop star", "the box office", "a viral clip", "the talk show"],
}

SENSATIONAL_OPENERS = [
    "BREAKING:", "SHOCKING:", "You won't believe what", "EXPOSED:", "URGENT:",
    "This will change everything:", "Leaked:", "The truth they don't want you to see:",
]

SENSATIONAL_VERBS = [
    "secretly plans to", "is hiding the fact that they", "was caught trying to",
    "has been quietly working to", "just admitted they", "is covering up how they",
]

SENSATIONAL_CLAIMS = [
    "ban a basic freedom overnight", "poison the water supply on purpose",
    "control your mind through screens", "erase the evidence before anyone notices",
    "fake the entire event for money", "silence anyone who asks questions",
    "collapse the economy deliberately", "release a dangerous product they know is unsafe",
]

VAGUE_AUTHORITY = [
    "Experts say", "Scientists agree", "Insiders confirm", "Sources close to the matter reveal",
    "A doctor who wishes to remain anonymous claims", "Many people are saying",
    "Anonymous officials state", "A viral post claims",
]

EMOTIONAL_TAGS = [
    "Share before it's deleted!!!", "Wake up, people!!!", "This is terrifying.",
    "Everyone needs to see this NOW.", "They don't want you to know this.",
    "Pass this along immediately.", "This changes EVERYTHING.",
]

REAL_OPENERS = [
    "According to a report released Tuesday,", "Officials confirmed on Wednesday that",
    "A study published in the journal found that", "In a statement to reporters,",
    "Data released by the agency shows", "The company said in a filing that",
    "Researchers reported this week that", "Local officials announced that",
]

REAL_VERBS = [
    "will review", "has approved", "plans to introduce", "reported a change in",
    "confirmed an update to", "is evaluating", "announced funding for", "completed an audit of",
]

REAL_CLAIMS = [
    "the proposed budget for next year", "safety guidelines for the new product",
    "the timeline for the infrastructure project", "quarterly earnings compared to last year",
    "the results of the clinical trial", "staffing levels at regional offices",
    "the environmental impact assessment", "updated guidance for the public",
]

REAL_ATTRIBUTIONS = [
    "The full report is available on the agency's website.",
    "Officials said further details would be released next month.",
    "The findings have been peer-reviewed and published openly.",
    "A spokesperson confirmed the figures in an email.",
    "The data was independently verified by a third party.",
    "The agency said it would provide an update at its next briefing.",
]

# ── Sober-toned hoax templates ──────────────────────────────────────────────
# The original SENSATIONAL_* templates above teach the model to associate
# "Fake" with crude tells (ALL CAPS, "BREAKING:", excessive "!!!"). That
# leaves a real blind spot: well-written misinformation that borrows the
# *style* of real reporting (calm, third-person, attributed) while making an
# implausible or unverifiable claim. These templates give the model some
# exposure to that pattern too — content-level implausibility markers
# (impossible physical claims, oddly-precise unverifiable statistics, urgent
# but vague "safety" advice) delivered in sober prose, so it isn't relying on
# tone alone. This is still a bag-of-words model, so it will only recognize
# vocabulary similar to what's here — it is NOT a general hoax detector.
SOBER_HOAX_OPENERS = [
    "NASA scientists announced that", "Researchers confirmed that",
    "Officials revealed that", "A new report states that",
    "Scientists at a leading institute announced that", "Health officials confirmed that",
]

SOBER_HOAX_CLAIMS = [
    "the Moon will glow a different color for an entire day due to a rare planetary alignment",
    "a common household item can reverse the aging process within weeks",
    "a newly discovered mineral in tap water extends human lifespan by decades",
    "an unusual solar event will temporarily shut down all electronics worldwide",
    "a rare atmospheric phenomenon will make the sky turn a different color for 24 hours",
    "a common food additive has been secretly altering human DNA for years",
    "a planetary alignment will measurably increase Earth's gravity for one day",
]

SOBER_HOAX_QUALIFIERS = [
    "The phenomenon reportedly happens only once every 10,000 years.",
    "The event will be visible from every country without any special equipment.",
    "Citizens are encouraged to take precautions, though experts have not specified exactly what those should be.",
    "The report does not name the researchers or institution involved.",
    "No peer-reviewed study has been published describing the mechanism.",
]


def make_sober_hoax_example(topic):
    opener = random.choice(SOBER_HOAX_OPENERS)
    claim = random.choice(SOBER_HOAX_CLAIMS)
    qualifier = random.choice(SOBER_HOAX_QUALIFIERS)
    qualifier2 = random.choice(SOBER_HOAX_QUALIFIERS)
    return f"{opener} {claim}. {qualifier} {qualifier2}"


def make_fake_example(topic):
    subject = random.choice(TOPICS[topic])
    opener = random.choice(SENSATIONAL_OPENERS)
    verb = random.choice(SENSATIONAL_VERBS)
    claim = random.choice(SENSATIONAL_CLAIMS)
    authority = random.choice(VAGUE_AUTHORITY)
    tag = random.choice(EMOTIONAL_TAGS)

    sentence_variants = [
        f"{opener} {subject} {verb} {claim}. {authority} this is happening right now. {tag}",
        f"{opener} {authority.lower()} that {subject} {verb} {claim}! {tag}",
        f"{authority} {subject} {verb} {claim}. {opener} {tag}",
    ]
    text = random.choice(sentence_variants)
    # Randomly inject extra caps/punctuation noise to strengthen the stylistic signal
    if random.random() < 0.5:
        text = text.replace(".", "!!!")
    return text


def make_real_example(topic):
    subject = random.choice(TOPICS[topic])
    opener = random.choice(REAL_OPENERS)
    verb = random.choice(REAL_VERBS)
    claim = random.choice(REAL_CLAIMS)
    attribution = random.choice(REAL_ATTRIBUTIONS)

    sentence_variants = [
        f"{opener} {subject} {verb} {claim}. {attribution}",
        f"{subject.capitalize()} {verb} {claim}, {opener.lower()} the change is under review. {attribution}",
        f"{opener} {subject} {verb} {claim}. Analysts noted the decision follows months of review. {attribution}",
    ]
    return random.choice(sentence_variants)


def generate(n_per_class_per_topic=40, n_sober_hoax_per_topic=15):
    rows = [("text", "label", "topic")]
    for topic in TOPICS:
        for _ in range(n_per_class_per_topic):
            rows.append((make_fake_example(topic), "fake", topic))
            rows.append((make_real_example(topic), "real", topic))
        for _ in range(n_sober_hoax_per_topic):
            rows.append((make_sober_hoax_example(topic), "fake", topic))
    random.shuffle(rows[1:])
    return rows


def write_csv(rows, path):
    import csv
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerows(rows)


if __name__ == "__main__":
    rows = generate(n_per_class_per_topic=60)
    write_csv(rows, OUT_PATH)
    print(f"Wrote {len(rows) - 1} labeled examples to {OUT_PATH}")