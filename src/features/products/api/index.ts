import type { ProductApi } from './productsApi';
import { LiveAlmohitApi } from './liveApi';
import { MockProductApi } from './mockApi';

/**
 * The one-file swap point. The whole UI depends on the `ProductApi`
 * interface (productsApi.ts), so changing the data source means changing
 * only this file:
 *
 * - `mock` (default): built-in REST-like API with sample data, simulated
 *   latency, full CRUD, persisted to localStorage.
 * - `live`: the real ALMohit backend (read-only). Requires
 *   VITE_ALMOHIT_API_URL, e.g. in a `.env` file:
 *     VITE_API_MODE=live
 *     VITE_ALMOHIT_API_URL=https://<your-backend-deployment>/api
 *
 * Note: the live adapter has never been run against the deployed ALMohit
 * backend, because its public URL is not published — see README.
 */
function env(name: string): string | undefined {
  const meta = import.meta as unknown as { env?: Record<string, string | undefined> };
  if (meta.env?.[name] !== undefined) return meta.env[name];
  // Fallback for Node-based runs (smoke test, Vitest), where Vite does not
  // inject import.meta.env.
  const proc = globalThis as unknown as { process?: { env?: Record<string, string | undefined> } };
  return proc.process?.env?.[name];
}

export type ApiMode = 'mock' | 'live';

export const API_MODE: ApiMode = env('VITE_API_MODE') === 'live' ? 'live' : 'mock';

export const api: ProductApi = API_MODE === 'live' ? new LiveAlmohitApi() : new MockProductApi();

// Dev switch: ?fail=1 makes the mock API fail every call, so the error
// states can be demonstrated without touching the code. There is also a
// toggle button in the list page footer (mock mode only).
if (API_MODE === 'mock' && typeof window !== 'undefined') {
  const fail = new URLSearchParams(window.location.search).get('fail');
  if (fail === '1') {
    (api as MockProductApi).setFailureMode(true);
  }
}
