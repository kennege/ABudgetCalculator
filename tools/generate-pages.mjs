// Generates the home page, the budget-method pages and "How it works" in site/, keeps the header,
// footer and app tags the same on every calculator page, and writes public/sitemap.xml.
// Run with `npm run pages`. A unit test fails if the committed files are out of date.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULES, RULES_BY_PRESET, SITE, EXAMPLE_NOTE } from '../src/content/rules.js';
import { CALCULATORS, CATEGORIES } from '../src/content/calculators.js';
import { splitAmount, horizonFactor } from '../src/lib/budget.js';
import { projectGrowth } from '../src/lib/compound.js';
import { requiredDeposit } from '../src/lib/goal.js';
import { compareOffset, describeMonths } from '../src/lib/offset.js';
import { estimateBuild } from '../src/lib/homebuild.js';
import { compareExtra } from '../src/lib/loan.js';
import { compareRentBuy, RB_DEFAULTS } from '../src/lib/rentbuy.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const EXAMPLE_MONTHLY = 4000;

const FOOTER_LINKS = () => `<nav class="foot-links" aria-label="More">
  <a href="/how-it-works/">How the figures are worked out</a>
${CALCULATORS.map((c) => `  <a href="${c.path}">${esc(c.name)} calculator</a>`).join('\n')}
${RULES.map((r) => `  <a href="/${r.slug}/">${esc(r.preset.name)} calculator</a>`).join('\n')}
</nav>`;
const DISCLAIMER = 'A Budget Calculator is a planning tool, not financial advice. Figures are estimates based on what you enter. Nothing you type leaves your device.';
const footer = () => `<footer class="site-footer"><div class="wrap">${FOOTER_LINKS()}\n${DISCLAIMER}</div></footer>`;
const FOOTER_RE = /<footer class="site-footer"><div class="wrap">[\s\S]*?<\/div><\/footer>/;


/* ---------- header and Calculators menu ---------- */

const HEADER_RE = /<header class="site-header">[\s\S]*?<\/header>/;
const BUDGET_PATH = '/personal-budget-calculator/';

function header(current) {
  const onCalc = current !== '/' && current !== '/how-it-works/';
  const groups = CATEGORIES.map((cat) => {
    const items = CALCULATORS.filter((c) => c.category === cat.id)
      .map((c) => `<li><a href="${c.path}"${c.path === current ? ' aria-current="page"' : ''}>${esc(c.name)}</a></li>`).join('');
    return `<div><p class="menu-h">${esc(cat.name)}</p><ul>${items}</ul></div>`;
  }).join('');
  return `<header class="site-header"><div class="wrap">
  <a class="brand" href="/"><img src="/logo.svg" alt="" width="36" height="36">A Budget Calculator</a>
  <nav class="topnav" aria-label="Main">
    <details class="menu" id="calc-menu">
      <summary class="menu-btn${onCalc ? ' current' : ''}">Calculators</summary>
      <div class="menu-panel">${groups}<p class="menu-all"><a href="/#calculators">See all calculators</a></p></div>
    </details>
    <a href="/how-it-works/"${current === '/how-it-works/' ? ' aria-current="page"' : ''}>How it works</a>
  </nav>
</div></header>`;
}

// Links every page to the web app manifest and the iPhone icon, which is what lets browsers offer to install the site.
const PWA_TAGS = '<link rel="manifest" href="/manifest.webmanifest">\n<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">';
const ICON_LINK = '<link rel="icon" href="/logo.svg" type="image/svg+xml">';
const withPwaTags = (html) => {
  if (html.includes('rel="manifest"')) return html;
  if (!html.includes(ICON_LINK)) throw new Error('No icon link found for the app tags');
  return html.replace(ICON_LINK, () => `${ICON_LINK}\n${PWA_TAGS}`);
};

const withHeader = (html, current) => {
  if (!HEADER_RE.test(html)) throw new Error('No header found');
  return html.replace(HEADER_RE, () => header(current));
};

