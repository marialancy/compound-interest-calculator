export type Frequency = 'monthly' | 'quarterly' | 'annually';
export type Timing = 'start' | 'end';

export interface Inputs {
  /** Money you begin with. */
  principal: number;
  /** Amount added every month. */
  monthly: number;
  /** Nominal annual rate in percent, e.g. 4 for 4%. */
  rate: number;
  /** Length in years. Fractions are rounded to the nearest whole month. */
  years: number;
  frequency: Frequency;
  /** Whether each monthly contribution lands at the start or the end of its month. */
  timing: Timing;
}

export interface Point {
  /** Months since the start. 0 is the starting position. */
  month: number;
  balance: number;
  /** Starting amount plus everything added so far. */
  contributed: number;
  interest: number;
}

export interface Summary {
  finalBalance: number;
  contributed: number;
  interest: number;
}

export interface Schedule {
  months: number;
  /** One point per month, from month 0 to the last month. */
  points: Point[];
  summary: Summary;
}

export const PERIODS_PER_YEAR: Record<Frequency, number> = { monthly: 12, quarterly: 4, annually: 1 };

export function totalMonths(years: number): number {
  return Math.round(years * 12);
}

/**
 * Growth factor for one month. Compounding n times a year at a nominal rate r gives an
 * effective yearly factor of (1 + r/n)^n, so one month is that to the power 1/12.
 */
export function monthlyGrowth(ratePercent: number, frequency: Frequency): number {
  const n = PERIODS_PER_YEAR[frequency];
  return Math.pow(1 + ratePercent / 100 / n, n / 12);
}

export function calculate(inputs: Inputs): Schedule {
  const months = totalMonths(inputs.years);
  const g = monthlyGrowth(inputs.rate, inputs.frequency);
  const points: Point[] = [{ month: 0, balance: inputs.principal, contributed: inputs.principal, interest: 0 }];

  let balance = inputs.principal;
  let contributed = inputs.principal;
  for (let m = 1; m <= months; m++) {
    if (inputs.timing === 'start') balance = (balance + inputs.monthly) * g;
    else balance = balance * g + inputs.monthly;
    contributed += inputs.monthly;
    // Rounding noise must never show up as negative interest.
    const interest = Math.max(0, balance - contributed);
    points.push({ month: m, balance, contributed, interest });
  }

  const last = points[points.length - 1]!;
  return {
    months,
    points,
    summary: { finalBalance: last.balance, contributed: last.contributed, interest: last.interest },
  };
}

/** Month numbers worth listing in a table: every whole year, plus the final month. */
export function yearMarks(months: number): number[] {
  const marks: number[] = [];
  for (let m = 0; m <= months; m += 12) marks.push(m);
  if (marks[marks.length - 1] !== months) marks.push(months);
  return marks;
}

/** "3 yr", "2 yr 4 mo", "5 mo" */
export function formatDuration(months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (y === 0) return `${m} mo`;
  return m === 0 ? `${y} yr` : `${y} yr ${m} mo`;
}
