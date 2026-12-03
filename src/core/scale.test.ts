import { describe, expect, it } from 'vitest';
import { niceTicks } from './scale';

describe('niceTicks', () => {
  it('starts at 0 and covers max with round steps', () => {
    expect(niceTicks(23000)).toEqual([0, 5000, 10000, 15000, 20000, 25000]);
    const t = niceTicks(1234567);
    expect(t[0]).toBe(0);
    expect(t[t.length - 1]!).toBeGreaterThanOrEqual(1234567);
  });
  it('handles zero and tiny maxima', () => {
    expect(niceTicks(0)).toEqual([0, 1]);
    expect(niceTicks(0.3)[0]).toBe(0);
  });
  it('covers an exact multiple without an extra tick', () => {
    expect(niceTicks(100, 5)).toEqual([0, 20, 40, 60, 80, 100]);
  });
});