function replaceOnce(text, from, to, label) {
  const first = text.indexOf(from);
  if (first === -1 || text.indexOf(from, first + 1) !== -1) throw new Error(`Template changed: expected exactly one "${label}"`);
  return text.replace(from, () => to);
}

/* ---------- budget-rule pages ---------- */

function exampleTable(rule) {
  const pcts = rule.preset.categories.map((c) => c.pct);
  const monthly = splitAmount(EXAMPLE_MONTHLY, pcts);
  const yearly = splitAmount(EXAMPLE_MONTHLY * 12, pcts);
  const rows = rule.preset.categories.map((c, i) => `<tr><td>${esc(c.name)}</td><td>${c.pct}%</td><td>${usd2.format(monthly[i])}</td><td>${usd0.format(yearly[i])}</td></tr>`).join('\n      ');
  return `<div class="table-scroll"><table>
    <thead><tr><th scope="col">Bucket</th><th scope="col">Share</th><th scope="col">Per month</th><th scope="col">Per year</th></tr></thead>
    <tbody>
      ${rows}
    </tbody>
    <tfoot><tr><td>Total</td><td>100%</td><td>${usd2.format(EXAMPLE_MONTHLY)}</td><td>${usd0.format(EXAMPLE_MONTHLY * 12)}</td></tr></tfoot>
  </table></div>`;
}

function ruleArticle(rule) {
  const related = rule.related.map((id) => RULES_BY_PRESET[id]).map((r) => `<li><a href="/${r.slug}/">${esc(r.preset.name)}: ${esc(r.preset.description)}</a></li>`).join('\n      ');
  return `<section class="card prose no-print" aria-labelledby="about-h">
  <h2 id="about-h">About the ${esc(rule.preset.name)} method</h2>
  ${rule.about.map((p) => `<p>${esc(p)}</p>`).join('\n  ')}
  <h3>A worked example</h3>
  <p>${esc(EXAMPLE_NOTE)}</p>
  ${exampleTable(rule)}
  <h3>Who it suits</h3>
  <p>${esc(rule.fits)}</p>
  <h3>Where it falls short</h3>
  <p>${esc(rule.limits)}</p>
  <h3>Other methods</h3>
  <ul>
      ${related}
  </ul>
  <p><a class="tap" href="/how-it-works/">How every figure is worked out</a></p>
</section>
`;
}

function rulePage(template, rule) {
  const url = `${SITE}/${rule.slug}/`;
  let out = template;
  out = replaceOnce(out, '<title>Personal Budget Calculator: split your income into buckets | A Budget Calculator</title>', `<title>${esc(rule.title)} | A Budget Calculator</title>`, 'title');
  const metaDesc = '<meta name="description" content="Free budget calculator. Split your income into buckets by percentage, try presets like 50/30/20, pick your currency and download the result as a CSV.">';
  out = replaceOnce(out, metaDesc, `<meta name="description" content="${esc(rule.description)}">`, 'description');
  out = replaceOnce(out, '<link rel="canonical" href="https://abudgetcalculator.com/personal-budget-calculator/">', `<link rel="canonical" href="${url}">`, 'canonical');
  out = replaceOnce(out, '<meta property="og:title" content="Personal Budget Calculator: split your income into buckets | A Budget Calculator">', `<meta property="og:title" content="${esc(rule.title)} | A Budget Calculator">`, 'og:title');
  out = replaceOnce(out, '<meta property="og:description" content="Free budget calculator. Split your income into buckets by percentage, try presets like 50/30/20, pick your currency and download the result as a CSV.">', `<meta property="og:description" content="${esc(rule.description)}">`, 'og:description');
  out = replaceOnce(out, '<meta property="og:url" content="https://abudgetcalculator.com/personal-budget-calculator/">', `<meta property="og:url" content="${url}">`, 'og:url');
  out = replaceOnce(out, '<body>', `<body data-preset="${rule.presetId}">`, 'body');
  const hero = out.match(/<section class="hero">[\s\S]*?<\/section>/);
  if (!hero) throw new Error('Template changed: hero not found');
  const newHero = `<section class="hero">
  <h1>${esc(rule.h1)}</h1>
  <p class="lede">${esc(rule.lede)}</p>
  <p class="privacy">No accounts and nothing is uploaded. Your budget is saved in this browser only.</p>
</section>`;
  out = out.replace(hero[0], () => newHero);
  out = replaceOnce(out, '</div></main>', `${ruleArticle(rule)}\n</div></main>`, 'main end');
  return out.replace(FOOTER_RE, () => footer());
}

