import '@fontsource-variable/figtree/wght.css';
import '../styles/main.css';
import '../ui/menu.js';
import { h, clear, fillCurrencySelect } from '../lib/dom.js';
import {
  PERIODS, COLUMNS, MAX_CATEGORIES, MAX_NAME_LENGTH, annualIncome, allocation, fillRemaining,
  weeklyEstimatePct, buildRows, parsePercent, parseAmount, cleanName, newId, periodById,
  sanitizeGrowth, growthActive, splitAmount, round2,
} from '../lib/budget.js';
import { PRESETS, SUGGESTIONS, presetById } from '../lib/presets.js';
import { exampleMonthlyIncome } from '../lib/example.js';
import { CURRENCIES, currencyForLocale, currencySymbol, formatMoney, currencyDecimals, isSupportedCurrency } from '../lib/currency.js';
import { buildCsv, importBudget, CSV_FILENAME } from '../lib/csv.js';
import { loadState, saveState, defaultState } from '../lib/storage.js';

const $ = (id) => document.getElementById(id);
const SERIES = ['--series-1', '--series-2', '--series-3', '--series-4', '--series-5', '--series-6', '--series-7', '--series-8'];
const colorFor = (i) => `var(${SERIES[i % SERIES.length]})`;
const UNALLOCATED_COLOR = '#b9c5d3';

const storage = (() => { try { return window.localStorage; } catch { return undefined; } })();
const locale = navigator.language;
const detected = currencyForLocale(locale);

let state = loadState(storage, detected);
// Budget-rule pages (such as /50-30-20-budget-calculator/) open with that rule's buckets.
// This is not saved until the visitor changes something, so a saved budget is not overwritten by a visit.
const forcedPreset = presetById(document.body.dataset.preset);
if (forcedPreset) state.categories = forcedPreset.categories.map((c) => ({ id: newId(), name: c.name, pct: c.pct }));
let horizon = 'year';
const estimates = new Map(); // category id -> [{ name, amount }]
const openEstimates = new Set();

const money = (v, opts) => formatMoney(v, state.currency, opts);
const annual = () => annualIncome(state.income, state.period);

function persist() { saveState(storage, state); }

/* ---------- income controls ---------- */

function renderIncomeControls() {
  $('income').value = state.income;
  const seg = clear($('period'));
  for (const p of PERIODS) {
    seg.append(h('label', {},
      h('input', { type: 'radio', name: 'period', value: p.id, checked: p.id === state.period }),
      h('span', { text: p.label })));
  }
  fillCurrencySelect($('currency'), CURRENCIES, state.currency);
  updateSymbol();
}

function updateSymbol() {
  $('income-symbol').textContent = currencySymbol(state.currency, locale);
}

$('income').addEventListener('input', (e) => {
  state.income = e.target.value;
  persist();
  renderResults();
});
$('income').addEventListener('blur', () => {
  const v = parseAmount(state.income);
  state.income = v ? String(v) : '';
  $('income').value = state.income;
  persist();
});
$('period').addEventListener('change', (e) => {
  if (e.target.name !== 'period') return;
  state.period = e.target.value;
  persist();
  renderResults();
});
$('currency').addEventListener('change', (e) => {
  state.currency = e.target.value;
  updateSymbol();
  persist();
  renderResults();
});

/* ---------- inflation and pay rises ---------- */

function renderGrowthControls() {
  $('payrise').value = state.growth.payRise || '';
  $('inflation').value = state.growth.inflation || '';
  const box = clear($('dollars'));
  for (const [value, label] of [[false, 'Future dollars'], [true, "Today's dollars"]]) {
    box.append(h('label', {},
      h('input', { type: 'radio', name: 'dollars', value: String(value), checked: state.growth.real === value }),
      h('span', { text: label })));
  }
  $('growth').open = growthActive(state.growth);
  if (growthActive(state.growth)) $('more').open = true;
}

function readGrowth() {
  state.growth = sanitizeGrowth({
    payRise: $('payrise').value,
    inflation: $('inflation').value,
    real: document.querySelector('input[name=dollars]:checked')?.value === 'true',
  });
  if (growthActive(state.growth)) $('more').open = true;
  persist();
  renderResults();
}
$('growth').addEventListener('input', readGrowth);
$('growth').addEventListener('change', readGrowth);

