import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        compound: resolve(import.meta.dirname, 'compound-interest/index.html'),
        goal: resolve(import.meta.dirname, 'savings-goal/index.html'),
      },
    },
  },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
