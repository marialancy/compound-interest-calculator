import type { Schedule } from '../core/compound';
import { formatMoney, signedMoney } from './format';

function card(name: string | null, s: Schedule, variant: string): string {
  const { finalBalance, contributed, interest } = s.summary;
  const share = finalBalance > 0 ? Math.round((interest / finalBalance) * 100) : 0;
  return `<div class="sum ${variant}">
    ${name ? `<h3 class="sum-name mono">${name}</h3>` : ''}
    <dl>
      <div class="main"><dt>Final balance</dt><dd>${formatMoney(finalBalance)}</dd></div>
      <div><dt>Total contributed</dt><dd>${formatMoney(contributed)}</dd><p class="mono">starting amount plus deposits</p></div>
      <div><dt>Total interest earned</dt><dd>${formatMoney(interest)}</dd><p class="mono">${share}% of the final balance</p></div>
    </dl>
  </div>`;
}

export function renderSummary(el: HTMLElement, a: Schedule, b: Schedule | null): void {
  let html = card(b ? 'Scenario A' : null, a, 'a');
  if (b) {
    html += card('Scenario B', b, 'b');
    const diff = b.summary.finalBalance - a.summary.finalBalance;
    const text =
      Math.round(diff) === 0
        ? 'Both scenarios end with the same balance.'
        : `Scenario B ends ${formatMoney(Math.abs(diff))} ${diff > 0 ? 'higher' : 'lower'} than scenario A (${signedMoney(diff)}).`;
    html += `<p class="compare-line">${text}</p>`;
  }
  el.className = b ? 'two' : '';
  el.innerHTML = html;
}

export function summaryText(a: Schedule, b: Schedule | null): string {
  const one = (name: string, s: Schedule) =>
    `${name}final balance ${formatMoney(s.summary.finalBalance)}, contributed ${formatMoney(s.summary.contributed)}, interest earned ${formatMoney(s.summary.interest)}.`;
  return b ? `${one('Scenario A: ', a)} ${one('Scenario B: ', b)}` : one('', a);
}
