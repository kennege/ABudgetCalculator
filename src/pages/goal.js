import '@fontsource-variable/figtree/wght.css';
import '../styles/main.css';
import '../ui/menu.js';
import { h, clear, fillCurrencySelect } from '../lib/dom.js';
import { FREQUENCIES, normalizeInputs, projectGrowth } from '../lib/compound.js';
import { GOAL_DEFAULTS, requiredDeposit, yearsToReach } from '../lib/goal.js';
import { annualIncome, periodById, round2 } from '../lib/budget.js';
import { CURRENCIES, currencyForLocale, currencySymbol, formatMoney, isSupportedCurrency } from '../lib/currency.js';
import { stackedBarChart } from '../ui/stackedChart.js';
import { loadState, loadCurrency, saveCurrency } from '../lib/storage.js';

const $ = (id) => document.getElementById(id);
const storage = (() => { try { return window.localStorage; } catch { return undefined; } })();
const locale = navigator.language;
let currency = loadCurrency(storage, currencyForLocale(locale));
const saved = loadState(storage, currency);
const savedAnnual = annualIncome(saved.income, saved.period);

const money = (v) => formatMoney(v, currency, { decimals: 0 });
const exact = (v) => formatMoney(v, currency, { decimals: 2 });
const freqUnit = (id) => id; // ids are the unit names: year, month, fortnight, week, day

function readRaw() {
  return {
    goal: $('goal').value,
    initial: $('initial').value,
    years: $('years').value,
    rate: $('rate').value,
    frequency: $('frequency').value,
  };
}

function init() {
  const q = new URLSearchParams(location.search);
  const start = {
    goal: q.get('goal') ?? GOAL_DEFAULTS.goal,
    initial: q.get('initial') ?? GOAL_DEFAULTS.initial,
    years: q.get('years') ?? GOAL_DEFAULTS.years,
    rate: q.get('rate') ?? GOAL_DEFAULTS.rate,
    frequency: FREQUENCIES.some((f) => f.id === q.get('frequency')) ? q.get('frequency') : GOAL_DEFAULTS.frequency,
  };
  if (isSupportedCurrency(q.get('currency'))) currency = q.get('currency');
  for (const k of ['goal', 'initial', 'years', 'rate']) $(k).value = start[k];
  for (const f of FREQUENCIES) $('frequency').append(h('option', { value: f.id, selected: f.id === start.frequency }, f.label));
  fillCurrencySelect($('currency'), CURRENCIES, currency);
  updateSymbols();
  setupBudget();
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

/* ---- link to the saved budget ---- */

function bucketAmount(cat) {
  return (savedAnnual / periodById(saved.period).perYear) * (cat.pct / 100);
}

function setupBudget() {
  const usable = saved.categories.filter((c) => c.pct > 0);
  if (!(savedAnnual > 0) || !usable.length) return;
  $('budget-card').hidden = false;
  const sel = clear($('bucket'));
  sel.append(h('option', { value: '' }, 'Choose a bucket…'));
  for (const c of usable) sel.append(h('option', { value: c.id }, `${c.name} (${c.pct}%)`));
  sel.addEventListener('change', () => {
    if (sel.value) {
      // Compare on the bucket's own pay cycle and currency, so the numbers line up.
      $('frequency').value = saved.period;
      currency = saved.currency;
      $('currency').value = currency;
      updateSymbols();
    }
    render();
  });
}

function renderCompare(needed) {
  const out = $('compare');
  const cat = saved.categories.find((c) => c.id === $('bucket').value);
  if (!cat || !(savedAnnual > 0)) { out.textContent = ''; return; }
  const raw = readRaw();
  const amount = bucketAmount(cat);
  const per = freqUnit(saved.period);
  const years = yearsToReach({ ...raw, deposit: amount, frequency: saved.period });
  const parts = [`Your ${cat.name} bucket puts aside ${exact(amount)} per ${per}.`];
  if (years === 0) parts.push('You already have enough saved for this goal.');
  else if (years === null) parts.push('At that rate it would take more than 50 years to reach this goal.');
  else {
    parts.push(`At that rate you would reach the goal in ${years} ${years === 1 ? 'year' : 'years'}.`);
    const target = normalizeInputs(raw).years;
    if (years > target) parts.push(`That is ${years - target} ${years - target === 1 ? 'year' : 'years'} after your ${target}-year target.`);
  }
  if (!needed.alreadyThere && raw.frequency === saved.period) {
    const gap = round2(needed.perPeriod - amount);
    parts.push(gap > 0.004 ? `To hit your target you need ${exact(needed.perPeriod)} per ${per}, which is ${exact(gap)} more.` : `That covers the ${exact(needed.perPeriod)} per ${per} you need for your target.`);
  }
  out.textContent = parts.join(' ');
}

/* ---- results ---- */

function render() {
  const raw = readRaw();
  const norm = normalizeInputs(raw);
  const need = requiredDeposit(raw);
  const unit = freqUnit(norm.frequency);
  const stat = (label, value, main) => h('div', { class: `stat${main ? ' main' : ''}` }, h('dt', { text: label }), h('dd', { text: value }));
  const box = clear($('stats'));
  box.append(
    stat(`Put aside each ${unit}`, need.goal > 0 ? exact(need.perPeriod) : '—', true),
    stat('You would pay in', need.goal > 0 ? money(need.paidIn) : '—'),
    stat('Interest would add', need.goal > 0 ? money(need.interest) : '—'));
  const note = $('done-note');
  note.hidden = !need.alreadyThere;
  note.textContent = need.alreadyThere ? `What you have saved already grows to ${money(need.goal)} or more within ${norm.years} ${norm.years === 1 ? 'year' : 'years'}, so you do not need to save more.` : '';
  const chartBox = $('chart');
  if (need.goal > 0) {
    const data = projectGrowth({ ...norm, deposit: need.perPeriod });
    stackedBarChart(chartBox, norm.initial, data, { money, exact });
  } else {
    clear(chartBox);
  }
  const link = new URLSearchParams({
    initial: String(norm.initial), deposit: String(round2(need.perPeriod)), frequency: norm.frequency,
    years: String(norm.years), rate: String(norm.rate), currency,
  });
  $('grow-link').href = `/compound-interest/?${link}`;
  renderCompare(need);
}

init();
