import '@fontsource-variable/figtree/wght.css';
import '../styles/main.css';
import '../ui/menu.js';
import { h, clear, fillCurrencySelect } from '../lib/dom.js';
import { RB_DEFAULTS, compareRentBuy } from '../lib/rentbuy.js';
import { CURRENCIES, currencyForLocale, currencySymbol, formatMoney, isSupportedCurrency } from '../lib/currency.js';
import { loadCurrency, saveCurrency } from '../lib/storage.js';

const $ = (id) => document.getElementById(id);
const storage = (() => { try { return window.localStorage; } catch { return undefined; } })();
const locale = navigator.language;
let currency = loadCurrency(storage, currencyForLocale(locale));
const money = (v) => formatMoney(v, currency, { decimals: 0 });
const FIELDS = Object.keys(RB_DEFAULTS);

function init() {
  const q = new URLSearchParams(location.search);
  for (const f of FIELDS) $(f).value = q.get(f) ?? RB_DEFAULTS[f];
  if (isSupportedCurrency(q.get('currency'))) currency = q.get('currency');
  fillCurrencySelect($('currency'), CURRENCIES, currency);
  updateSymbols();
  for (const id of ['form', 'form2']) $(id).addEventListener('input', render);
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
  const r = compareRentBuy(Object.fromEntries(FIELDS.map((f) => [f, $(f).value])));
  const y = r.inputs.years;
  const stat = (t, v, main) => h('div', { class: `stat${main ? ' main' : ''}` }, h('dt', { text: t }), h('dd', { text: v }));
  clear($('stats')).append(
    stat(r.buyingWins ? 'Buying ahead by' : 'Renting ahead by', money(Math.abs(r.ahead)), true),
    stat(`Buying: worth after ${y} years`, money(r.buyNet)),
    stat(`Renting: investments after ${y} years`, money(r.rentNet)),
    stat('Cash needed upfront to buy', money(r.upfront)),
    stat('Mortgage repayment per month', money(r.repayment)));
  $('summary').textContent = r.inputs.price <= 0
    ? 'Enter a home price to see the result.'
    : `After ${y} ${y === 1 ? 'year' : 'years'}, ${r.buyingWins ? 'buying' : 'renting'} leaves you ${money(Math.abs(r.ahead))} better off with these assumptions. ${r.breakeven == null ? `Buying does not catch up with renting within ${y} years.` : `Buying first pulls ahead in year ${r.breakeven}.`}`;
  clear($('table')).append(
    h('thead', {}, h('tr', {}, ['Year', 'Home value', 'Loan owing', 'Buying: worth', 'Renting: investments', 'Buying minus renting'].map((t) => h('th', { scope: 'col', text: t })))),
    h('tbody', {}, r.rows.map((d) => h('tr', {}, [d.year, ...[d.homeValue, d.loan, d.buyNet, d.rentNet, d.ahead].map(money)].map((t) => h('td', { text: String(t) }))))));
}

init();
