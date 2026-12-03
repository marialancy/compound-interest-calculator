import { describe, expect, it } from 'vitest';
import { parseNumber, validate, type RawInputs } from './validate';

const ok: RawInputs = { principal: '5000', monthly: '150', rate: '4', years: '10', frequency: 'monthly', timing: 'end' };

describe('parseNumber', () => {
  it('parses plain, comma and decimal numbers', () => {
    expect(parseNumber('5000')).toBe(5000);
    expect(parseNumber(' 5,000.50 ')).toBe(5000.5);
    expect(parseNumber('.5')).toBe(0.5);
  });
  it('rejects junk', () => {
    for (const bad of ['', 'abc', '1e3', '1.2.3', '--1', '$5']) expect(parseNumber(bad)).toBeNaN();
  });
});

describe('validate', () => {
  it('accepts good input', () => {
    const r = validate(ok);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.inputs).toMatchObject({ principal: 5000, monthly: 150, rate: 4, years: 10 });
  });

  it('accepts zero rate, zero money and fractional years', () => {
    expect(validate({ ...ok, rate: '0', monthly: '0', principal: '0', years: '2.5' }).ok).toBe(true);
  });

  it('reports each bad field with a readable message', () => {
    const r = validate({ ...ok, principal: '', monthly: '-5', rate: '101', years: 'x' });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.principal).toMatch(/required/);
      expect(r.errors.monthly).toMatch(/at least 0/);
      expect(r.errors.rate).toMatch(/at most 100/);
      expect(r.errors.years).toMatch(/must be a number/);
    }
  });

  it('enforces the years range', () => {
    expect(validate({ ...ok, years: '0.4' }).ok).toBe(false);
    expect(validate({ ...ok, years: '61' }).ok).toBe(false);
    expect(validate({ ...ok, years: '60' }).ok).toBe(true);
  });
});
