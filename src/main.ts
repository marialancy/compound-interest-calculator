import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/caveat/500.css';
import './styles/global.css';

import { calculate, type Inputs, type Schedule } from './core/compound';
import { DEFAULTS, decodeState, encodeState } from './core/hash';
import { createChart } from './ui/chart';
import { byId } from './ui/dom';
import { createPanel, type Panel } from './ui/form';
import { renderSummary, summaryText } from './ui/summary';
import { renderTable } from './ui/table';
import { initTheme } from './ui/theme';

initTheme();

const panels = byId('panels');
const notice = byId('notice');
const content = byId('content');
const announce = byId('announce');
const shareUrl = byId<HTMLInputElement>('share-url');
const shareStatus = byId('share-status');
const addB = byId<HTMLButtonElement>('add-b');
const removeB = byId<HTMLButtonElement>('remove-b');
const chart = createChart({
  plot: byId('plot'),
  legend: byId('legend'),
  caption: byId('chart-desc'),
  live: byId('chart-live'),
});

const fromHash = decodeState(location.hash);
let lastValid: { a: Inputs; b: Inputs | null } = { a: fromHash?.a ?? DEFAULTS, b: fromHash?.b ?? null };

const panelA = createPanel('a', lastValid.a, onChange);
let panelB: Panel | null = null;
panels.append(panelA.el);

function showB(initial: Inputs) {
  panelB = createPanel('b', initial, onChange);
  panels.append(panelB.el);
  addB.hidden = true;
  removeB.hidden = false;
  panelA.setTitle('Scenario A');
  panelB.setTitle('Scenario B');
  panels.classList.add('two');
}

function hideB() {
  panelB?.el.remove();
  panelB = null;
  addB.hidden = false;
  removeB.hidden = true;
  panelA.setTitle('Your numbers');
  panels.classList.remove('two');
}

if (lastValid.b) showB(lastValid.b);

let announceTimer = 0;

function onChange() {
  const ra = panelA.validate();
  const rb = panelB?.validate() ?? null;
  panelA.showErrors(ra.ok ? {} : ra.errors);
  panelB?.showErrors(rb && !rb.ok ? rb.errors : {});

  if (!ra.ok) {
    const n = Object.keys(ra.errors).length;
    const where = panelB ? ' in scenario A' : '';
    notice.textContent = `${n === 1 ? 'One input needs' : `${n} inputs need`} fixing${where} before results can be shown. See the messages beside the fields.`;
    notice.hidden = false;
    content.hidden = true;
    shareStatus.textContent = '';
    return;
  }
  notice.hidden = true;
  content.hidden = false;
  lastValid = { a: ra.inputs, b: rb && rb.ok ? rb.inputs : lastValid.b };

  const a: Schedule = calculate(ra.inputs);
  let b: Schedule | null = null;
  if (panelB) {
    if (rb && rb.ok) b = calculate(rb.inputs);
    else {
      notice.textContent = 'Scenario B has an input that needs fixing, so only scenario A is shown.';
      notice.hidden = false;
    }
  }
  renderSummary(byId('summary'), a, b);
  chart.update(a, b);
  renderTable(byId('table-scroll'), a, b);

  const state = { a: ra.inputs, b: b && rb && rb.ok ? rb.inputs : null };
  history.replaceState(null, '', `#${encodeState(state)}`);
  shareUrl.value = location.href;
  clearTimeout(announceTimer);
  announceTimer = window.setTimeout(() => (announce.textContent = summaryText(a, b)), 600);
}

addB.addEventListener('click', () => {
  showB(lastValid.a);
  addB.setAttribute('aria-expanded', 'true');
  onChange();
  panelB?.focus();
});

removeB.addEventListener('click', () => {
  hideB();
  addB.setAttribute('aria-expanded', 'false');
  onChange();
  addB.focus();
});

byId('copy').addEventListener('click', async () => {
  const a = panelA.validate();
  const b = panelB?.validate();
  if (!a.ok || (b && !b.ok)) {
    shareStatus.textContent = 'Fix the highlighted inputs first, then copy the link.';
    return;
  }
  shareUrl.value = location.href;
  try {
    await navigator.clipboard.writeText(location.href);
    shareStatus.textContent = 'Link copied.';
  } catch {
    shareUrl.select();
    shareStatus.textContent = 'Press Ctrl or Cmd + C to copy the selected link.';
  }
});

// Back and forward, or a pasted link, can change the hash while the page is open.
window.addEventListener('hashchange', () => {
  const s = decodeState(location.hash);
  if (!s || encodeState(s) === encodeState(lastValid)) return;
  panelA.set(s.a);
  if (s.b) {
    if (!panelB) showB(s.b);
    else panelB.set(s.b);
  } else if (panelB) hideB();
  onChange();
});

onChange();
