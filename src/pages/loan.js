import '@fontsource-variable/figtree/wght.css';
import '../styles/main.css';
import '../ui/menu.js';
import { h, clear, fillCurrencySelect } from '../lib/dom.js';
import { LOAN_DEFAULTS, LOAN_FREQUENCIES, compareExtra } from '../lib/loan.js';
import { describeMonths } from '../lib/offset.js';
import { CURRENCIES, currencyForLocale, currencySymbol, formatMoney, isSupportedCurrency } from '../lib/currency.js';
import { loadCurrency, saveCurrency } from '../lib/storage.js';

const $ = (id) => document.getElementById(id);
const storage = (() => { try { return window.localStorage; } catch { return undefined; } })();
const locale = navigator.language;
let currency = loadCurrency(storage, currencyForLocale(locale));
const money = (v) => formatMoney(v, currency, { decimals: 0 });
const moneyExact = (v) => formatMoney(v, currency, { decimals: 2 });
const FIELDS = ['loan', 'rate', 'years', 'frequency', 'extra'];

function init() {
  const q = new URLSearchParams(location.search);
  for (const f of LOAN_FREQUENCIES) $('frequency').append(h('option', { value: f.id, selected: f.id === (q.get('frequency') ?? LOAN_DEFAULTS.frequency) }, f.label));
  for (const f of ['loan', 'rate', 'years', 'extra']) $(f).value = q.get(f) ?? LOAN_DEFAULTS[f];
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
  $('sym1').textContent = sym;
  $('sym2').textContent = sym;
}

function render() {
  const r = compareExtra(Object.fromEntries(FIELDS.map((f) => [f, $(f).value])));
  const label = LOAN_FREQUENCIES.find((f) => f.id === r.inputs.frequency).label.toLowerCase();
  const stat = (t, v, main) => h('div', { class: `stat${main ? ' main' : ''}` }, h('dt', { text: t }), h('dd', { text: v }));
  clear($('stats')).append(
    stat(`Repayment (${label})`, moneyExact(r.repayment), true),
    stat('Interest saved by the extra', money(r.interestSaved)),
    stat('Loan ends sooner by', r.monthsSaved > 0 ? describeMonths(r.monthsSaved) : 'No change'),
    stat('Total interest, no extra', money(r.interestPlain)),
    stat('Total interest, with extra', money(r.interestExtra)));
  const link = new URLSearchParams({ loan: r.inputs.loan, rate: r.inputs.rate, years: r.inputs.years, currency });
  $('to-offset').href = `/mortgage-offset-calculator/?${link}`;
  $('summary').textContent = r.inputs.loan <= 0
    ? 'Enter a loan amount to see the result.'
    : r.inputs.extra > 0
      ? `Paying ${moneyExact(r.inputs.extra)} extra ${r.inputs.frequency === 'month' ? 'each month' : r.inputs.frequency === 'fortnight' ? 'each fortnight' : 'each week'} ends the loan in ${describeMonths(r.monthsExtra)} instead of ${describeMonths(r.monthsPlain)}, and saves ${money(r.interestSaved)} in interest.`
      : 'Add an extra repayment to see how much interest and time it saves.';
  clear($('table')).append(
    h('thead', {}, h('tr', {}, ['Year', 'Balance, no extra', 'Balance, with extra'].map((t) => h('th', { scope: 'col', text: t })))),
    h('tbody', {}, r.rows.map((d) => h('tr', {}, h('td', { text: String(d.year) }), h('td', { text: moneyExact(d.balancePlain) }), h('td', { text: moneyExact(d.balanceExtra) })))));
}

init();
