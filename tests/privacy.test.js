import { describe, expect, it } from 'vitest';
import { loadAnalytics } from '../src/analytics.js';
import { privacyLines } from '../src/privacy.js';
import { CONFIG } from '../src/config.js';

function fakeDocument() {
  const added = [];
  return {
    added,
    createElement: () => ({ attributes: {}, setAttribute(k, v) { this.attributes[k] = v; } }),
    body: { append: (el) => added.push(el) },
  };
}

describe('analytics beacon', () => {
  it('is off in the shipped config', () => expect(CONFIG.analyticsToken).toBe(''));
  it.each(['', '  ', undefined, 'a"b', '<x>'])('adds nothing for %j', (token) => {
    const doc = fakeDocument();
    expect(loadAnalytics(token, doc)).toBe(false);
    expect(doc.added).toHaveLength(0);
  });
  it('adds the Cloudflare beacon with the token', () => {
    const doc = fakeDocument();
    expect(loadAnalytics('abc123', doc)).toBe(true);
    expect(doc.added[0]).toMatchObject({
      defer: true,
      src: 'https://static.cloudflareinsights.com/beacon.min.js',
      attributes: { 'data-cf-beacon': '{"token":"abc123"}' },
    });
  });
});

describe('privacy lines', () => {
  it('state the camera, search and voice facts, and mention measurement only when it is on', () => {
    const off = privacyLines('');
    expect(off).toHaveLength(3);
    expect(off[0]).toContain('送信も保存もしません');
    expect(off.join('')).not.toContain('Cloudflare');
    expect(privacyLines('abc123').join('')).toContain('Cloudflare Web Analytics');
  });
});