/* ---------- How it works ---------- */

function shell({ title, description, path, body, verify = false }) {
  const url = `${SITE}${path}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#10243e">
${verify ? '<meta name="google-site-verification" content="sbACVo9TjzlVzUNEtxNzVL9J7TPhkrvdOmW64viE-KU">\n' : ''}<meta property="og:type" content="website">
<meta property="og:site_name" content="A Budget Calculator">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/logo.svg" type="image/svg+xml">
<script type="module" src="/src/pages/info.js"></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${header(path)}
<main id="main"><div class="wrap">
${body}
</div></main>
${footer()}
</body>
</html>
`;
}

export function howItWorksNumbers() {
  const growth = projectGrowth({ initial: 10000, deposit: 1000, frequency: 'month', years: 10, rate: 5 });
  const goal = requiredDeposit({ goal: 50000, initial: 5000, frequency: 'month', years: 5, rate: 4 });
  return {
    year1: growth[0],
    year10: growth[9],
    goal,
    rise10: horizonFactor(10, { payRise: 3, inflation: 0, real: false }),
    real10: horizonFactor(10, { payRise: 3, inflation: 2.5, real: true }),
  };
}

function howItWorks() {
  const n = howItWorksNumbers();
  const o = compareOffset({ loan: 500000, rate: 6, years: 30, offset: 50000, monthlyAdd: 0 });
  const b = estimateBuild({ area: 180, rate: 3200, contingency: 10 });
  const l = compareExtra({ loan: 400000, rate: 6, years: 30, frequency: 'month', extra: 200 });
  const rb = compareRentBuy(RB_DEFAULTS);
  const body = `<section class="hero">
  <h1>How the figures are worked out</h1>
  <p class="lede">Every number on this site comes from a few plain rules. This page lists them, with examples, and says what the calculators leave out.</p>
</section>

<section class="card prose" aria-labelledby="budget-h">
  <h2 id="budget-h">The budget calculator</h2>
  <h3>Pay periods</h3>
  <p>Your pay is first turned into a yearly figure by multiplying it by the number of pay periods in a year: 12 for monthly, 26 for fortnightly, 52 for weekly, 365 for daily. Every column is then that yearly figure divided or multiplied to suit.</p>
  <ul>
    <li>Daily is the year divided by 365.</li>
    <li>Weekly is the year divided by 52, fortnightly by 26 and monthly by 12.</li>
    <li>Two, five, ten, twenty and thirty years are the yearly figure multiplied by the number of years.</li>
  </ul>
  <p>Because a year has 52 weeks and one or two extra days, a weekly figure times 52 is the yearly figure, but a daily figure times 7 is slightly different from the weekly one. A fortnightly pay is counted as 26 pays a year, although some years contain 27.</p>
  <h3>Buckets</h3>
  <p>Each bucket gets its percentage of the yearly figure. A bucket with 20% of a $60,000 year gets $12,000 a year, $1,000 a month and about $32.88 a day. Anything you have not given a home to shows as Unallocated, so the total always matches your income.</p>
  <h3>Pay day transfers</h3>
  <p>The transfer amounts split your pay to the smallest unit of your currency, with the leftover cents handed to the buckets that were rounded down the most. This means the transfers always add up to exactly your pay. The tables round each figure for display, so in rare cases a column can differ from its total by a cent.</p>
  <h3>Pay rises and inflation</h3>
  <p>By default the over-time figures assume your income never changes. If you enter a yearly pay rise, your income in year one is today's, in year two it is higher by the rise, and so on. The table adds up those years. A 3% pay rise over ten years gives ${n.rise10.toFixed(2)} years of today's income instead of 10.</p>
  <p>Choosing today's dollars takes inflation off as well, so the figure is worth what it would buy today. With a 3% pay rise and 2.5% inflation, ten years add up to ${n.real10.toFixed(2)} years of today's income. The calculator uses the growth rate (1 + pay rise) divided by (1 + inflation), minus 1.</p>
  <h3>Weekly spending helper</h3>
  <p>The spending estimate on each bucket adds up the weekly amounts you enter and shows them as a share of your weekly income. It is only a way to find a percentage; you can overwrite it.</p>
</section>

<section class="card prose" aria-labelledby="compound-h">
  <h2 id="compound-h">The compound interest calculator</h2>
  <p>Interest is added once a year. Each year the calculator takes last year's balance, adds the interest rate to it, then adds the money you paid in over the year:</p>
  <p class="formula">new balance = old balance × (1 + rate) + deposits for the year</p>
  <p>Money you pay in during a year only starts earning in the following year. Real accounts that add interest daily or monthly, or credit it as you pay in, will earn slightly more.</p>
  <p>For example, start with $10,000 and pay in $1,000 a month at 5% a year. After year one, $10,000 × 1.05 + $12,000 = ${usd0.format(n.year1.total)}. After ten years the balance is ${usd0.format(n.year10.total)}, made up of $10,000 you started with, ${usd0.format(n.year10.deposits)} you paid in and ${usd0.format(n.year10.interest)} of interest.</p>
  <p>Limits are 50 years and a 20% rate. Both the interest rate and your deposits are assumed to stay the same every year.</p>
</section>

<section class="card prose" aria-labelledby="goal-h">
  <h2 id="goal-h">The savings goal calculator</h2>
  <p>It works the compound interest calculation backwards. It takes what your starting balance would grow to on its own, subtracts that from your goal, and spreads the remainder across the years using the same yearly compounding, so that the total lands on your goal.</p>
  <p>For example, to reach $50,000 in 5 years from $5,000 at 4%, you would pay in about ${usd2.format(n.goal.perPeriod)} a month. That is ${usd0.format(n.goal.paidIn)} in total, and the remaining ${usd0.format(n.goal.interest)} of the goal comes from interest.</p>
  <p>The years-to-reach figure counts whole years: it is the first year in which the balance is at or above your goal.</p>
</section>

<section class="card prose" aria-labelledby="offset-h">
  <h2 id="offset-h">The mortgage offset calculator</h2>
  <p>Each month, interest is charged on the loan balance minus the offset balance, at one twelfth of the yearly rate. The repayment is held at the normal amount for the loan with no offset, so the offset shows up as a loan that finishes sooner.</p>
  <p>For example, a ${usd0.format(500000)} loan at 6% over 30 years has a repayment of ${usd2.format(o.payment)} a month. With ${usd0.format(50000)} sitting in the offset, the loan ends in ${describeMonths(o.monthsWith)} instead of ${describeMonths(o.monthsWithout)}, and interest falls by ${usd0.format(o.interestSaved)}.</p>
  <p>Lenders usually work interest out daily and may change the rate, so your own loan will differ a little. The calculator leaves out fees, rate changes and tax.</p>
</section>

<section class="card prose" aria-labelledby="build-h">
  <h2 id="build-h">The home build cost calculator</h2>
  <p>The estimate adds the construction cost to six other costs you enter, then adds a contingency as a percentage of that subtotal. Construction is floor area times the cost per square metre, or a builder's quote if you enter one.</p>
  <p>For example, 180 m² at $3,200 a square metre is ${usd0.format(b.items[0].amount)}. With the placeholder figures for the other costs the subtotal is ${usd0.format(b.subtotal)}, a 10% contingency adds ${usd0.format(b.contingency)}, and the total is ${usd0.format(b.total)}.</p>
  <p>The starting figures for the other costs are placeholders, not prices. Replace them with quotes for your own site.</p>
</section>

<section class="card prose" aria-labelledby="loan-h">
  <h2 id="loan-h">The loan repayment calculator</h2>
  <p>The standard repayment is the usual loan formula, using the yearly rate divided by the number of payments a year (12, 26 or 52). Each period, interest is charged on the balance, then your repayment plus any extra comes off it. The loan ends in the first period the balance reaches zero.</p>
  <p>For example, a ${usd0.format(400000)} loan at 6% over 30 years has a repayment of ${usd2.format(l.repayment)} a month. Paying ${usd0.format(200)} extra each month ends the loan in ${describeMonths(l.monthsExtra)} instead of ${describeMonths(l.monthsPlain)}, and saves ${usd0.format(l.interestSaved)} in interest.</p>
</section>

<section class="card prose" aria-labelledby="rb-h">
  <h2 id="rb-h">The rent vs buy calculator</h2>
  <p>Both paths start with the same cash. Buying spends the deposit and buying costs, then pays the mortgage and running costs each month. Renting invests that starting cash, then each month invests the difference between the cost of owning and the rent, or draws down if rent is higher. Growth and returns are compounded monthly from the yearly rates.</p>
  <p>At the end, buying is worth the home's value less selling costs less the loan still owing, and renting is worth the investments. With the placeholder figures on the page (${usd0.format(800000)} home, 20% deposit, 6% loan, ${usd0.format(3000)} rent, ten years), buying ends ${usd0.format(Math.abs(rb.ahead))} ${rb.ahead >= 0 ? 'ahead' : 'behind'}. That result depends heavily on the growth and return rates you choose, which are guesses.</p>
</section>

<section class="card prose" aria-labelledby="ignored-h">
  <h2 id="ignored-h">What the calculators leave out</h2>
  <ul>
    <li><strong>Tax.</strong> Enter your pay after tax. Nothing here estimates tax or super.</li>
    <li><strong>Loan fees and rate changes.</strong> The loan, offset and rent vs buy calculators use one fixed rate and ignore fees.</li>
    <li><strong>Fees and risk.</strong> Account fees, investment losses and changing interest rates are not modelled. Interest rates are fixed for the whole period.</li>
    <li><strong>Inflation on goals.</strong> A savings goal stays the same number of dollars. If prices rise, you may need more than the goal you entered.</li>
    <li><strong>Irregular pay.</strong> Pay is treated as one steady amount. Bonuses, overtime, gaps in work and changes of job are not included.</li>
    <li><strong>Bill dates.</strong> The pay day plan shows how much to move per pay, not when each bill is due.</li>
    <li><strong>Exchange rates.</strong> Picking a currency changes how amounts are shown. It does not convert anything.</li>
    <li><strong>Leap years and calendar quirks.</strong> A year is always 365 days, 52 weeks, 26 fortnights or 12 months.</li>
  </ul>
  <p>These are planning tools, not financial advice. For decisions about debt, investing or tax, talk to a qualified adviser.</p>
</section>

<section class="card prose" aria-labelledby="privacy-h">
  <h2 id="privacy-h">Where your data goes</h2>
  <p>Nothing you type is sent to a server. Your budget is kept in your browser's own storage on this device, and the CSV file is created on your device when you press download. Clearing your browser data removes it, so download a CSV if you want a copy to keep.</p>
  <p><a class="tap" href="/personal-budget-calculator/">Back to the budget calculator</a></p>
</section>`;
  return shell({
    title: 'How the figures are worked out | A Budget Calculator',
    description: 'How A Budget Calculator works out its figures: pay periods, buckets, pay rises, inflation, compound interest and savings goals, plus what the calculators leave out.',
    path: '/how-it-works/',
    body,
  });
}

