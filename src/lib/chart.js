// Small helpers for the SVG chart.

/** Round tick values to friendly numbers (1, 2, 5 times a power of ten). */
export function niceTicks(max, count = 4) {
  if (!(max > 0)) return { ticks: [0, 1], top: 1 };
  const rough = max / count;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const frac = rough / pow;
  const step = (frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10) * pow;
  const top = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = 0; v <= top + step / 1000; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return { ticks, top };
}

/** Compact label for an axis value: 1.2M, 450k, 800. */
export function shortNumber(n) {
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${trim(n / 1e9)}B`;
  if (abs >= 1e6) return `${trim(n / 1e6)}M`;
  if (abs >= 1e3) return `${trim(n / 1e3)}k`;
  return String(Math.round(n));
}

function trim(n) {
  return String(Math.round(n * 10) / 10);
}

/** Which years get an x-axis label so labels never crowd. */
export function labelYears(years, maxLabels = 10) {
  const every = Math.max(1, Math.ceil(years / maxLabels));
  const out = [];
  for (let y = 1; y <= years; y += 1) if (y === 1 || y % every === 0 || y === years) out.push(y);
  return out.filter((y, i, a) => i === 0 || y - a[i - 1] >= every || y === years);
}
