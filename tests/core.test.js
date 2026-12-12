import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseSDF } from '../src/sdf.js';
import { matchCatalog, exactMatch, normalizeName, searchExternal, parseCID } from '../src/catalog.js';
import { BLURBS } from '../src/blurbs.js';
import { NOTES } from '../src/notes.js';
import { OneEuroFilter, pinchState } from '../src/hands.js';
const catalog = JSON.parse(readFileSync(new URL('../public/data/index.json', import.meta.url)));
const load = (id) =>
  parseSDF(readFileSync(new URL(`../public/data/${id}.sdf`, import.meta.url), 'utf8'));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
describe('SDF', () => {
  it('caffeine has 24 atoms and 25 bonds', () => {
    const m = load('caffeine');
    expect(m.atoms).toHaveLength(24);
    expect(m.bonds).toHaveLength(25);
  });
  it('fullerene has 60 atoms, 90 bonds, 30 double bonds', () => {
    const m = load('fullerene');
    expect(m.atoms).toHaveLength(60);
    expect(m.bonds).toHaveLength(90);
    expect(m.bonds.filter((b) => b.order === 2)).toHaveLength(30);
  });
  it('all 62 structures and blurbs are present', () => {
    expect(catalog).toHaveLength(62);
    expect(new Set(catalog.map((c) => c.id)).size).toBe(62);
    for (const c of catalog) {
      expect(load(c.id).atoms.length).toBeGreaterThan(0);
      expect(BLURBS[c.id]).toBeTruthy();
      expect(NOTES[c.id]).toHaveLength(2);
    }
  });
  it('rejects unsupported, truncated and corrupt records', () => {
    expect(() => parseSDF('bad')).toThrow();
    const source = readFileSync(new URL('../public/data/caffeine.sdf', import.meta.url), 'utf8');
    expect(() => parseSDF(source.replace('V2000', 'V3000'))).toThrow();
    expect(() => parseSDF(source.split('\n').slice(0, 6).join('\n'))).toThrow();
  });
});
describe('names', () => {
  it.each([
    ['かふぇいん', 'caffeine'],
    ['カフェイン', 'caffeine'],
    ['caffeine', 'caffeine'],
    ['ＣＡＦＦＥＩＮＥ', 'caffeine'],
    ['ビタミンc', 'vitamin-c'],
    ['タミフル', 'oseltamivir'],
    ['アスコルビン酸', 'vitamin-c'],
    ['アルコール', 'ethanol'],
    ['ぶどう糖', 'glucose'],
  ])('%s resolves to %s', (q, id) => {
    expect(matchCatalog(catalog, q)[0]?.id).toBe(id);
    expect(exactMatch(catalog, q)?.id).toBe(id);
  });
  it('normalizes kana, long vowels and spaces', () => {
    expect(normalizeName('えた のーる')).toBe(normalizeName('エタノル'));
    expect(matchCatalog(catalog, 'フェイン')[0].id).toBe('caffeine');
  });
  it('does not match unrelated input', () => expect(matchCatalog(catalog, 'zzzz')).toEqual([]));
});
describe('高校化学 group', () => {
  const group = catalog.filter((c) => c.set === '高校化学');
  it('has 22 molecules, none of them among the first 40', () => {
    expect(group).toHaveLength(22);
    expect(catalog.slice(0, 40).some((c) => c.set)).toBe(false);
    expect(new Set(catalog.map((c) => c.cid)).size).toBe(62);
  });
  it('is found by its group name and by common names', () => {
    expect(matchCatalog(catalog, '高校化学')).toHaveLength(22);
    expect(matchCatalog(catalog, 'エタン')[0].id).toBe('ethane');
    expect(matchCatalog(catalog, 'メタン')[0].id).toBe('methane');
    expect(matchCatalog(catalog, 'アセトン')[0].id).toBe('acetone');
    expect(matchCatalog(catalog, '蟻酸')[0].id).toBe('formic-acid');
  });
  it.each([['maleic-acid', 1], ['fumaric-acid', -1]])('checks C-C=C-C geometry for %s', (id, sign) => {
    const m = load(id);
    const carbons = m.atoms.map((a, i) => (a.el === 'C' ? i : -1)).filter((i) => i >= 0);
    const double = m.bonds.find((b) => b.order === 2 && carbons.includes(b.a) && carbons.includes(b.b));
    const next = (from, other) =>
      m.bonds
        .filter((b) => b.a === from || b.b === from)
        .map((b) => (b.a === from ? b.b : b.a))
        .find((i) => i !== other && m.atoms[i].el === 'C');
    const [p, q] = [next(double.a, double.b), next(double.b, double.a)].map((i) => m.atoms[i]);
    // Project both substituents onto a plane perpendicular to the double bond.
    const a = m.atoms[double.a], b = m.atoms[double.b];
    const sub = (u, v) => [u.x - v.x, u.y - v.y, u.z - v.z];
    const dot = (u, v) => u.reduce((sum, x, i) => sum + x * v[i], 0);
    const axis = sub(b, a);
    const project = (v) => v.map((x, i) => x - axis[i] * dot(v, axis) / dot(axis, axis));
    const u = project(sub(p, a)), v = project(sub(q, b));
    expect(sign * dot(u, v) / (Math.hypot(...u) * Math.hypot(...v))).toBeGreaterThan(0.996);
    expect(exactMatch(catalog, id === 'fumaric-acid' ? 'フマル酸' : 'マレイン酸').id).toBe(id);
  });
});
describe('PubChem CID', () => {
  it.each([
    ['2519', 2519],
    ['CID 2519', 2519],
    ['cid:2519', 2519],
    ['cid-2519', 2519],
    ['ＣＩＤ２５１９', 2519],
    [' 2519 ', 2519],
    ['0', null],
    ['2519a', null],
    ['caffeine', null],
    ['', null],
  ])('%j -> %j', (q, cid) => expect(parseCID(q)).toBe(cid));
  it('fetches the record by CID without searching by name', async () => {
    const sdf = readFileSync(new URL('../public/data/water.sdf', import.meta.url), 'utf8');
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(sdf))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            PropertyTable: { Properties: [{ MolecularFormula: 'H2O', MolecularWeight: '18.015', IUPACName: 'oxidane' }] },
          }),
        ),
      );
    vi.stubGlobal('fetch', fetch);
    const found = await searchExternal('CID 962');
    expect(found).toMatchObject({ id: 'cid-962', cid: 962, formula: 'H2O', en: 'oxidane' });
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      expect.stringContaining('/compound/cid/962/SDF'),
      expect.stringContaining('/compound/cid/962/property/'),
    ]);
    expect(await searchExternal('cid:962')).toBe(found);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('reports a CID without a 3D record as absent 3D', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })));
    await expect(searchExternal('999999998')).rejects.toMatchObject({ kind: 'structure' });
  });
});
describe('external failure paths', () => {
  it('reports offline', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    await expect(searchExternal('offline-test')).rejects.toMatchObject({ kind: 'network' });
  });
  it('reports absent 3D separately', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify({ IdentifierList: { CID: [1] } })))
        .mockResolvedValueOnce(new Response('', { status: 404 })),
    );
    await expect(searchExternal('salt-test')).rejects.toMatchObject({ kind: 'structure' });
  });
  it('reports no name match', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ search: [] }))));
    await expect(searchExternal('存在しない物質')).rejects.toMatchObject({ kind: 'missing' });
  });
  it('aborts at five seconds', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (url, { signal }) =>
          new Promise((resolve, reject) =>
            signal.addEventListener('abort', () =>
              reject(new DOMException('aborted', 'AbortError')),
            ),
          ),
      ),
    );
    const pending = expect(searchExternal('timeout-test')).rejects.toMatchObject({
      kind: 'network',
    });
    await vi.advanceTimersByTimeAsync(5000);
    await pending;
  });
});
describe('gesture stability', () => {
  it('uses hysteresis', () => {
    expect(pinchState(0.24, false)).toBe(true);
    expect(pinchState(0.3, false)).toBe(false);
    expect(pinchState(0.3, true)).toBe(true);
    expect(pinchState(0.36, true)).toBe(false);
  });
  it('starts the filter at the observed position', () => {
    const f = new OneEuroFilter();
    expect(f.filter(0.5, 0)).toBe(0.5);
    expect(f.filter(0.8, 50)).toBeGreaterThan(0.5);
    expect(f.value).toBeLessThan(0.8);
  });
});

