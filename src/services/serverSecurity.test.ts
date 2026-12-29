import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractArticleFromHtml,
  hashCacheKey,
  isPrivateOrReservedIp,
  SlidingWindowRateLimiter,
  TimedCache,
  validateExternalUrlSyntax,
} from './serverSecurity';

test('SSRF guard rejects loopback, RFC1918 private, link-local metadata, and IPv6 local addresses', () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedIp('172.16.0.1'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.1'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true); // Cloud metadata
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('fe80::1'), true);
  assert.equal(isPrivateOrReservedIp('8.8.8.8'), false);
  assert.equal(isPrivateOrReservedIp('93.184.216.34'), false);
});

test('URL syntax validator rejects non-HTTP schemes, credentials, and localhost', () => {
  assert.equal(validateExternalUrlSyntax('file:///etc/passwd').ok, false);
  assert.equal(validateExternalUrlSyntax('http://localhost:3000/api').ok, false);
  assert.equal(validateExternalUrlSyntax('http://169.254.169.254/latest/meta-data/').ok, false);
  assert.equal(validateExternalUrlSyntax('https://user:pass@example.com/news').ok, false);
  assert.equal(validateExternalUrlSyntax('https://www.reuters.com/world/').ok, true);
});

test('HTML article extractor strips script/style noise and extracts title & paragraphs safely', () => {
  const html = `
    <html>
      <head>
        <title>Regional Water Audit Released — Press Desk</title>
        <meta property="og:description" content="Quarterly municipal monitoring tests confirmed compliance." />
        <script>alert('xss')</script>
      </head>
      <body>
        <article>
          <p>Municipal water regulators released the quarterly inspection audit on Tuesday covering fourteen monitoring stations across the river basin.</p>
          <p>Independent chemists verified that mineral levels remained well within statutory guidelines for the third consecutive quarter.</p>
        </article>
      </body>
    </html>
  `;
  const extracted = extractArticleFromHtml(html, 'example.org');
  assert.equal(extracted.title, 'Regional Water Audit Released — Press Desk');
  assert.ok(extracted.excerpt.includes('fourteen monitoring stations'));
  assert.equal(extracted.excerpt.includes('alert('), false);
  assert.ok(extracted.word_count >= 20);
});

test('SlidingWindowRateLimiter enforces per-IP caps and TimedCache caches SHA-256 keys', () => {
  const limiter = new SlidingWindowRateLimiter(2, 60_000);
  assert.equal(limiter.check('203.0.113.10').allowed, true);
  assert.equal(limiter.check('203.0.113.10').allowed, true);
  assert.equal(limiter.check('203.0.113.10').allowed, false);
  assert.equal(limiter.check('203.0.113.11').allowed, true);

  const key = hashCacheKey(['verify', 'hello world']);
  assert.equal(key.length, 64);

  const cache = new TimedCache<string>(5_000, 10);
  cache.set(key, 'cached-value');
  assert.equal(cache.get(key), 'cached-value');
});
