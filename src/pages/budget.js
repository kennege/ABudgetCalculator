import '@fontsource-variable/figtree/wght.css';
import '../styles/main.css';
import { h, clear, fillCurrencySelect } from '../lib/dom.js';
import {
  PERIODS, COLUMNS, MAX_CATEGORIES, MAX_NAME_LENGTH, annualIncome, allocation, fillRemaining,
  weeklyEstimatePct, buildRows, parsePercent, parseAmount, cleanName, newId, periodById,
} from '../lib/budget.js';
import { PRESETS, SUGGESTIONS } from '../lib/presets.js';
import { CURRENCIES, currencyForLocale, currencySymbol, formatMoney } from '../lib/currency.js';
import { buildCsv, CSV_FILENAME } from '../lib/csv.js';
import { loadState, saveState, defaultState } from '../lib/storage.js';

const $ = (id) => document.getElementById(id);
const SERIES = ['--series-1', '--series-2', '--series-3', '--series-4', '--series-5', '--series-6', '--series-7', '--series-8'];
const colorFor = (i) => `var(${SERIES[i % SERIES.length]})`;
const UNALLOCATED_COLOR = '#b9c5d3';

const storage = (() => { try { return window.localStorage; } catch { return undefined; } })();
const locale = navigator.language;
const detected = currencyForLocale(locale);

let state = loadState(storage, detected);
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

function renderResults() {
  renderAllocation();
  const yearly = annual();
  const period = periodById(state.period);
  document.querySelectorAll('[data-amt]').forEach((el) => {
    const cat = catById(el.dataset.amt);
    el.textContent = yearly > 0 ? `${money((yearly / period.perYear) * (cat.pct / 100))} per ${period.id}` : '';
  });
  const has = yearly > 0 && state.categories.length > 0;
  $('empty-note').hidden = has;
  $('results').hidden = !has;
  $('bars-card').hidden = !has;
  $('download').disabled = !has;
  if (!has) return;
  const built = buildRows(state.categories, yearly);
  renderTable($('table-short'), COLUMNS.slice(0, 5), built);
  renderTable($('table-long'), COLUMNS.slice(5), built);
  renderBars(built);
}

$('download').addEventListener('click', () => {
  const built = buildRows(state.categories, annual());
  const blob = new Blob(['﻿', buildCsv(built, state.currency)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: CSV_FILENAME });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

/* ---------- start ---------- */

renderIncomeControls();
renderPresets();
renderCategories();
renderHorizons();
renderResults();