describe('external success paths', () => {
  it('reuses the fetched structure for the same normalized name', async () => {
    const sdf = readFileSync(new URL('../public/data/water.sdf', import.meta.url), 'utf8');
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ IdentifierList: { CID: [962] } })))
      .mockResolvedValueOnce(new Response(sdf))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            PropertyTable: {
              Properties: [
                { MolecularFormula: 'H2O', MolecularWeight: '18.015', IUPACName: 'water' },
              ],
            },
          }),
        ),
      );
    vi.stubGlobal('fetch', fetch);
    const first = await searchExternal('unique-test-water');
    const second = await searchExternal('UNIQUE TEST WATER');
    expect(first.structure.atoms).toHaveLength(3);
    expect(second).toBe(first);
    expect(fetch).toHaveBeenCalledTimes(3);
  });
  it('follows a Japanese Wikidata result through its P662 CID', async () => {
    const sdf = readFileSync(new URL('../public/data/water.sdf', import.meta.url), 'utf8');
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ search: [{ id: 'Q1', label: '試験用の水' }] })),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            entities: { Q1: { claims: { P662: [{ mainsnak: { datavalue: { value: '962' } } }] } } },
          }),
        ),
      )
      .mockResolvedValueOnce(new Response(sdf))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            PropertyTable: {
              Properties: [
                { MolecularFormula: 'H2O', MolecularWeight: '18.015', IUPACName: 'water' },
              ],
            },
          }),
        ),
      );
    vi.stubGlobal('fetch', fetch);
    const item = await searchExternal('試験用の水');
    expect(item.cid).toBe('962');
    expect(fetch.mock.calls[0][0]).toContain('language=ja');
    expect(fetch.mock.calls[0][0]).toContain('origin=*');
  });
});
