/**
 * Render smoke test — run with `npm run smoke` (tsx + jsdom).
 * Boots the real App in a DOM, waits for the mock API (simulated latency),
 * and asserts the product list actually renders. Exits non-zero on failure.
 */
import React from 'react';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', {
  url: 'http://localhost:3000/',
  pretendToBeVisual: true,
});

const g = globalThis as unknown as Record<string, unknown>;

/** Node 24 ships some web globals (e.g. navigator) as getter-only, so plain
 * assignment throws. defineProperty replaces them reliably. */
function setGlobal(key: string, value: unknown): void {
  Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
}

setGlobal('window', dom.window);
setGlobal('document', dom.window.document);
setGlobal('navigator', dom.window.navigator);
setGlobal('localStorage', dom.window.localStorage);
setGlobal('HTMLElement', dom.window.HTMLElement);
setGlobal('HTMLInputElement', dom.window.HTMLInputElement);
setGlobal('HTMLSelectElement', dom.window.HTMLSelectElement);
setGlobal('HTMLTextAreaElement', dom.window.HTMLTextAreaElement);
setGlobal('Node', dom.window.Node);
setGlobal('Element', dom.window.Element);
setGlobal('Event', dom.window.Event);
setGlobal('CustomEvent', dom.window.CustomEvent);
setGlobal('getComputedStyle', dom.window.getComputedStyle.bind(dom.window));
setGlobal('requestAnimationFrame', dom.window.requestAnimationFrame.bind(dom.window));
setGlobal('cancelAnimationFrame', dom.window.cancelAnimationFrame.bind(dom.window));
setGlobal(
  'matchMedia',
  dom.window.matchMedia?.bind(dom.window) ??
    (() => ({ matches: false, addListener: () => undefined, removeListener: () => undefined })),
);
// React 19 act() environment flag for createRoot rendering outside a test runner.
g.IS_REACT_ACT_ENVIRONMENT = true;

const { createRoot } = await import('react-dom/client');
const { default: App } = await import('../src/App.tsx');

const container = document.getElementById('root');
if (!container) throw new Error('No #root element in the test DOM.');

createRoot(container).render(<App />);

function waitFor(predicate: () => boolean, timeoutMs: number, label: string): Promise<void> {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      if (predicate()) return resolve();
      if (Date.now() - started > timeoutMs) return reject(new Error(`Timed out waiting for: ${label}`));
      setTimeout(tick, 100);
    };
    tick();
  });
}

const expectError = process.env.SMOKE_EXPECT === 'error';

const checks: Array<[string, () => boolean]> = expectError
  ? [
      ['error state renders', () => document.body.textContent?.includes('Something went wrong') ?? false],
      [
        'configuration message shown',
        () => document.body.textContent?.includes('Live ALMohit API is not configured') ?? false,
      ],
      ['retry button renders', () => Boolean(document.querySelector('button'))],
    ]
  : [
      ['header renders', () => document.body.textContent?.includes('Product Dashboard') ?? false],
      [
        'seed product renders in the list',
        // Default sort is newest first; this 2026-11-18 product is on page 1.
        () => document.body.textContent?.includes('PVC Solvent Cement 500ml') ?? false,
      ],
      ['stats render', () => document.body.textContent?.includes('Stock value') ?? false],
      ['search box renders', () => Boolean(document.querySelector('input[type="search"]'))],
      ['add-product link renders', () => Boolean(document.querySelector('a[href="/products/new"]'))],
      ['pagination renders', () => document.body.textContent?.includes('Page 1 of 2') ?? false],
    ];

let failed = false;
try {
  for (const [label, predicate] of checks) {
    await waitFor(predicate, 8000, label);
    console.log(`  PASS: ${label}`);
  }
} catch (err) {
  failed = true;
  console.error(`  FAIL: ${(err as Error).message}`);
  console.error('--- rendered body (first 1500 chars) ---');
  console.error((document.body.textContent ?? '').slice(0, 1500));
}

if (failed) {
  console.error('\nSmoke test FAILED.');
  process.exit(1);
}
console.log(
  expectError
    ? '\nSmoke test PASSED: the error state renders with a retry option.'
    : '\nSmoke test PASSED: the dashboard renders with products, stats, search and pagination.',
);
process.exit(0);
