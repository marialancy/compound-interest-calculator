import type { Frequency, Inputs, Timing } from '../core/compound';
import { LIMITS, validate, type Field, type RawInputs, type Validation } from '../core/validate';

const NUMBER_FIELDS: { field: Field; label: string; hint: string; prefix?: string; suffix?: string }[] = [
  { field: 'principal', label: 'Starting amount', hint: `0 to ${LIMITS.principal.max.toLocaleString('en-US')}`, prefix: '$' },
  { field: 'monthly', label: 'Monthly contribution', hint: `0 to ${LIMITS.monthly.max.toLocaleString('en-US')}`, prefix: '$' },
  { field: 'rate', label: 'Annual rate', hint: '0 to 100', suffix: '%' },
  { field: 'years', label: 'Years', hint: `${LIMITS.years.min} to ${LIMITS.years.max}, decimals allowed` },
];

const FREQUENCIES: { value: Frequency; label: string }[] = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'annually', label: 'Annually' },
];
const TIMINGS: { value: Timing; label: string }[] = [
  { value: 'end', label: 'End of month' },
  { value: 'start', label: 'Start of month' },
];

export interface Panel {
  el: HTMLFormElement;
  validate(): Validation;
  set(inputs: Inputs): void;
  showErrors(errors: Partial<Record<Field, string>>): void;
  setTitle(text: string): void;
  focus(): void;
}

function seg<T extends string>(id: string, name: string, legend: string, options: { value: T; label: string }[], current: T): string {
  return `<fieldset class="field">
    <legend>${legend}</legend>
    <div class="seg">${options
      .map(
        (o) => `<span><input type="radio" name="${id}-${name}" id="${id}-${name}-${o.value}" value="${o.value}"${o.value === current ? ' checked' : ''} />
        <label for="${id}-${name}-${o.value}">${o.label}</label></span>`,
      )
      .join('')}</div>
  </fieldset>`;
}

export function createPanel(id: string, initial: Inputs, onChange: () => void): Panel {
  const form = document.createElement('form');
  form.className = 'panel';
  form.noValidate = true;
  form.setAttribute('aria-labelledby', `${id}-title`);
  form.innerHTML = `
    <span class="tape" aria-hidden="true"></span>
    <h2 class="panel-title" id="${id}-title">Your numbers</h2>
    ${NUMBER_FIELDS.map(
      ({ field, label, hint, prefix, suffix }) => `<div class="field">
        <label for="${id}-${field}">${label}</label>
        <div class="input-wrap${prefix ? ' has-prefix' : ''}${suffix ? ' has-suffix' : ''}">
          ${prefix ? `<span class="affix" aria-hidden="true">${prefix}</span>` : ''}
          <input id="${id}-${field}" name="${field}" type="text" inputmode="decimal" autocomplete="off" aria-describedby="${id}-${field}-hint" />
          ${suffix ? `<span class="affix" aria-hidden="true">${suffix}</span>` : ''}
        </div>
        <p class="hint-text mono" id="${id}-${field}-hint">${hint}</p>
        <p class="err" id="${id}-${field}-err" hidden></p>
      </div>`,
    ).join('')}
    ${seg(id, 'frequency', 'Compounding', FREQUENCIES, initial.frequency)}
    ${seg(id, 'timing', 'Contribution timing', TIMINGS, initial.timing)}
  `;
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', onChange);

  const input = (f: Field) => form.querySelector<HTMLInputElement>(`#${id}-${f}`)!;
  const checked = <T extends string>(name: string): T => form.querySelector<HTMLInputElement>(`input[name="${id}-${name}"]:checked`)!.value as T;

  const set = (v: Inputs) => {
    input('principal').value = String(v.principal);
    input('monthly').value = String(v.monthly);
    input('rate').value = String(v.rate);
    input('years').value = String(v.years);
    form.querySelector<HTMLInputElement>(`#${id}-frequency-${v.frequency}`)!.checked = true;
    form.querySelector<HTMLInputElement>(`#${id}-timing-${v.timing}`)!.checked = true;
  };
  set(initial);

  const raw = (): RawInputs => ({
    principal: input('principal').value,
    monthly: input('monthly').value,
    rate: input('rate').value,
    years: input('years').value,
    frequency: checked<Frequency>('frequency'),
    timing: checked<Timing>('timing'),
  });

  return {
    el: form,
    validate: () => validate(raw()),
    set,
    showErrors(errors) {
      for (const { field } of NUMBER_FIELDS) {
        const msg = errors[field];
        const el = input(field);
        const err = form.querySelector<HTMLElement>(`#${id}-${field}-err`)!;
        err.hidden = !msg;
        err.textContent = msg ?? '';
        if (msg) {
          el.setAttribute('aria-invalid', 'true');
          el.setAttribute('aria-describedby', `${id}-${field}-err ${id}-${field}-hint`);
        } else {
          el.removeAttribute('aria-invalid');
          el.setAttribute('aria-describedby', `${id}-${field}-hint`);
        }
      }
    },
    setTitle(text) {
      form.querySelector<HTMLElement>(`#${id}-title`)!.textContent = text;
    },
    focus: () => input('principal').focus(),
  };
}
