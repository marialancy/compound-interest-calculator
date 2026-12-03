const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });

export const formatMoney = (n: number): string => money.format(Math.round(n));
export const formatCompact = (n: number): string => compact.format(n);

export function signedMoney(n: number): string {
  const r = Math.round(n);
  return r === 0 ? formatMoney(0) : `${r > 0 ? '+' : '−'}${formatMoney(Math.abs(r))}`;
}
