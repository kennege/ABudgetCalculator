import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { RULES } from './src/content/rules.js';
import { CALCULATORS, dirOf } from './src/content/calculators.js';

// The HTML pages live in site/, laid out exactly like the live URLs:
// site/loan-repayment-calculator/index.html is served at /loan-repayment-calculator/.
// Making site/ Vite's root keeps those URLs unchanged while the repo root holds only project files.
const here = import.meta.dirname;
const site = resolve(here, 'site');
const page = (dir) => resolve(site, dir, 'index.html');

export default defineConfig({
  root: site,
  // Pages load their scripts as /src/pages/<name>.js. src/ sits beside site/, not inside it, so point /src/ there.
  resolve: { alias: [{ find: /^\/src\//, replacement: `${resolve(here, 'src')}/` }] },
  publicDir: resolve(here, 'public'),
  build: {
    outDir: resolve(here, 'dist'),
    emptyOutDir: true,
    target: 'es2020',
    rollupOptions: {
      input: {
        main: page('.'),
        how: page('how-it-works'),
        ...Object.fromEntries(CALCULATORS.map((c) => [dirOf(c), page(dirOf(c))])),
        ...Object.fromEntries(RULES.map((r) => [r.presetId, page(r.slug)])),
      },
    },
  },
  test: { root: here, environment: 'node', include: ['tests/**/*.test.js'] },
});
