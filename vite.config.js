import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { RULES } from './src/content/rules.js';

export default defineConfig({
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        compound: resolve(import.meta.dirname, 'compound-interest/index.html'),
        goal: resolve(import.meta.dirname, 'savings-goal/index.html'),
        offset: resolve(import.meta.dirname, 'mortgage-offset-calculator/index.html'),
        homebuild: resolve(import.meta.dirname, 'home-build-cost-calculator/index.html'),
        loan: resolve(import.meta.dirname, 'loan-repayment-calculator/index.html'),
        rentbuy: resolve(import.meta.dirname, 'rent-vs-buy-calculator/index.html'),
        how: resolve(import.meta.dirname, 'how-it-works/index.html'),
        ...Object.fromEntries(RULES.map((r) => [r.presetId, resolve(import.meta.dirname, `${r.slug}/index.html`)])),
      },
    },
  },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
