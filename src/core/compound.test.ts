import { describe, expect, it } from 'vitest';
import { calculate, formatDuration, monthlyGrowth, totalMonths, yearMarks, type Inputs } from './compound';

const base: Inputs = { principal: 5000, monthly: 150, rate: 4, years: 10, frequency: 'monthly', timing: 'end' };

/** Closed-form future value with monthly growth factor g and N payments. */
function closedForm(i: Inputs, g: number, n: number): number {
  const lump = i.principal * Math.pow(g, n);
  if (g === 1) return i.principal + i.monthly * n;
  const annuity = (i.monthly * (Math.pow(g, n) - 1)) / (g - 1);
  return lump + (i.timing === 'start' ? annuity * g : annuity);
}

describe('calculate', () => {
  it('matches the closed-form formula for end-of-month contributions', () => {
    const s = calculate(base);
    expect(s.summary.finalBalance).toBeCloseTo(closedForm(base, monthlyGrowth(4, 'monthly'), 120), 6);
  });

  it('matches the closed-form formula for start-of-month contributions', () => {
    const i = { ...base, timing: 'start' as const };
    expect(calculate(i).summary.finalBalance).toBeCloseTo(closedForm(i, monthlyGrowth(4, 'monthly'), 120), 6);
  });

  it('gives a known value: 1000 at 12% compounded monthly for 1 year', () => {
    const s = calculate({ principal: 1000, monthly: 0, rate: 12, years: 1, frequency: 'monthly', timing: 'end' });
    expect(s.summary.finalBalance).toBeCloseTo(1126.825, 3);
  });

  it('start-of-month contributions end higher than end-of-month ones', () => {
    const end = calculate(base).summary.finalBalance;
    const start = calculate({ ...base, timing: 'start' }).summary.finalBalance;
    expect(start).toBeGreaterThan(end);
  });

  it('gives the same year-end balance as the yearly formula for annual compounding', () => {
    const s = calculate({ principal: 1000, monthly: 0, rate: 5, years: 3, frequency: 'annually', timing: 'end' });
    expect(s.points[12]!.balance).toBeCloseTo(1050, 6);
    expect(s.points[36]!.balance).toBeCloseTo(1000 * 1.05 ** 3, 6);
  });

  it('compounds more often to a higher balance: annual < quarterly < monthly', () => {
    const at = (frequency: Inputs['frequency']) => calculate({ ...base, frequency }).summary.finalBalance;
    expect(at('annually')).toBeLessThan(at('quarterly'));
    expect(at('quarterly')).toBeLessThan(at('monthly'));
  });

  describe('edge cases', () => {
    it('0% rate: no interest, balance is just money put in', () => {
      const s = calculate({ ...base, rate: 0 });
      expect(s.summary.interest).toBe(0);
      expect(s.summary.finalBalance).toBe(5000 + 150 * 120);
      expect(s.summary.contributed).toBe(5000 + 150 * 120);
    });

    it('0 contribution: only the starting amount grows', () => {
      const s = calculate({ ...base, monthly: 0 });
      expect(s.summary.contributed).toBe(5000);
      expect(s.summary.finalBalance).toBeCloseTo(5000 * monthlyGrowth(4, 'monthly') ** 120, 6);
      expect(s.summary.interest).toBeCloseTo(s.summary.finalBalance - 5000, 9);
    });

    it('0 starting amount and 0 contribution gives all zeros', () => {
      const s = calculate({ ...base, principal: 0, monthly: 0 });
      expect(s.summary).toEqual({ finalBalance: 0, contributed: 0, interest: 0 });
    });

    it('0 starting amount works with contributions only', () => {
      const s = calculate({ ...base, principal: 0 });
      expect(s.summary.contributed).toBe(150 * 120);
      expect(s.summary.interest).toBeGreaterThan(0);
    });

    it('fractional years are rounded to whole months', () => {
      expect(totalMonths(2.5)).toBe(30);
      expect(totalMonths(0.5)).toBe(6);
      expect(totalMonths(1 / 3)).toBe(4);
      const s = calculate({ ...base, years: 2.5 });
      expect(s.months).toBe(30);
      expect(s.points).toHaveLength(31);
      expect(s.summary.contributed).toBe(5000 + 150 * 30);
    });

    it('a fractional year matches the closed form', () => {
      const i = { ...base, years: 2.5 };
      expect(calculate(i).summary.finalBalance).toBeCloseTo(closedForm(i, monthlyGrowth(4, 'monthly'), 30), 6);
    });

    it('never reports negative interest', () => {
      for (const rate of [0, 0.0001, 1e-9]) {
        const s = calculate({ ...base, rate });
        for (const p of s.points) expect(p.interest).toBeGreaterThanOrEqual(0);
      }
    });

    it('handles the largest allowed span without trouble', () => {
      const s = calculate({ principal: 1e9, monthly: 1e7, rate: 100, years: 60, frequency: 'monthly', timing: 'start' });
      expect(Number.isFinite(s.summary.finalBalance)).toBe(true);
    });
  });

  it('balance always equals contributed plus interest', () => {
    for (const p of calculate(base).points) expect(p.balance).toBeCloseTo(p.contributed + p.interest, 6);
  });

  it('starts at month 0 with the starting amount', () => {
    expect(calculate(base).points[0]).toEqual({ month: 0, balance: 5000, contributed: 5000, interest: 0 });
  });
});

describe('yearMarks', () => {
  it('lists each whole year', () => expect(yearMarks(36)).toEqual([0, 12, 24, 36]));
  it('adds the final partial year', () => expect(yearMarks(30)).toEqual([0, 12, 24, 30]));
  it('handles under a year', () => expect(yearMarks(6)).toEqual([0, 6]));
});

describe('formatDuration', () => {
  it('formats years and months', () => {
    expect(formatDuration(36)).toBe('3 yr');
    expect(formatDuration(28)).toBe('2 yr 4 mo');
    expect(formatDuration(5)).toBe('5 mo');
    expect(formatDuration(0)).toBe('0 mo');
  });
});
