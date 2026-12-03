import type { Frequency, Inputs, Timing } from './compound';
import { validate } from './validate';

export const DEFAULTS: Inputs = {
  principal: 5000,
  monthly: 150,
  rate: 4,
  years: 10,
  frequency: 'monthly',
  timing: 'end',
};

export interface State {
  a: Inputs;
  b: Inputs | null;
}

const FREQ_CODE: Record<Frequency, string> = { monthly: 'm', quarterly: 'q', annually: 'a' };
const TIMING_CODE: Record<Timing, string> = { start: 's', end: 'e' };

/** Query-style names. Scenario B uses the same names with a "b_" prefix. */
const KEYS = ['start', 'monthly', 'rate', 'years', 'compound', 'timing'] as const;

function encodeOne(i: Inputs, prefix: string): string[] {
  const values = [i.principal, i.monthly, i.rate, i.years, i.frequency, i.timing];
  return KEYS.map((k, n) => `${prefix}${k}=${values[n]}`);
}

/**
 * Reads one scenario. Missing names fall back to the defaults, so a hand-edited link such as
 * "#rate=7" works. A name that is present but invalid makes the whole scenario invalid.
 */
function decodeOne(params: URLSearchParams, prefix: string): Inputs | null {
  const get = (k: (typeof KEYS)[number], fallback: string) => params.get(prefix + k) ?? fallback;
  const result = validate({
    principal: get('start', String(DEFAULTS.principal)),
    monthly: get('monthly', String(DEFAULTS.monthly)),
    rate: get('rate', String(DEFAULTS.rate)),
    years: get('years', String(DEFAULTS.years)),
    frequency: get('compound', DEFAULTS.frequency) as Frequency,
    timing: get('timing', DEFAULTS.timing) as Timing,
  });
  if (!result.ok) return null;
  if (!(result.inputs.frequency in FREQ_CODE) || !(result.inputs.timing in TIMING_CODE)) return null;
  return result.inputs;
}

/** Older links looked like "a=5000,150,4,10,m,e&b=...". They still open. */
function decodeLegacy(text: string): Inputs | null {
  const parts = text.split(',');
  if (parts.length !== 6) return null;
  const [principal, monthly, rate, years, f, t] = parts as [string, string, string, string, string, string];
  const frequency = (Object.keys(FREQ_CODE) as Frequency[]).find((k) => FREQ_CODE[k] === f);
  const timing = (Object.keys(TIMING_CODE) as Timing[]).find((k) => TIMING_CODE[k] === t);
  if (!frequency || !timing) return null;
  const result = validate({ principal, monthly, rate, years, frequency, timing });
  return result.ok ? result.inputs : null;
}

const hasScenario = (params: URLSearchParams, prefix: string) => KEYS.some((k) => params.has(prefix + k));

/** "start=5000&monthly=150&...&b_start=..." (without the leading #) */
export function encodeState(state: State): string {
  return [...encodeOne(state.a, ''), ...(state.b ? encodeOne(state.b, 'b_') : [])].join('&');
}

/** Returns null when the hash holds no valid scenario A. A bad B is ignored. */
export function decodeState(hash: string): State | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  if (params.has('a')) {
    const a = decodeLegacy(params.get('a')!);
    if (!a) return null;
    const bText = params.get('b');
    return { a, b: bText ? decodeLegacy(bText) : null };
  }
  if (!hasScenario(params, '')) return null;
  const a = decodeOne(params, '');
  if (!a) return null;
  return { a, b: hasScenario(params, 'b_') ? decodeOne(params, 'b_') : null };
}
