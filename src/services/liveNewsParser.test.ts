import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLiveNewsDigest,
  decodeHtmlEntities,
  parseRssFeedXml,
} from './liveNewsParser';
import { extractApiErrorMessage } from './apiError';

test('decodeHtmlEntities strips CDATA, double-encoded HTML tags, and smart quotes cleanly', () => {
  const raw =
    '<![CDATA[&lt;ol&gt;&lt;li&gt;&lt;a href="https://example.com"&gt;Central bank &amp; officials say &#8220;rates remain steady&#8221;.&lt;/a&gt;&lt;/li&gt;&lt;/ol&gt;]]>';
  assert.equal(decodeHtmlEntities(raw), 'Central bank & officials say "rates remain steady".');
});

test('parseRssFeedXml parses RSS items, strips Google News suffix, and removes HTML list descriptions', () => {
  const sampleXml = `
    <rss version="2.0"><channel>
      <item>
        <title>Central bank holds benchmark interest rate steady - Reuters</title>
        <link>https://news.google.com/rss/articles/CBMiTest</link>
        <pubDate>Tue, 15 Dec 2026 17:15:00 GMT</pubDate>
        <description>&lt;ol&gt;&lt;li&gt;&lt;a href="https://news.google.com/rss/articles/1"&gt;Central bank holds benchmark interest rate steady&lt;/a&gt;&lt;/li&gt;&lt;/ol&gt;</description>
        <source>Reuters</source>
      </item>
      <item>
        <title>Short</title>
        <link>not-a-url</link>
      </item>
    </channel></rss>
  `;

  const parsed = parseRssFeedXml(sampleXml, 'Global Headlines', 'Global Wire', 5);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].title, 'Central bank holds benchmark interest rate steady');
  assert.equal(parsed[0].source, 'Reuters');
  assert.equal(parsed[0].summary.includes('<ol>'), false);
  assert.equal(parsed[0].summary.includes('href='), false);
});

test('buildLiveNewsDigest deduplicates, sorts newest first, and calibrates accredited wire headlines cleanly', () => {
  const items = buildLiveNewsDigest([
    {
      title: 'World leaders meet in Brussels for quarterly trade talks',
      summary: 'World leaders meet in Brussels for quarterly trade talks',
      link: 'https://news.google.com/rss/articles/CBMiReutersSample',
      pubDate: '2026-12-15T12:00:00.000Z',
      source: 'Reuters',
      source_category: 'Global Wire',
    },
    {
      title: 'World leaders meet in Brussels for quarterly trade talks',
      summary: 'Duplicate headline should be removed.',
      link: 'https://www.bbc.co.uk/news/world-dup',
      pubDate: '2026-12-15T11:00:00.000Z',
      source: 'BBC World',
      source_category: 'Global Wire',
    },
    {
      title: 'SHOCKING viral rumor exposed: anonymous insiders claim cure hidden!',
      summary: 'Share before it is deleted! Big pharma secretly conspired!',
      link: 'http://reuters.com.fake-alerts.xyz/secret-cure',
      pubDate: '2026-12-15T17:30:00.000Z',
      source: 'Unverified Post',
      source_category: 'World Desk',
    },
  ]);

  assert.equal(items.length, 2);
  assert.equal(items[0].source, 'Unverified Post'); // Newest first
  assert.equal(items[0].pre_scan_label, 'Claim contradicted');
  assert.equal(items[1].source, 'Reuters');
  assert.equal(items[1].domain_verified, true);
  assert.equal(items[1].pre_scan_label, 'Claim supported');
  assert.ok(items[1].pre_scan_risk_pct < items[0].pre_scan_risk_pct);
});

test('extractApiErrorMessage normalizes Vercel structured {code, message} objects into safe strings', () => {
  assert.equal(
    extractApiErrorMessage({ code: 'NOT_FOUND', message: 'The page could not be found.' }, 'Fallback'),
    'The page could not be found.'
  );
  assert.equal(
    extractApiErrorMessage({ error: { code: '500', message: 'Upstream timeout' } }, 'Fallback'),
    'Upstream timeout'
  );
  assert.equal(extractApiErrorMessage({ code: 'NOT_FOUND' }, 'Live wire unavailable'), 'Live wire unavailable (NOT_FOUND)');
  assert.equal(extractApiErrorMessage('Direct error text', 'Fallback'), 'Direct error text');
  assert.equal(extractApiErrorMessage(null, 'Fallback'), 'Fallback');
});
