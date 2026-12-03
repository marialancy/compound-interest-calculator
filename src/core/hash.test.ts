import { describe, expect, it } from 'vitest';
import { DEFAULTS, decodeState, encodeState } from './hash';

describe('share hash', () => {
  it('round-trips one scenario', () => {
    expect(decodeState('#' + encodeState({ a: DEFAULTS, b: null }))).toEqual({ a: DEFAULTS, b: null });
  });

  it('round-trips two scenarios', () => {
    const b = { ...DEFAULTS, rate: 6.5, years: 2.5, frequency: 'quarterly' as const, timing: 'start' as const };
    expect(decodeState(encodeState({ a: DEFAULTS, b }))).toEqual({ a: DEFAULTS, b });
  });

  it('returns null for empty or garbage hashes', () => {
    for (const h of ['', '#', '#foo', '#a=1,2,3', '#a=x,1,1,1,m,e', '#a=1,1,1,1,z,e']) expect(decodeState(h)).toBeNull();
  });

  it('rejects out-of-range values', () => {
    expect(decodeState('#a=5000,150,400,10,m,e')).toBeNull();
  });

  it('ignores an invalid B but keeps A', () => {
    const s = decodeState(`#a=5000,150,4,10,m,e&b=nonsense`);
    expect(s?.a).toEqual(DEFAULTS);
    expect(s?.b).toBeNull();
  });
});
