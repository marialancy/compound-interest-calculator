import { formatDuration, yearMarks, type Point, type Schedule } from '../core/compound';
import { niceTicks } from '../core/scale';
import { formatCompact, formatMoney } from './format';

interface Els {
  plot: HTMLElement;
  legend: HTMLElement;
  caption: HTMLElement;
  live: HTMLElement;
}

const M = { top: 16, right: 16, bottom: 52, left: 62 };
const X_STEPS_YEARS = [0.25, 0.5, 1, 2, 5, 10, 20];

const n1 = (n: number) => n.toFixed(1);

export function chartDescription(a: Schedule, b: Schedule | null): string {
  const one = (name: string, s: Schedule) =>
    `${name}${formatMoney(s.points[0]!.balance)} grows to ${formatMoney(s.summary.finalBalance)} over ${formatDuration(s.months)}: ${formatMoney(s.summary.contributed)} contributed and ${formatMoney(s.summary.interest)} interest.`;
  return b
    ? `${one('Scenario A: ', a)} ${one('Scenario B: ', b)} The table below lists each year.`
    : `${one('', a)} The table below lists each year.`;
}

export function createChart({ plot, legend, caption, live }: Els) {
  let a: Schedule | null = null;
  let b: Schedule | null = null;
  let width = 0;
  let cursor: number | null = null; // month being shown, or null
  let geom: { xMax: number; plotW: number } = { xMax: 1, plotW: 1 };

  const tip = document.createElement('div');
  tip.className = 'tip';
  tip.hidden = true;

  function tipLines(month: number): { html: string; text: string } {
    const when = month === 0 ? 'Start' : formatDuration(month);
    const part = (name: string, s: Schedule | null) => {
      const p: Point | undefined = s?.points[month];
      return p ? { name, p } : { name, p: null as Point | null };
    };
    const rows = [part(b ? 'A' : '', a), ...(b ? [part('B', b)] : [])];
    const html =
      `<b>${when}</b>` +
      rows
        .map(({ name, p }) =>
          p
            ? `<div class="tl">${name ? `<span class="who">Scenario ${name}</span>` : ''}
                <span>Balance <strong>${formatMoney(p.balance)}</strong></span>
                <span>Contributed ${formatMoney(p.contributed)}</span>
                <span>Interest ${formatMoney(p.interest)}</span></div>`
            : `<div class="tl"><span class="who">Scenario ${name}</span><span>ended earlier</span></div>`,
        )
        .join('');
    const text =
      `${when}. ` +
      rows
        .map(({ name, p }) =>
          p
            ? `${name ? `Scenario ${name}: ` : ''}balance ${formatMoney(p.balance)}, contributed ${formatMoney(p.contributed)}, interest ${formatMoney(p.interest)}.`
            : `Scenario ${name} has ended.`,
        )
        .join(' ');
    return { html, text };
  }

  function showAt(month: number, announce: boolean) {
    if (!a) return;
    cursor = month;
    const x = M.left + (month / geom.xMax) * geom.plotW;
    const svg = plot.querySelector('svg');
    const cur = svg?.querySelector<SVGGElement>('.cursor');
    if (!svg || !cur) return;
    cur.removeAttribute('display');
    cur.querySelector('line')!.setAttribute('x1', n1(x));
    cur.querySelector('line')!.setAttribute('x2', n1(x));
    const top = svg.querySelector<SVGGElement>('.cursor')!;
    const yScale = Number(svg.dataset.ymax);
    const h = Number(svg.dataset.h);
    const y = (v: number) => h - M.bottom - (v / yScale) * (h - M.top - M.bottom);
    const dots = top.querySelectorAll('circle');
    const pa = a.points[month];
    dots[0]!.setAttribute('cx', n1(x));
    if (pa) {
      dots[0]!.setAttribute('cy', n1(y(pa.balance)));
      dots[0]!.removeAttribute('display');
    } else dots[0]!.setAttribute('display', 'none');
    const pb = b?.points[month];
    dots[1]!.setAttribute('cx', n1(x));
    if (pb) {
      dots[1]!.setAttribute('cy', n1(y(pb.balance)));
      dots[1]!.removeAttribute('display');
    } else dots[1]!.setAttribute('display', 'none');

    const { html, text } = tipLines(month);
    tip.innerHTML = html;
    tip.hidden = false;
    const flip = x > width / 2;
    tip.style.left = `${x + (flip ? -12 : 12)}px`;
    tip.style.transform = flip ? 'translateX(-100%)' : 'none';
    if (announce) live.textContent = text;
  }

  function hide() {
    cursor = null;
    tip.hidden = true;
    plot.querySelector('.cursor')?.setAttribute('display', 'none');
  }

  function draw() {
    if (!a || width < 50) return;
    const h = width < 520 ? 300 : 380;
    const plotW = width - M.left - M.right;
    const plotH = h - M.top - M.bottom;
    const xMax = Math.max(a.months, b?.months ?? 0, 1);
    const maxBal = Math.max(...a.points.map((p) => p.balance), ...(b ? b.points.map((p) => p.balance) : [0]));
    const yTicks = niceTicks(maxBal, width < 520 ? 4 : 5);
    const yMax = yTicks[yTicks.length - 1]!;
    geom = { xMax, plotW };
    const X = (m: number) => M.left + (m / xMax) * plotW;
    const Y = (v: number) => M.top + plotH - (v / yMax) * plotH;

    // x ticks, in years
    const years = xMax / 12;
    const maxTicks = Math.max(2, Math.floor(plotW / 56));
    const step = X_STEPS_YEARS.find((s) => years / s <= maxTicks) ?? 50;
    const xTicks: number[] = [];
    for (let t = 0; t <= years + 1e-9; t += step) xTicks.push(Math.round(t * 1000) / 1000);

    const line = (pts: Point[], pick: (p: Point) => number) =>
      pts.map((p, i) => `${i ? 'L' : 'M'}${n1(X(p.month))} ${n1(Y(pick(p)))}`).join(' ');
    const area = (pts: Point[], top: (p: Point) => number, bottom: (p: Point) => number) =>
      line(pts, top) +
      ' ' +
      [...pts].reverse().map((p) => `L${n1(X(p.month))} ${n1(Y(bottom(p)))}`).join(' ') +
      ' Z';

    const pts = a.points;
    const svg = `<svg width="${width}" height="${h}" viewBox="0 0 ${width} ${h}" aria-hidden="true" focusable="false" data-ymax="${yMax}" data-h="${h}">
      <defs>
        <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" class="hatch-bg" />
          <line x1="0" y1="0" x2="0" y2="7" class="hatch-line" />
        </pattern>
      </defs>
      ${yTicks.map((t) => `<line class="grid" x1="${M.left}" x2="${width - M.right}" y1="${n1(Y(t))}" y2="${n1(Y(t))}" />
        <text class="ax" x="${M.left - 8}" y="${n1(Y(t) + 4)}" text-anchor="end">${formatCompact(t)}</text>`).join('')}
      ${xTicks.map((t) => `<line class="tick" x1="${n1(X(t * 12))}" x2="${n1(X(t * 12))}" y1="${M.top + plotH}" y2="${M.top + plotH + 5}" />
        <text class="ax" x="${n1(X(t * 12))}" y="${M.top + plotH + 20}" text-anchor="middle">${t}</text>`).join('')}
      <line class="axis" x1="${M.left}" x2="${M.left}" y1="${M.top}" y2="${M.top + plotH}" />
      <line class="axis" x1="${M.left}" x2="${width - M.right}" y1="${M.top + plotH}" y2="${M.top + plotH}" />
      <path class="area-c" d="${area(pts, (p) => p.contributed, () => 0)}" />
      <path class="area-i" d="${area(pts, (p) => p.balance, (p) => p.contributed)}" />
      <path class="line-c" d="${line(pts, (p) => p.contributed)}" />
      <path class="line-i" d="${line(pts, (p) => p.balance)}" />
      ${b ? `<path class="line-b" d="${line(b.points, (p) => p.balance)}" />` : ''}
      <text class="ax-title" x="${n1(M.left + plotW / 2)}" y="${h - 8}" text-anchor="middle">Years</text>
      <text class="ax-title" transform="translate(14 ${n1(M.top + plotH / 2)}) rotate(-90)" text-anchor="middle">Balance (USD)</text>
      <g class="cursor" display="none">
        <line y1="${M.top}" y2="${M.top + plotH}" />
        <circle r="5" class="dot-a" display="none" /><circle r="5" class="dot-b" display="none" />
      </g>
    </svg>`;
    plot.innerHTML = svg;
    plot.append(tip);
    if (cursor !== null) showAt(Math.min(cursor, xMax), false);
  }

  function monthFromPointer(e: PointerEvent): number {
    const rect = plot.getBoundingClientRect();
    const frac = (e.clientX - rect.left - M.left) / geom.plotW;
    return Math.max(0, Math.min(geom.xMax, Math.round(frac * geom.xMax)));
  }

  plot.addEventListener('pointermove', (e) => showAt(monthFromPointer(e), false));
  plot.addEventListener('pointerdown', (e) => showAt(monthFromPointer(e), false));
  plot.addEventListener('pointerleave', () => {
    if (document.activeElement !== plot) hide();
  });
  plot.addEventListener('focus', () => showAt(cursor ?? geom.xMax, true));
  plot.addEventListener('blur', hide);
  plot.addEventListener('keydown', (e) => {
    const marks = yearMarks(geom.xMax);
    const at = cursor ?? geom.xMax;
    let next: number | undefined;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = marks.find((m) => m > at) ?? geom.xMax;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = [...marks].reverse().find((m) => m < at) ?? 0;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = geom.xMax;
    else if (e.key === 'Escape') {
      hide();
      return;
    } else return;
    e.preventDefault();
    showAt(next, true);
  });

  new ResizeObserver(() => {
    const w = Math.floor(plot.clientWidth);
    if (w !== width) {
      width = w;
      draw();
    }
  }).observe(plot);

  return {
    update(nextA: Schedule, nextB: Schedule | null) {
      a = nextA;
      b = nextB;
      width = Math.floor(plot.clientWidth);
      caption.textContent = chartDescription(a, b);
      legend.innerHTML = `
        <li><span class="sw sw-c" aria-hidden="true"></span>Contributions${b ? ' (A)' : ''}</li>
        <li><span class="sw sw-i" aria-hidden="true"></span>Interest${b ? ' (A)' : ''}</li>
        ${b ? '<li><span class="sw sw-b" aria-hidden="true"></span>Scenario B balance</li>' : ''}`;
      draw();
    },
  };
}
