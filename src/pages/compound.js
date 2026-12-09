import '@fontsource-variable/figtree/wght.css';
import '../styles/main.css';
import '../ui/menu.js';
import { h, clear, fillCurrencySelect } from '../lib/dom.js';
import { FREQUENCIES, DEFAULTS, projectGrowth, normalizeInputs } from '../lib/compound.js';
import { CURRENCIES, currencyForLocale, currencySymbol, formatMoney } from '../lib/currency.js';
import { stackedBarChart } from '../ui/stackedChart.js';
import { isSupportedCurrency } from '../lib/currency.js';
import { loadCurrency, saveCurrency } from '../lib/storage.js';

const $ = (id) => document.getElementById(id);
const storage = (() => { try { return window.localStorage; } catch { return undefined; } })();
const locale = navigator.language;
let currency = loadCurrency(storage, currencyForLocale(locale));

const money = (v) => formatMoney(v, currency, { decimals: 0 });
const moneyExact = (v) => formatMoney(v, currency, { decimals: 2 });

function init() {
  // Values can be passed in the link, for example from the budget page.
  const q = new URLSearchParams(location.search);
  const start = {
    initial: q.get('initial') ?? DEFAULTS.initial,
    deposit: q.get('deposit') ?? DEFAULTS.deposit,
    years: q.get('years') ?? DEFAULTS.years,
    rate: q.get('rate') ?? DEFAULTS.rate,
    frequency: FREQUENCIES.some((f) => f.id === q.get('frequency')) ? q.get('frequency') : DEFAULTS.frequency,
  };
  if (isSupportedCurrency(q.get('currency'))) currency = q.get('currency');
  $('initial').value = start.initial;
  $('deposit').value = start.deposit;
  $('years').value = start.years;
  $('rate').value = start.rate;
  const freq = $('frequency');
  for (const f of FREQUENCIES) freq.append(h('option', { value: f.id, selected: f.id === start.frequency }, f.label));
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
  stackedBarChart($('chart'), inputs.initial, data, { money, exact: moneyExact });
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
