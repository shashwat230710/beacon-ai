import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';

/**
 * Pure SSRF & IP validation helpers, HTML article text extraction,
 * sliding-window per-IP rate limiter, and SHA-256 LRU cache.
 */

export function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 192 && b === 0) return true; // 192.0.0.0/24 & 192.0.2.0/24
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
  if (a >= 224) return true; // multicast & reserved
  return false;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  const v = net.isIP(normalized);
  if (v === 4) return isPrivateOrReservedIpv4(normalized);
  if (v === 6) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fe80:') || normalized.startsWith('fc') || normalized.startsWith('fd')) {
      return true;
    }
    if (normalized.startsWith('ff')) return true; // multicast
    // IPv4-mapped IPv6 (::ffff:127.0.0.1)
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice('::ffff:'.length);
      if (net.isIP(mapped) === 4) return isPrivateOrReservedIpv4(mapped);
      return true;
    }
    return false;
  }
  return true;
}

export function validateExternalUrlSyntax(rawUrl: string): { ok: true; url: URL } | { ok: false; reason: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) {
    return { ok: false, reason: 'Please provide a valid http or https URL.' };
  }
  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const withScheme = hasExplicitScheme ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return { ok: false, reason: 'Malformed URL syntax.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only http:// and https:// URLs are allowed.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'URLs containing embedded credentials are not allowed.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal' ||
    (!net.isIP(host) && !host.includes('.'))
  ) {
    return { ok: false, reason: 'Private, loopback, or internal hostnames cannot be fetched.' };
  }

  if (net.isIP(host) && isPrivateOrReservedIp(host)) {
    return { ok: false, reason: 'Private or reserved IP addresses cannot be fetched.' };
  }

  return { ok: true, url: parsed };
}

export async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  const syntax = validateExternalUrlSyntax(rawUrl);
  if (!syntax.ok) {
    throw new Error(syntax.reason);
  }
  const host = syntax.url.hostname;
  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Private or reserved IP addresses cannot be fetched.');
    }
    return syntax.url;
  }

  const records = await dns.lookup(host, { all: true, verbatim: true });
  if (!records.length) {
    throw new Error('Domain did not resolve to any IP address.');
  }
  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new Error('Target domain resolves to a restricted private or loopback network.');
    }
  }
  return syntax.url;
}

function decodeHtmlText(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractArticleFromHtml(html: string, fallbackHost: string): {
  title: string;
  author?: string;
  published?: string;
  excerpt: string;
  word_count: number;
} {
  const getMeta = (pattern: RegExp): string | undefined => {
    const m = html.match(pattern);
    return m && m[1] ? decodeHtmlText(m[1]) : undefined;
  };

  const ogTitle =
    getMeta(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
    getMeta(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  const titleTag = getMeta(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = (ogTitle || titleTag || `Article from ${fallbackHost}`).slice(0, 220);

  const author =
    getMeta(/<meta[^>]+name=["']author["'][^>]+content=["']([^"']+)["']/i) ||
    getMeta(/<meta[^>]+property=["']article:author["'][^>]+content=["']([^"']+)["']/i);

  const published =
    getMeta(/<meta[^>]+property=["']article:published_time["'][^>]+content=["']([^"']+)["']/i) ||
    getMeta(/<time[^>]+datetime=["']([^"']+)["']/i);

  // Strip scripts, styles, nav, footer, header, noscript, svg before collecting paragraphs
  const cleaned = html
    .replace(/<(script|style|noscript|svg|nav|footer|aside|form)[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  const articleMatch = cleaned.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  const scope = articleMatch ? articleMatch[1] : cleaned;

  const pMatches = scope.match(/<p\b[^>]*>([\s\S]*?)<\/p>/gi) || [];
  const paragraphs: string[] = [];
  for (const rawP of pMatches) {
    const text = decodeHtmlText(rawP.replace(/<[^>]+>/g, ' '));
    if (text.length >= 40) {
      paragraphs.push(text);
    }
    if (paragraphs.join('\n\n').length >= 3600) break;
  }

  let excerpt = paragraphs.join('\n\n').trim();
  if (excerpt.length < 80) {
    const metaDesc =
      getMeta(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
      getMeta(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
      '';
    const bodyText = decodeHtmlText(scope.replace(/<[^>]+>/g, ' ')).slice(0, 2200);
    excerpt = (metaDesc ? `${metaDesc}\n\n${bodyText}` : bodyText).trim();
  }

  const boundedExcerpt = excerpt.slice(0, 4000);
  const wordCount = boundedExcerpt ? boundedExcerpt.split(/\s+/).filter(Boolean).length : 0;

  return {
    title,
    author,
    published,
    excerpt: boundedExcerpt,
    word_count: wordCount,
  };
}

export function hashCacheKey(parts: string[]): string {
  return crypto.createHash('sha256').update(parts.join('\u0000')).digest('hex');
}

export class SlidingWindowRateLimiter {
  private hits = new Map<string, number[]>();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  check(ip: string, now = Date.now()): { allowed: boolean; remaining: number; retryAfterSec: number } {
    const key = ip || 'unknown';
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) || []).filter((ts) => ts > cutoff);

    if (recent.length >= this.maxRequests) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.hits.set(key, recent);
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    recent.push(now);
    this.hits.set(key, recent);

    // Prevent unbounded growth on long-running server
    if (this.hits.size > 2000) {
      for (const [k, arr] of this.hits.entries()) {
        if (arr.length === 0 || arr[arr.length - 1] <= cutoff) {
          this.hits.delete(k);
        }
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - recent.length),
      retryAfterSec: 0,
    };
  }
}

export class TimedCache<T> {
  private store = new Map<string, { value: T; expiresAt: number }>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;

  constructor(ttlMs: number, maxEntries = 250) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
  }

  get(key: string, now = Date.now()): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= now) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key: string, value: T, now = Date.now()): void {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }
    this.store.set(key, { value, expiresAt: now + this.ttlMs });
  }
}
