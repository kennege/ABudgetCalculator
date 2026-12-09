import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { RULES } from './src/content/rules.js';
import { CALCULATORS, dirOf } from './src/content/calculators.js';

export default defineConfig({
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        how: resolve(import.meta.dirname, 'how-it-works/index.html'),
        ...Object.fromEntries(CALCULATORS.map((c) => [dirOf(c), resolve(import.meta.dirname, `${dirOf(c)}/index.html`)])),
        ...Object.fromEntries(RULES.map((r) => [r.presetId, resolve(import.meta.dirname, `${r.slug}/index.html`)])),
      },
    },
  },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