function growthNote() {
  const g = state.growth;
  if (!growthActive(g)) return 'Over-time figures assume your income stays the same.';
  const rise = g.payRise > 0 ? `a ${g.payRise}% pay rise each year` : 'no pay rise';
  const dollars = g.real
    ? `are shown in today's dollars${g.inflation > 0 ? ` after ${g.inflation}% inflation` : ''}`
    : 'are shown in future dollars';
  return `Over-time figures include ${rise} and ${dollars}.`;
}

/* ---------- presets and categories ---------- */

function renderPresets() {
  const box = clear($('presets'));
  for (const p of PRESETS) {
    box.append(h('button', {
      type: 'button', class: 'preset', title: p.description,
      onClick: () => applyPreset(p),
    }, h('strong', { text: p.name }), h('small', { text: p.description })));
  }
}

function applyPreset(preset) {
  state.categories = preset.categories.map((c) => ({ id: newId(), name: c.name, pct: c.pct }));
  estimates.clear();
  openEstimates.clear();
  persist();
  renderCategories();
  renderResults();
}

function addCategory(name) {
  const clean = cleanName(name);
  if (!clean || state.categories.length >= MAX_CATEGORIES) return;
  state.categories.push({ id: newId(), name: clean, pct: 0 });
  persist();
  renderCategories();
  renderResults();
}

function renderCategories() {
  const list = clear($('cat-list'));
  state.categories.forEach((c, i) => {
    const row = h('li', { class: 'cat-row', 'data-id': c.id },
      h('span', { class: 'swatch', style: `background:${colorFor(i)}` }),
      h('input', { class: 'name', value: c.name, maxlength: MAX_NAME_LENGTH, 'aria-label': `Name of bucket ${i + 1}`, 'data-field': 'name' }),
      h('div', { class: 'pct' },
        h('input', { value: String(c.pct), inputmode: 'decimal', 'aria-label': `Percent for ${c.name}`, 'data-field': 'pct' }),
        h('span', { 'aria-hidden': 'true', text: '%' })),
      h('span', { class: 'amt', 'data-amt': c.id }),
      h('div', { class: 'row-actions' },
        h('button', { type: 'button', class: 'icon-btn', 'data-action': 'estimate', title: 'Estimate from weekly spending', 'aria-label': `Estimate ${c.name} from weekly spending`, text: '≈' }),
        h('button', { type: 'button', class: 'icon-btn', 'data-action': 'remove', title: 'Remove', 'aria-label': `Remove ${c.name}`, text: '×' })));
    list.append(row);
    if (openEstimates.has(c.id)) row.append(estimatePanel(c));
  });
  const full = state.categories.length >= MAX_CATEGORIES;
  $('add-btn').disabled = full;
  $('new-name').disabled = full;
  $('new-name').placeholder = full ? `Limit of ${MAX_CATEGORIES} buckets reached` : 'Add a bucket, e.g. Holiday';
  renderSuggestions();
}

function renderSuggestions() {
  const used = new Set(state.categories.map((c) => c.name.toLowerCase()));
  const box = clear($('suggestions'));
  if (state.categories.length >= MAX_CATEGORIES) return;
  for (const s of SUGGESTIONS.filter((s) => !used.has(s.toLowerCase()))) {
    box.append(h('button', { type: 'button', class: 'chip', onClick: () => addCategory(s), text: `+ ${s}` }));
  }
}

const catById = (id) => state.categories.find((c) => c.id === id);

$('cat-list').addEventListener('input', (e) => {
  const row = e.target.closest('.cat-row');
  if (!row) return;
  const cat = catById(row.dataset.id);
  if (e.target.dataset.field === 'name') cat.name = e.target.value.slice(0, MAX_NAME_LENGTH);
  if (e.target.dataset.field === 'pct') cat.pct = parsePercent(e.target.value);
  persist();
  renderResults();
});

$('cat-list').addEventListener('change', (e) => {
  const row = e.target.closest('.cat-row');
  if (!row) return;
  const cat = catById(row.dataset.id);
  if (e.target.dataset.field === 'name') {
    cat.name = cleanName(e.target.value) || 'Bucket';
    e.target.value = cat.name;
  }
  if (e.target.dataset.field === 'pct') e.target.value = String(cat.pct);
  persist();
  renderResults();
});

$('cat-list').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const row = btn.closest('.cat-row');
  const id = row.dataset.id;
  if (btn.dataset.action === 'remove') {
    state.categories = state.categories.filter((c) => c.id !== id);
    estimates.delete(id);
    openEstimates.delete(id);
    persist();
    renderCategories();
    renderResults();
  } else if (btn.dataset.action === 'estimate') {
    if (openEstimates.has(id)) openEstimates.delete(id); else openEstimates.add(id);
    renderCategories();
    const input = $('cat-list').querySelector(`[data-id="${id}"] .est-add input`);
    input?.focus();
  }
});

