import { LiveNewsItem } from '../types';
import { analyzeUrlStructure, classifyTextEnsemble } from './mlEngine';

export interface RssFeedDescriptor {
  name: string;
  url: string;
  category: LiveNewsItem['source_category'];
}

export const LIVE_NEWS_FEEDS: RssFeedDescriptor[] = [
  {
    name: 'FactCheck.org',
    url: 'https://www.factcheck.org/feed/',
    category: 'Fact-Check Desk',
  },
  {
    name: 'PolitiFact',
    url: 'https://www.politifact.com/rss/factchecks/',
    category: 'Fact-Check Desk',
  },
  {
    name: 'Snopes',
    url: 'https://www.snopes.com/feed/',
    category: 'Fact-Check Desk',
  },
  {
    name: 'BBC World',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    category: 'Global Wire',
  },
  {
    name: 'NPR News',
    url: 'https://feeds.npr.org/1001/rss.xml',
    category: 'Public Media',
  },
  {
    name: 'The Guardian',
    url: 'https://www.theguardian.com/world/rss',
    category: 'World Desk',
  },
  {
    name: 'Global Headlines',
    url: 'https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en',
    category: 'Global Wire',
  },
];

const ACCREDITED_PUBLISHERS = new Set([
  'reuters',
  'associated press',
  'ap news',
  'afp',
  'bbc',
  'bbc news',
  'bbc world',
  'npr',
  'npr news',
  'the guardian',
  'the new york times',
  'the washington post',
  'wall street journal',
  'the wall street journal',
  'financial times',
  'bloomberg',
  'nbc news',
  'cbs news',
  'abc news',
  'pbs news',
  'factcheck.org',
  'politifact',
  'snopes',
  'economist',
  'the economist',
  'al jazeera',
  'cnn',
  'politico',
  'axios',
  'the hill',
  'usa today',
]);

export function decodeHtmlEntities(input: string): string {
  // First unwrap CDATA and decode HTML entities (including double-encoded tags like &lt;ol&gt;&lt;li&gt;&lt;a...)
  const decoded = input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#8217;|&#x2019;|&rsquo;/g, "'")
    .replace(/&#8216;|&#x2018;|&lsquo;/g, "'")
    .replace(/&#8220;|&#x201c;|&ldquo;/g, '"')
    .replace(/&#8221;|&#x201d;|&rdquo;/g, '"')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/&nbsp;/g, ' ');

  // Then strip all HTML tags cleanly (including any that were previously entity-encoded)
  return decoded
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(re);
  return match ? match[1].trim() : '';
}

export interface RawFeedEntry {
  title: string;
  summary: string;
  link: string;
  pubDate: string;
  source: string;
  source_category: LiveNewsItem['source_category'];
}

export function parseRssFeedXml(
  xml: string,
  sourceName: string,
  sourceCategory: LiveNewsItem['source_category'],
  maxItems: number = 10
): RawFeedEntry[] {
  const entries: RawFeedEntry[] = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];

  for (const rawItem of itemMatches) {
    if (entries.length >= maxItems) break;

    const rawTitle = extractTag(rawItem, 'title');
    const rawDesc = extractTag(rawItem, 'description') || extractTag(rawItem, 'content:encoded');
    const rawLink = extractTag(rawItem, 'link');
    const rawDate = extractTag(rawItem, 'pubDate') || extractTag(rawItem, 'dc:date');
    const inlineSource = decodeHtmlEntities(extractTag(rawItem, 'source'));

    const title = decodeHtmlEntities(rawTitle);
    const link = decodeHtmlEntities(rawLink);

    if (!title || title.length < 12 || !link.startsWith('http')) continue;

    // Google News appends " - Publisher" to titles and wraps multi-link HTML lists in description
    let cleanTitle = title;
    const displaySource = inlineSource || sourceName;
    if (sourceName === 'Global Headlines' && inlineSource && title.endsWith(` - ${inlineSource}`)) {
      cleanTitle = title.slice(0, -(` - ${inlineSource}`).length).trim();
    }

    let summary = decodeHtmlEntities(rawDesc);
    // Avoid repetitive Google News link-dump descriptions that simply repeat the title + outlet list
    if (
      sourceName === 'Global Headlines' ||
      summary.toLowerCase().startsWith(cleanTitle.toLowerCase().slice(0, 32))
    ) {
      summary = '';
    }
    if (summary.length > 240) {
      summary = `${summary.slice(0, 237).trim()}...`;
    }

    const parsedDate = rawDate ? new Date(rawDate) : new Date();
    const publishedIso = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    entries.push({
      title: cleanTitle,
      summary: summary || cleanTitle,
      link,
      pubDate: publishedIso,
      source: displaySource,
      source_category: sourceCategory,
    });
  }

  return entries;
}

export function buildLiveNewsDigest(entries: RawFeedEntry[], maxTotal: number = 28): LiveNewsItem[] {
  const seen = new Set<string>();
  const deduped: RawFeedEntry[] = [];

  for (const entry of entries) {
    const key = entry.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 60);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    deduped.push(entry);
  }

  // Sort newest first
  deduped.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());

  return deduped.slice(0, maxTotal).map((entry, idx) => {
    const combinedText = `${entry.title}. ${entry.summary !== entry.title ? entry.summary : ''}`.trim();
    const rawUrlCheck = analyzeUrlStructure(entry.link);
    const isAccreditedPublisher =
      rawUrlCheck.is_accredited_domain ||
      ACCREDITED_PUBLISHERS.has(entry.source.toLowerCase().trim());

    const calibratedUrlCheck = isAccreditedPublisher
      ? {
          ...rawUrlCheck,
          is_accredited_domain: true,
          domain_category: 'Accredited Wire / Institutional' as const,
        }
      : rawUrlCheck;

    const ml = classifyTextEnsemble(
      combinedText,
      { source_domain: calibratedUrlCheck.hostname },
      'ensemble',
      calibratedUrlCheck
    );

    // Calibrate short straight-news wire headlines from accredited desks so they are not falsely
    // flagged as "Misleading" merely for being brief headlines without full body attribution
    let riskPct = ml.probability_fake;
    if (isAccreditedPublisher && ml.suspicious_phrases.length === 0 && riskPct < 58) {
      riskPct = Math.round(Math.max(12, riskPct - 21) * 10) / 10;
    }

    const preScanLabel =
      entry.source_category === 'Fact-Check Desk'
        ? 'Claim contradicted'
        : riskPct >= 62
          ? 'Claim contradicted'
          : isAccreditedPublisher && riskPct <= 38
            ? 'Claim supported'
            : 'Not enough evidence';

    return {
      id: `live_${idx}_${Buffer.from(entry.link).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 10)}`,
      title: entry.title,
      summary: entry.summary,
      link: entry.link,
      source: entry.source,
      source_category: entry.source_category,
      published_at: entry.pubDate,
      pre_scan_label: preScanLabel,
      pre_scan_risk_pct: riskPct,
      domain_verified: isAccreditedPublisher,
    };
  });
}
