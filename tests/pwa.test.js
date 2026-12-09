import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { generate } from '../tools/generate-pages.mjs';
import { precacheUrls, buildSw } from '../tools/make-sw.mjs';
import { CALCULATORS } from '../src/content/calculators.js';

const root = resolve(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(resolve(root, 'public/manifest.webmanifest'), 'utf8'));

/** Width and height from a PNG file's header. */
const pngSize = (rel) => {
  const buf = readFileSync(resolve(root, 'public', rel.replace(/^\//, '')));
  return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
};

describe('web app manifest', () => {
  it('has what browsers need to offer installation', () => {
    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
  });
  it('has real icon files at the sizes it claims, including 192, 512 and a maskable one', () => {
    for (const icon of manifest.icons) {
      expect(existsSync(resolve(root, 'public', icon.src.replace(/^\//, ''))), icon.src).toBe(true);
      expect(pngSize(icon.src)).toBe(icon.sizes);
    }
    const sizes = manifest.icons.map((i) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
    expect(pngSize('/icons/apple-touch-icon.png')).toBe('180x180');
  });
  it('only has shortcuts to calculators that exist', () => {
    const paths = CALCULATORS.map((c) => c.path);
    expect(manifest.shortcuts.length).toBeLessThanOrEqual(4);
    for (const s of manifest.shortcuts) expect(paths).toContain(s.url);
  });
});

describe('page tags', () => {
  it('links the manifest and the iPhone icon from every page', () => {
    const pages = generate().filter(([rel]) => rel.endsWith('.html') && !rel.startsWith('public/'));
    expect(pages.length).toBeGreaterThan(10);
    for (const [rel, html] of pages) {
      expect(html, rel).toContain('<link rel="manifest" href="/manifest.webmanifest">');
      expect(html, rel).toContain('<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">');
    }
  });
});

describe('service worker', () => {
  const files = ['index.html', 'loan-repayment-calculator/index.html', 'assets/main-abc.js', 'manifest.webmanifest', 'sw.js', 'CNAME', 'robots.txt', 'sitemap.xml', '404.html', 'pages/old.html', 'icons/icon-192.png'];
  it('turns files into the addresses the browser asks for', () => {
    expect(precacheUrls(files)).toEqual(['/', '/loan-repayment-calculator/', '/assets/main-abc.js', '/manifest.webmanifest', '/icons/icon-192.png']);
  });
  it('writes valid script that names its cache after the version', () => {
    const text = buildSw(precacheUrls(files), 'abc123');
    expect(() => new vm.Script(text)).not.toThrow();
    expect(text).toContain("const CACHE = 'abc-abc123';");
    expect(text).toContain('"/loan-repayment-calculator/"');
    expect(text).not.toContain('"/sw.js"');
  });
});
