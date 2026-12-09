import { clear } from '../lib/dom.js';
import { niceTicks, shortNumber, labelYears } from '../lib/chart.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const k of kids) if (k != null) el.append(k);
  return el;
};

/**
 * Stacked bars by year: money paid in (blue) and interest earned (green).
 * `data` is the result of projectGrowth(); `format` has money() and exact().
 */
export function stackedBarChart(container, initial, data, format) {

  const W = 720, H = 340, L = 56, R = 12, T = 12, B = 44;
  const pw = W - L - R, ph = H - T - B;
  const max = Math.max(...data.map((d) => d.total));
  const { ticks, top } = niceTicks(max, 4);
  const y = (v) => T + ph - (v / top) * ph;
  const slot = pw / data.length;
  const bw = Math.max(2, slot * 0.72);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Bar chart of your balance by year, reaching ${format.money(data.at(-1).total)} after ${data.length} years. The same numbers are in the table below.` });

  for (const t of ticks) {
    svg.append(
      s('line', { class: 'grid', x1: L, x2: W - R, y1: y(t), y2: y(t) }),
      Object.assign(s('text', { x: L - 8, y: y(t) + 4, 'text-anchor': 'end' }), { textContent: shortNumber(t) }));
  }
  data.forEach((d, i) => {
    const x = L + i * slot + (slot - bw) / 2;
    const paid = initial + d.deposits;
    const gap = 2;
    const paidH = Math.max(0, (paid / top) * ph);
    const intH = Math.max(0, (d.interest / top) * ph);
    const g = s('g', {});
    g.append(s('title', {}, document.createTextNode(`Year ${d.year}: balance ${format.exact(d.total)}, paid in ${format.exact(paid)}, interest ${format.exact(d.interest)}`)));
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
  clear(container).append(svg);
}