$('add-form').addEventListener('submit', (e) => {
  e.preventDefault();
  addCategory($('new-name').value);
  $('new-name').value = '';
  $('new-name').focus();
});

$('reset').addEventListener('click', () => {
  state = { ...defaultState(state.currency), income: '' };
  renderGrowthControls();
  estimates.clear();
  openEstimates.clear();
  persist();
  renderIncomeControls();
  renderCategories();
  renderResults();
});

/* ---------- weekly spending estimate ---------- */

function estimatePanel(cat) {
  const items = estimates.get(cat.id) ?? [];
  const total = items.reduce((s, i) => s + i.amount, 0);
  const pct = weeklyEstimatePct(total, annual());
  const name = h('input', { placeholder: 'Item, e.g. Rent', 'aria-label': 'Item name', maxlength: 40 });
  const amount = h('input', { placeholder: 'Per week', inputmode: 'decimal', 'aria-label': 'Amount per week' });
  const add = () => {
    const a = parseAmount(amount.value);
    if (!a) { amount.focus(); return; }
    estimates.set(cat.id, [...items, { name: cleanName(name.value) || 'Item', amount: a }]);
    renderCategories();
    $('cat-list').querySelector(`[data-id="${cat.id}"] .est-add input`)?.focus();
  };
  return h('div', { class: 'estimate' },
    h('h4', { text: `Estimate ${cat.name} from weekly spending` }),
    h('p', { class: 'hint', text: 'List what you expect to spend in a week. The share is worked out against your weekly income.' }),
    h('ul', { class: 'est-items' }, items.map((it, idx) => h('li', {},
      h('span', { text: `${it.name}: ${money(it.amount)}` }),
      h('button', {
        type: 'button', class: 'btn-sm', text: 'Remove', 'aria-label': `Remove ${it.name}`,
        onClick: () => { estimates.set(cat.id, items.filter((_, j) => j !== idx)); renderCategories(); },
      })))),
    h('div', { class: 'est-add' }, name, amount, h('button', { type: 'button', class: 'btn-sm', text: 'Add', onClick: add })),
    h('p', { class: 'est-total' },
      h('span', { text: `${money(total)} a week${annual() > 0 ? ` is ${pct}% of income` : ''}` }),
      h('button', {
        type: 'button', class: 'btn-sm', text: `Use ${pct}%`, disabled: !(pct > 0),
        onClick: () => { cat.pct = pct; persist(); renderCategories(); renderResults(); },
      })));
}

/* ---------- results ---------- */

function renderAllocation() {
  const a = allocation(state.categories);
  const bar = clear($('alloc-bar'));
  const scale = Math.max(100, a.total);
  state.categories.forEach((c, i) => {
    if (c.pct > 0) bar.append(h('span', { style: `width:${(c.pct / scale) * 100}%;background:${colorFor(i)}` }));
  });
  const status = $('alloc-status');
  clear(status);
  status.className = 'alloc-status';
  if (a.over) {
    status.classList.add('bad');
    status.append(`Over by ${Math.abs(a.remaining)}%. Reduce a bucket so the total is 100%.`);
  } else if (a.complete) {
    status.classList.add('ok');
    status.append('All 100% assigned.');
  } else {
    status.append(`${a.remaining}% left to assign.`);
    if (state.categories.length) {
      const select = h('select', { 'aria-label': 'Put the remaining share in a bucket', class: 'btn-sm' },
        h('option', { value: '' }, 'Put it in…'),
        state.categories.map((c) => h('option', { value: c.id }, c.name)));
      select.addEventListener('change', () => {
        if (!select.value) return;
        state.categories = fillRemaining(state.categories, select.value);
        persist();
        renderCategories();
        renderResults();
      });
      status.append(' ', select);
    }
  }
}

function tableHead(cols) {
  return h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Bucket' }), cols.map((c) => h('th', { scope: 'col', text: c.label }))));
}

function renderTable(table, cols, built) {
  clear(table);
  const fmt = (col, v) => money(v, { decimals: ['day', 'week', 'fortnight', 'month'].includes(col.id) ? undefined : 0 });
  table.append(
    tableHead(cols),
    h('tbody', {}, built.rows.map((r) => h('tr', { class: r.muted ? 'muted' : '' },
      h('td', { text: r.name || 'Untitled' }),
      cols.map((c) => h('td', { text: fmt(c, r.amounts[c.id]) }))))),
    h('tfoot', {}, h('tr', {}, h('td', { text: 'Total' }), cols.map((c) => h('td', { text: fmt(c, built.totals.amounts[c.id]) })))));
}

