import { describe, expect, it } from 'vitest';
import { DEFAULTS, decodeState, encodeState } from './hash';

describe('share hash', () => {
  it('writes readable names', () => {
    expect(encodeState({ a: DEFAULTS, b: null })).toBe('start=5000&monthly=150&rate=4&years=10&compound=monthly&timing=end');
  });

  it('round-trips one scenario', () => {
    expect(decodeState('#' + encodeState({ a: DEFAULTS, b: null }))).toEqual({ a: DEFAULTS, b: null });
  });

  it('round-trips two scenarios', () => {
    const b = { ...DEFAULTS, rate: 6.5, years: 2.5, frequency: 'quarterly' as const, timing: 'start' as const };
    expect(decodeState(encodeState({ a: DEFAULTS, b }))).toEqual({ a: DEFAULTS, b });
  });

  it('fills missing names from the defaults', () => {
    expect(decodeState('#rate=7')?.a).toEqual({ ...DEFAULTS, rate: 7 });
  });

  it('returns null for empty, unrelated or invalid hashes', () => {
    for (const h of ['', '#', '#foo', '#foo=1', '#rate=abc', '#compound=weekly', '#timing=middle', '#years=0']) {
      expect(decodeState(h)).toBeNull();
    }
  });

  it('rejects out-of-range values', () => {
    expect(decodeState('#rate=400')).toBeNull();
  });

  it('ignores an invalid B but keeps A', () => {
    const s = decodeState('#rate=4&b_rate=nonsense');
    expect(s?.a).toEqual(DEFAULTS);
    expect(s?.b).toBeNull();
  });

  it('still opens older short links', () => {
    const b = { ...DEFAULTS, rate: 7 };
    expect(decodeState('#a=5000,150,4,10,m,e')).toEqual({ a: DEFAULTS, b: null });
    expect(decodeState('#a=5000,150,4,10,m,e&b=5000,150,7,10,m,e')).toEqual({ a: DEFAULTS, b });
    expect(decodeState('#a=1,1,1,1,z,e')).toBeNull();
    expect(decodeState('#a=1,2,3')).toBeNull();
  });
});
