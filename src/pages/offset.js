import '@fontsource-variable/figtree/wght.css';
import '../styles/main.css';
import '../ui/menu.js';
import { h, clear, fillCurrencySelect } from '../lib/dom.js';
import { OFFSET_DEFAULTS, compareOffset, describeMonths } from '../lib/offset.js';
import { CURRENCIES, currencyForLocale, currencySymbol, formatMoney, isSupportedCurrency } from '../lib/currency.js';
import { loadCurrency, saveCurrency } from '../lib/storage.js';

const $ = (id) => document.getElementById(id);
const storage = (() => { try { return window.localStorage; } catch { return undefined; } })();
const locale = navigator.language;
let currency = loadCurrency(storage, currencyForLocale(locale));
const money = (v) => formatMoney(v, currency, { decimals: 0 });
const moneyExact = (v) => formatMoney(v, currency, { decimals: 2 });
const FIELDS = ['loan', 'rate', 'years', 'offset', 'monthlyAdd'];

function init() {
  const q = new URLSearchParams(location.search);
  for (const f of FIELDS) $(f).value = q.get(f) ?? OFFSET_DEFAULTS[f];
  if (isSupportedCurrency(q.get('currency'))) currency = q.get('currency');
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
  for (const id of ['sym1', 'sym2', 'sym3']) $(id).textContent = sym;
}

function render() {
  const r = compareOffset(Object.fromEntries(FIELDS.map((f) => [f, $(f).value])));
  const stat = (label, value, main) => h('div', { class: `stat${main ? ' main' : ''}` }, h('dt', { text: label }), h('dd', { text: value }));
  clear($('stats')).append(
    stat('Interest saved', money(r.interestSaved), true),
    stat('Loan ends sooner by', r.monthsSaved > 0 ? describeMonths(r.monthsSaved) : 'No change'),
    stat('Monthly repayment', moneyExact(r.payment)),
    stat('Interest with the offset', money(r.interestWith)),
    stat('Interest without it', money(r.interestWithout)));
  const link = new URLSearchParams({ loan: r.inputs.loan, rate: r.inputs.rate, years: r.inputs.years, currency });
  $('to-loan').href = `/loan-repayment-calculator/?${link}`;
  $('summary').textContent = r.inputs.loan <= 0
    ? 'Enter a loan amount to see the result.'
    : r.interestSaved > 0
      ? `With ${money(r.inputs.offset)} in the offset, the loan would be paid off in ${describeMonths(r.monthsWith)} instead of ${describeMonths(r.monthsWithout)}, and cost ${money(r.interestSaved)} less in interest.`
      : 'With nothing in the offset account, the loan runs for its full term and costs the same interest.';
  const table = clear($('table'));
  table.append(
    h('thead', {}, h('tr', {}, ['Year', 'Balance without offset', 'Balance with offset', 'Offset balance'].map((t) => h('th', { scope: 'col', text: t })))),
    h('tbody', {}, r.rows.map((d) => h('tr', {},
      h('td', { text: String(d.year) }),
      h('td', { text: moneyExact(d.balanceWithout) }),
      h('td', { text: moneyExact(d.balanceWith) }),
      h('td', { text: moneyExact(d.offset) })))));
}

init();