const VIEWS = [['table', 'Table'], ['plan', 'Pay day transfers'], ['chart', 'Chart']];
let view = 'table';

function renderViews() {
  const box = clear($('view'));
  for (const [id, label] of VIEWS) {
    box.append(h('label', {},
      h('input', { type: 'radio', name: 'view', value: id, checked: id === view }),
      h('span', { text: label })));
  }
  for (const [id] of VIEWS) $(`panel-${id}`).hidden = id !== view;
}

$('view').addEventListener('change', (e) => {
  view = e.target.value;
  for (const [id] of VIEWS) $(`panel-${id}`).hidden = id !== view;
});

// Printing shows the table and the pay day transfers, with the extra figures opened.
let moreWasOpen = false;
window.addEventListener('beforeprint', () => { moreWasOpen = $('more').open; $('more').open = true; });
window.addEventListener('afterprint', () => { $('more').open = moreWasOpen; });

function renderHorizons() {
  const box = clear($('horizon'));
  for (const c of COLUMNS) {
    box.append(h('label', {},
      h('input', { type: 'radio', name: 'horizon', value: c.id, checked: c.id === horizon }),
      h('span', { text: c.label })));
  }
}

$('horizon').addEventListener('change', (e) => {
  horizon = e.target.value;
  renderResults();
});

function renderBars(built) {
  const col = COLUMNS.find((c) => c.id === horizon);
  const list = clear($('bars'));
  built.rows.forEach((r, i) => {
    const color = r.id === 'unallocated' ? UNALLOCATED_COLOR : colorFor(i);
    list.append(h('li', { class: 'bar-row' },
      h('span', { class: 'bar-name', text: r.name || 'Untitled', title: r.name }),
      h('span', { class: 'bar-track', 'aria-hidden': 'true' }, h('span', { class: 'bar-fill', style: `display:block;width:${Math.min(100, r.pct)}%;min-width:${r.pct > 0 ? 3 : 0}px;background:${color}` })),
      h('span', { class: 'bar-val' }, money(r.amounts[horizon], { decimals: ['day', 'week', 'fortnight', 'month'].includes(horizon) ? undefined : 0 }), h('small', { text: `${r.pct}%` }))));
  });
  $('bars-h').textContent = `Where it goes: ${col.label.toLowerCase()}`;
}

function planRows() {
  const pay = parseAmount(state.income);
  const decimals = currencyDecimals(state.currency);
  const cats = state.categories.filter((c) => c.pct > 0);
  const parts = splitAmount(pay, cats.map((c) => c.pct), decimals);
  const rows = cats.map((c, i) => ({ cat: c, amount: parts[i] }));
  const assigned = parts.reduce((a, b) => a + b, 0);
  const left = allocation(state.categories).remaining > 0 ? round2(pay - assigned) : 0;
  return { pay, rows, left, decimals };
}

function renderPlan() {
  const { pay, rows, left, decimals } = planRows();
  const period = periodById(state.period);
  if (!(pay > 0 && rows.length)) { clear($('plan')); return; }
  $('plan-intro').textContent = `Each ${period.id} when you are paid ${money(pay)}, move these amounts into separate accounts or envelopes.`;
  const list = clear($('plan'));
  for (const { cat, amount } of rows) {
    const idx = state.categories.indexOf(cat);
    const link = `/compound-interest/?${new URLSearchParams({ initial: '0', deposit: String(amount), frequency: state.period, currency: state.currency })}`;
    list.append(h('li', { class: 'plan-row' },
      h('span', { class: 'swatch', style: `background:${colorFor(idx)}` }),
      h('span', { class: 'plan-name', text: cat.name || 'Untitled' }),
      h('span', { class: 'plan-amt', text: money(amount, { decimals }) }),
      h('a', { class: 'plan-link no-print', href: link, 'aria-label': `See ${cat.name} grow over time`, text: 'Grow it' })));
  }
  if (left > 0) {
    list.append(h('li', { class: 'plan-row muted' },
      h('span', { class: 'swatch', style: `background:${UNALLOCATED_COLOR}` }),
      h('span', { class: 'plan-name', text: 'Left in your main account' }),
      h('span', { class: 'plan-amt', text: money(left, { decimals }) }), h('span')));
  }
}

