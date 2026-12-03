import { formatDuration, yearMarks, type Schedule } from '../core/compound';
import { formatMoney } from './format';

export function renderTable(el: HTMLElement, a: Schedule, b: Schedule | null): void {
  const marks = [...new Set([...yearMarks(a.months), ...(b ? yearMarks(b.months) : [])])].sort((x, y) => x - y);
  const cell = (s: Schedule | null, m: number, pick: (p: Schedule['points'][number]) => number) => {
    const p = s?.points[m];
    return p ? formatMoney(pick(p)) : '<span aria-label="not applicable">–</span>';
  };
  const head = b
    ? `<th scope="col">Time</th><th scope="col">A: contributed</th><th scope="col">A: interest</th><th scope="col">A: balance</th><th scope="col">B: contributed</th><th scope="col">B: interest</th><th scope="col">B: balance</th>`
    : `<th scope="col">Time</th><th scope="col">Contributed</th><th scope="col">Interest</th><th scope="col">Balance</th>`;
  const rows = marks
    .map((m) => {
      const label = m === 0 ? 'Start' : formatDuration(m);
      const cols = (s: Schedule | null) =>
        `<td>${cell(s, m, (p) => p.contributed)}</td><td>${cell(s, m, (p) => p.interest)}</td><td class="bal">${cell(s, m, (p) => p.balance)}</td>`;
      return `<tr><th scope="row">${label}</th>${cols(a)}${b ? cols(b) : ''}</tr>`;
    })
    .join('');
  el.innerHTML = `<table>
    <caption class="sr-only">Contributions, interest and balance at the end of each year${b ? ', for scenarios A and B' : ''}. Contributed includes the starting amount.</caption>
    <thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
  el.setAttribute('aria-label', 'Year-by-year table. Scrolls sideways on small screens.');
  el.removeAttribute('aria-labelledby');
}