/* ---------- Home page ---------- */

function homePage() {
  const groups = CATEGORIES.map((cat) => {
    const cards = CALCULATORS.filter((c) => c.category === cat.id)
      .map((c) => `<a class="calc-card" href="${c.path}"><span class="calc-name">${esc(c.name)} calculator</span><span class="calc-sum">${esc(c.summary)}</span></a>`).join('\n      ');
    return `<div class="calc-group">
    <h3>${esc(cat.name)}</h3>
    <p>${esc(cat.blurb)}</p>
    <div class="calc-grid">
      ${cards}
    </div>
  </div>`;
  }).join('\n  ');
  const methods = RULES.map((r) => `<li><a href="/${r.slug}/">${esc(r.preset.name)}: ${esc(r.preset.description)}</a></li>`).join('\n    ');
  const body = `<section class="hero">
  <h1>Free money calculators that show their working</h1>
  <p class="lede">Plan a budget, set a savings goal, compare loans and work out what building a home really costs. Every calculator updates as you type, explains how it gets its numbers, and keeps what you enter on your own device.</p>
  <div class="hero-actions">
    <a class="btn" href="${BUDGET_PATH}">Start with the personal budget</a>
    <a class="btn secondary" href="#calculators">Browse all calculators</a>
  </div>
</section>

<section class="card" id="calculators" aria-labelledby="calc-h">
  <h2 id="calc-h">Calculators</h2>
  ${groups}
</section>

<section class="card prose" aria-labelledby="methods-h">
  <h2 id="methods-h">Budgeting methods</h2>
  <p>Not sure how to split your pay? Start from a well-known rule, then adjust the percentages to suit you.</p>
  <ul class="method-links">
    ${methods}
  </ul>
</section>

<section class="card" aria-labelledby="why-h">
  <h2 id="why-h">Why use A Budget Calculator</h2>
  <div class="why">
    <div><h3>Private by design</h3><p>No accounts, no sign-up and nothing is uploaded. What you type stays in your browser.</p></div>
    <div><h3>No black boxes</h3><p>Each calculator says how it works out its figures and what it leaves out, so you can judge the result.</p></div>
    <div><h3>Take it with you</h3><p>Download your budget as a CSV, or grab the Excel templates for the mortgage offset and home build calculators.</p></div>
  </div>
  <p><a class="tap" href="/how-it-works/">How every figure is worked out</a></p>
</section>

<section class="card prose" aria-labelledby="note-h">
  <h2 id="note-h">A note on the figures</h2>
  <p>These are planning tools, not financial advice. Results are estimates based on what you enter and on simple assumptions, such as one fixed interest rate. For decisions about borrowing, investing or tax, talk to a qualified adviser.</p>
</section>`;
  return shell({
    title: 'A Budget Calculator: free calculators for budgeting, saving and loans',
    description: 'Free calculators for budgeting, saving, loans and building a home. Split your income into buckets, set a savings goal, compare loans and see the real cost of a build. No accounts.',
    path: '/',
    body,
    verify: true,
  });
}

