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

function encodeOne(i: Inputs): string {
  return [i.principal, i.monthly, i.rate, i.years, FREQ_CODE[i.frequency], TIMING_CODE[i.timing]].join(',');
}

function decodeOne(text: string): Inputs | null {
  const parts = text.split(',');
  if (parts.length !== 6) return null;
  const [principal, monthly, rate, years, f, t] = parts as [string, string, string, string, string, string];
  const frequency = (Object.keys(FREQ_CODE) as Frequency[]).find((k) => FREQ_CODE[k] === f);
  const timing = (Object.keys(TIMING_CODE) as Timing[]).find((k) => TIMING_CODE[k] === t);
  if (!frequency || !timing) return null;
  const result = validate({ principal, monthly, rate, years, frequency, timing });
  return result.ok ? result.inputs : null;
}

/** "a=5000,150,4,10,m,e&b=..." (without the leading #) */
export function encodeState(state: State): string {
  const parts = [`a=${encodeOne(state.a)}`];
  if (state.b) parts.push(`b=${encodeOne(state.b)}`);
  return parts.join('&');
}

/** Returns null when the hash is empty or does not hold a valid scenario A. A bad B is ignored. */
export function decodeState(hash: string): State | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const a = decodeOne(params.get('a') ?? '');
  if (!a) return null;
  const bText = params.get('b');
  return { a, b: bText ? decodeOne(bText) : null };
}
