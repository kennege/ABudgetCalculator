import '@fontsource-variable/figtree/wght.css';
import '../styles/main.css';
import { h, clear, fillCurrencySelect } from '../lib/dom.js';
import { FREQUENCIES, DEFAULTS, projectGrowth, normalizeInputs } from '../lib/compound.js';
import { CURRENCIES, currencyForLocale, currencySymbol, formatMoney } from '../lib/currency.js';
import { niceTicks, shortNumber, labelYears } from '../lib/chart.js';
import { loadCurrency, saveCurrency } from '../lib/storage.js';

const $ = (id) => document.getElementById(id);
const storage = (() => { try { return window.localStorage; } catch { return undefined; } })();
const locale = navigator.language;
let currency = loadCurrency(storage, currencyForLocale(locale));

const money = (v) => formatMoney(v, currency, { decimals: 0 });
const moneyExact = (v) => formatMoney(v, currency, { decimals: 2 });

const SVG_NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const k of kids) if (k != null) el.append(k);
  return el;
};

function init() {
  $('initial').value = DEFAULTS.initial;
  $('deposit').value = DEFAULTS.deposit;
  $('years').value = DEFAULTS.years;
  $('rate').value = DEFAULTS.rate;
  const freq = $('frequency');
  for (const f of FREQUENCIES) freq.append(h('option', { value: f.id, selected: f.id === DEFAULTS.frequency }, f.label));
  fillCurrencySelect($('currency'), CURRENCIES, currency);
  updateSymbols();
  $('form').addEventListener('input', render);
  $('currency').addEventListener('change', (e) => {
    currency = e.target.value;
    saveCurrency(storage, currency);
    updateSymbols();
    render();
  });
  render();
}

function updateSymbols() {
  const sym = currencySymbol(currency, locale);
  $('sym1').textContent = sym;
  $('sym2').textContent = sym;
}

function readInputs() {
  return normalizeInputs({
    initial: $('initial').value,
    deposit: $('deposit').value,
    frequency: $('frequency').value,
    years: $('years').value,
    rate: $('rate').value,
  });
}

function render() {
  const inputs = readInputs();
  const data = projectGrowth(inputs);
  const last = data[data.length - 1];
  renderStats(inputs, last);
  renderChart(inputs, data);
  renderTable(data);
}

function renderStats(inputs, last) {
  const paidIn = inputs.initial + last.deposits;
  const stat = (label, value, main) => h('div', { class: `stat${main ? ' main' : ''}` }, h('dt', { text: label }), h('dd', { text: value }));
  const box = clear($('stats'));
  box.append(
    stat(`Balance after ${last.year} ${last.year === 1 ? 'year' : 'years'}`, money(last.total), true),
    stat('You paid in', money(paidIn)),
    stat('Interest earned', money(last.interest)));
}

function renderChart(inputs, data) {
  const W = 720, H = 340, L = 56, R = 12, T = 12, B = 44;
  const pw = W - L - R, ph = H - T - B;
  const max = Math.max(...data.map((d) => d.total));
  const { ticks, top } = niceTicks(max, 4);
  const y = (v) => T + ph - (v / top) * ph;
  const slot = pw / data.length;
  const bw = Math.max(2, slot * 0.72);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Bar chart of your balance by year, reaching ${money(data.at(-1).total)} after ${data.length} years. The same numbers are in the table below.` });

  for (const t of ticks) {
    svg.append(
      s('line', { class: 'grid', x1: L, x2: W - R, y1: y(t), y2: y(t) }),
      Object.assign(s('text', { x: L - 8, y: y(t) + 4, 'text-anchor': 'end' }), { textContent: shortNumber(t) }));
  }
  data.forEach((d, i) => {
    const x = L + i * slot + (slot - bw) / 2;
    const paid = inputs.initial + d.deposits;
    const gap = 2;
    const paidH = Math.max(0, (paid / top) * ph);
    const intH = Math.max(0, (d.interest / top) * ph);
    const g = s('g', {});
    g.append(s('title', {}, document.createTextNode(`Year ${d.year}: balance ${moneyExact(d.total)}, paid in ${moneyExact(paid)}, interest ${moneyExact(d.interest)}`)));
    g.append(s('rect', { class: 'hit', x: L + i * slot, y: T, width: slot, height: ph, fill: 'transparent' }));
    g.append(s('rect', { x, y: T + ph - paidH, width: bw, height: paidH, fill: 'var(--series-1)' }));
    if (intH > 0.5) g.append(s('rect', { x, y: T + ph - paidH - intH - gap, width: bw, height: intH, fill: 'var(--series-3)', rx: 2 }));
    svg.append(g);
  });
  for (const yr of labelYears(data.length, 12)) {
    const cx = L + (yr - 1) * slot + slot / 2;
    svg.append(Object.assign(s('text', { x: cx, y: H - 24, 'text-anchor': 'middle' }), { textContent: String(yr) }));
  }
  svg.append(Object.assign(s('text', { x: L + pw / 2, y: H - 4, 'text-anchor': 'middle' }), { textContent: 'Years' }));
  clear($('chart')).append(svg);
}

function renderTable(data) {
  const table = clear($('table'));
  table.append(
    h('thead', {}, h('tr', {}, ['Year', 'Paid in', 'Interest', 'Balance'].map((t) => h('th', { scope: 'col', text: t })))),
    h('tbody', {}, data.map((d) => h('tr', {},
      h('td', { text: String(d.year) }),
      h('td', { text: moneyExact(d.deposits + readInputs().initial) }),
      h('td', { text: moneyExact(d.interest) }),
      h('td', { text: moneyExact(d.total) })))));
}

init();