/* ---------- sitemap ---------- */

function sitemap() {
  const paths = ['/', ...CALCULATORS.map((c) => c.path), ...RULES.map((r) => `/${r.slug}/`), '/how-it-works/'];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${SITE}${p}</loc></url>`).join('\n')}
</urlset>
`;
}

/** Every file this script writes, as [relative path, contents]. */
export function generate() {
  const budgetRel = 'site/personal-budget-calculator/index.html';
  const template = withHeader(readFileSync(resolve(root, budgetRel), 'utf8'), BUDGET_PATH);
  const files = RULES.map((r) => [`site/${r.slug}/index.html`, withHeader(rulePage(template, r), BUDGET_PATH)]);
  files.push(['site/how-it-works/index.html', howItWorks()]);
  files.push(['site/index.html', homePage()]);
  // The hand-written calculator pages share the same header and footer, so keep theirs in step.
  for (const c of CALCULATORS) {
    const rel = `site${c.path}index.html`;
    const text = readFileSync(resolve(root, rel), 'utf8');
    if (!FOOTER_RE.test(text)) throw new Error(`No footer found in ${rel}`);
    files.push([rel, withHeader(text, c.path).replace(FOOTER_RE, () => footer())]);
  }
  files.push(['public/sitemap.xml', sitemap()]);
  return files.map(([rel, text]) => [rel, rel.endsWith('.html') ? withPwaTags(text) : text]);
}


if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [rel, text] of generate()) {
    mkdirSync(dirname(resolve(root, rel)), { recursive: true });
    writeFileSync(resolve(root, rel), text);
    console.log('wrote', rel);
  }
}
