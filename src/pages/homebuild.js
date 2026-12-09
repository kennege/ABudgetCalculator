import '@fontsource-variable/figtree/wght.css';
import '../styles/main.css';
import '../ui/menu.js';
import { h, clear, fillCurrencySelect } from '../lib/dom.js';
import { BUILD_DEFAULTS, BUILD_LINES, estimateBuild } from '../lib/homebuild.js';
import { CURRENCIES, currencyForLocale, currencySymbol, formatMoney, isSupportedCurrency } from '../lib/currency.js';
import { loadCurrency, saveCurrency } from '../lib/storage.js';

const $ = (id) => document.getElementById(id);
const storage = (() => { try { return window.localStorage; } catch { return undefined; } })();
const locale = navigator.language;
let currency = loadCurrency(storage, currencyForLocale(locale));
const money = (v) => formatMoney(v, currency, { decimals: 0 });
const SYMBOL_IDS = [];

function init() {
  for (const k of ['area', 'rate', 'contingency']) $(k).value = BUILD_DEFAULTS[k];
  $('quote').value = '';
  const box = $('lines');
  for (const l of BUILD_LINES) {
    const id = `line-${l.id}`;
    const sym = `sym-${l.id}`;
    SYMBOL_IDS.push(sym);
    box.append(h('div', {},
      h('label', { class: 'field-label', for: id, text: l.label }),
      h('div', { class: 'money' }, h('span', { class: 'money-symbol', id: sym, 'aria-hidden': 'true' }), h('input', { id, inputmode: 'decimal', value: String(l.fallback) })),
      h('span', { class: 'hint', text: l.hint })));
  }
  const q = new URLSearchParams(location.search);
  if (isSupportedCurrency(q.get('currency'))) currency = q.get('currency');
  fillCurrencySelect($('currency'), CURRENCIES, currency);
  updateSymbols();
  document.querySelectorAll('input').forEach((el) => el.addEventListener('input', render));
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
  for (const id of ['sym1', 'sym2', ...SYMBOL_IDS]) $(id).textContent = sym;
}

function read() {
  return {
    area: $('area').value,
    rate: $('rate').value,
    quote: $('quote').value,
    contingency: $('contingency').value,
    lines: Object.fromEntries(BUILD_LINES.map((l) => [l.id, $(`line-${l.id}`).value])),
  };
}

function render() {
  const r = estimateBuild(read());
  const stat = (label, value, main) => h('div', { class: `stat${main ? ' main' : ''}` }, h('dt', { text: label }), h('dd', { text: value }));
  clear($('stats')).append(
    stat('Estimated total', money(r.total), true),
    stat('Per m² of floor area', r.perArea > 0 ? money(r.perArea) : 'n/a'),
    stat('Costs outside the build price', money(r.outsideContract)),
    stat(`Contingency (${r.inputs.contingency}%)`, money(r.contingency)));
  const pct = (v) => `${v.toFixed(1)}%`;
  const rows = r.items.map((i) => h('tr', {}, h('td', { text: i.label }), h('td', { text: money(i.amount) }), h('td', { text: pct(i.share) })));
  rows.push(h('tr', {}, h('td', { text: `Contingency (${r.inputs.contingency}%)` }), h('td', { text: money(r.contingency) }), h('td', { text: pct(r.total > 0 ? (r.contingency / r.total) * 100 : 0) })));
  const table = clear($('table'));
  table.append(
    h('thead', {}, h('tr', {}, ['Cost', 'Amount', 'Share of total'].map((t) => h('th', { scope: 'col', text: t })))),
    h('tbody', {}, rows),
    h('tfoot', {}, h('tr', {}, h('td', { text: 'Total' }), h('td', { text: money(r.total) }), h('td', { text: '100%' }))));
}

init();
