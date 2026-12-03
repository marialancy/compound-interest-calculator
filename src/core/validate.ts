import type { Frequency, Inputs, Timing } from './compound';

export type Field = 'principal' | 'monthly' | 'rate' | 'years';

export const LIMITS = {
  principal: { min: 0, max: 1_000_000_000 },
  monthly: { min: 0, max: 10_000_000 },
  rate: { min: 0, max: 100 },
  years: { min: 0.5, max: 60 },
} as const;

const LABELS: Record<Field, string> = {
  principal: 'Starting amount',
  monthly: 'Monthly contribution',
  rate: 'Annual rate',
  years: 'Years',
};

export interface RawInputs {
  principal: string;
  monthly: string;
  rate: string;
  years: string;
  frequency: Frequency;
  timing: Timing;
}

export type Validation = { ok: true; inputs: Inputs } | { ok: false; errors: Partial<Record<Field, string>> };

/** Accepts "5,000", " 5000 " and "4.5". Returns NaN for anything else. */
export function parseNumber(text: string): number {
  const cleaned = text.trim().replace(/[,\s]/g, '');
  if (cleaned === '' || !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return NaN;
  return Number(cleaned);
}

function formatLimit(n: number): string {
  return n.toLocaleString('en-US');
}

export function validate(raw: RawInputs): Validation {
  const errors: Partial<Record<Field, string>> = {};
  const values = {} as Record<Field, number>;
  for (const field of Object.keys(LIMITS) as Field[]) {
    const text = raw[field];
    const { min, max } = LIMITS[field];
    const n = parseNumber(text);
    if (text.trim() === '') errors[field] = `${LABELS[field]} is required. Enter a number.`;
    else if (!Number.isFinite(n)) errors[field] = `${LABELS[field]} must be a number, like 5000 or 4.5.`;
    else if (n < min) errors[field] = `${LABELS[field]} must be at least ${formatLimit(min)}.`;
    else if (n > max) errors[field] = `${LABELS[field]} must be at most ${formatLimit(max)}.`;
    else values[field] = n;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    inputs: { ...values, frequency: raw.frequency, timing: raw.timing },
  };
}