function planText() {
  const { pay, rows, left, decimals } = planRows();
  const lines = [`Pay day transfers (${money(pay)} per ${state.period})`];
  for (const { cat, amount } of rows) lines.push(`${cat.name}: ${money(amount, { decimals })}`);
  if (left > 0) lines.push(`Left in main account: ${money(left, { decimals })}`);
  return lines.join('\n');
}

$('copy-plan').addEventListener('click', async () => {
  const btn = $('copy-plan');
  try {
    await navigator.clipboard.writeText(planText());
    btn.textContent = 'Copied';
  } catch {
    btn.textContent = 'Copy failed';
  }
  setTimeout(() => { btn.textContent = 'Copy as text'; }, 1800);
});

function renderPrintHead() {
  const period = periodById(state.period);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date());
  const head = clear($('print-head'));
  head.append(
    h('p', { class: 'print-title', text: 'My budget' }),
    h('p', { text: `Income after tax: ${money(parseAmount(state.income))} ${period.label.toLowerCase()} (${state.currency}). Printed ${date}.` }));
}

function renderExample() {
  const monthly = exampleMonthlyIncome(state.currency);
  const built = buildRows(state.categories, monthly * 12);
  $('example-title').textContent = `Example: ${money(monthly, { decimals: 0 })} a month after tax`;
  renderTable($('table-example'), COLUMNS.filter((c) => c.id === 'month' || c.id === 'year'), built);
}

$('use-example').addEventListener('click', () => {
  state.income = String(exampleMonthlyIncome(state.currency));
  state.period = 'month';
  persist();
  renderIncomeControls();
  renderResults();
});

function renderResults() {
  renderAllocation();
  const yearly = annual();
  const period = periodById(state.period);
  document.querySelectorAll('[data-amt]').forEach((el) => {
    const cat = catById(el.dataset.amt);
    el.textContent = yearly > 0 ? `${money((yearly / period.perYear) * (cat.pct / 100))} per ${period.id}` : '';
  });
  const has = yearly > 0 && state.categories.length > 0;
  const showExample = yearly === 0 && state.categories.length > 0;
  $('empty-note').hidden = has || showExample;
  $('example').hidden = !showExample;
  if (showExample) renderExample();
  $('results').hidden = !has;
  $('download').disabled = !has;
  $('print').disabled = !has;
  renderPlan();
  renderPrintHead();
  if (!has) return;
  const built = buildRows(state.categories, yearly, state.growth);
  $('growth-note').textContent = growthNote();
  const mainIds = [...new Set([period.id, 'month', 'year'])];
  renderTable($('table-main'), COLUMNS.filter((c) => mainIds.includes(c.id)), built);
  renderTable($('table-short'), COLUMNS.slice(0, 5), built);
  renderTable($('table-long'), COLUMNS.slice(5), built);
  renderBars(built);
}

$('download').addEventListener('click', () => {
  const built = buildRows(state.categories, annual(), state.growth);
  const note = growthActive(state.growth) ? (state.growth.real ? "today's dollars" : 'with pay rises') : '';
  const blob = new Blob(['\uFEFF', buildCsv(built, state.currency, note)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: CSV_FILENAME });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

$('print').addEventListener('click', () => window.print());

/* ---------- import ---------- */

const MAX_IMPORT_BYTES = 200 * 1024;

function importMessage(text, bad) {
  const el = $('import-msg');
  el.textContent = text;
  el.className = `import-msg no-print${bad ? ' bad' : ''}`;
}

$('import-btn').addEventListener('click', () => $('import-file').click());
$('import-file').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  if (file.size > MAX_IMPORT_BYTES) { importMessage('That file is too large to be a budget from this site.', true); return; }
  const result = importBudget(await file.text());
  if (!result.ok) { importMessage(result.error, true); return; }
  state.categories = result.categories;
  if (result.currency && isSupportedCurrency(result.currency)) state.currency = result.currency;
  if (result.annual) state.income = String(round2(result.annual / periodById(state.period).perYear));
  estimates.clear();
  openEstimates.clear();
  persist();
  renderIncomeControls();
  renderCategories();
  renderResults();
  importMessage(`Imported ${result.categories.length} ${result.categories.length === 1 ? 'bucket' : 'buckets'}${result.annual ? ' and your income' : ''}. Check the pay period above matches how you are paid.`, false);
});

/* ---------- start ---------- */

renderIncomeControls();
renderGrowthControls();
renderPresets();
renderCategories();
renderHorizons();
renderViews();
renderResults();
