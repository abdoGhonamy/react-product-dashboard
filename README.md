# Product Dashboard — React + TypeScript

A product management dashboard built with **React 19, TypeScript, React Router and Vite**. Browse a product catalogue, search and filter it, view product details, and create, edit and delete products through a validated form — with loading, error and empty states throughout.

Built as hands-on React evidence: real components, hooks, routing, typed service layers and form validation in a real codebase, not a tutorial copy.

## Features

- **Product listing** — searchable (name, SKU, description), filterable by category and stock level, sortable (name, price, stock, newest), paginated.
- **Product details** — price, stock status, category, stock value, creation date.
- **Create & edit** — validated form: required name/SKU, price > 0, stock a whole number ≥ 0, category required, duplicate SKUs rejected with a field-level error.
- **Delete** — with a confirmation dialog.
- **Dashboard stats** — total products, total stock value, low-stock and out-of-stock counts.
- **States** — loading skeletons, error panel with retry, empty states. A "Simulate API failure" button (mock mode) or `?fail=1` makes every call fail with a 500, so error states are genuinely demonstrable.
- **Responsive layout** — desktop, tablet and mobile.

## Stack

- Vite + React 19 + TypeScript (strict mode)
- React Router v7 (list, detail, create, edit routes)
- TanStack Query v5 for server state (caching, background refetch, mutation invalidation)
- React Hook Form + Zod for the product form and URL params
- Plain CSS (no UI framework) — custom responsive styles in `src/index.css`
- Vitest + React Testing Library; oxlint, zero warnings
- No state library: the UI talks to a typed `ProductApi` interface, so it never knows where data comes from.

## How to run

```bash
npm install
npm run dev          # dev server on http://localhost:3000
npm run build        # type-check + production build
npm run preview      # serve the production build locally
npm test             # Vitest unit + component tests (32 tests)
npm run lint         # oxlint (0 warnings)
npm run smoke        # jsdom render smoke test: boots the app, checks the list renders
```

## Data & API modes

The UI talks only to the `ProductApi` interface (`src/features/products/api/productsApi.ts`). Swapping the data source is a one-file change in `src/features/products/api/index.ts`.

**Mock mode (default):** a built-in REST-like API with sample data, simulated latency (~350–550 ms), full CRUD and `localStorage` persistence. "Reset sample data" restores the original catalogue.

**Live mode — ALMohit API (read-only):** a typed adapter for the real ALMohit backend (Node.js/Express + PostgreSQL). Enable with `.env`:

```env
VITE_API_MODE=live
VITE_ALMOHIT_API_URL=https://<your-backend-deployment>
```

Two honest limits: it has not been tested against the deployed backend (its URL is not published), and live mode is read-only — the public API exposes no price/stock and writes need an admin session.

## Architecture

- **Feature folders:** everything about products lives under `src/features/products/` (api, components, pages, hooks, schemas, types); generic UI under `src/components/ui/`.
- **URL as the source of truth for list state:** search, category, stock, sort and page live in the query string, parsed and validated with Zod — lists are bookmarkable, bad params fall back to defaults.
- **Query key factory + invalidation discipline:** all keys come from `productKeys`; mutations invalidate the `products` queries so the UI refreshes from the service.
- **Three kinds of state, three owners:** server state in TanStack Query, URL state in the URL, form state in React Hook Form. No Redux, no global store.
- **Loading / error / empty conventions:** skeleton on first load, data stays visible (dimmed) on background refetch, error panel with retry, 404 is a not-found state, route-level error boundary as safety net.
- Pages never call `fetch()` directly — only the hooks do.

## What this demonstrates (React)

- Function components + hooks and TanStack Query for server state (caching, `placeholderData`, invalidation, key factory)
- React Router: routes, URL params, navigation, filter state synced to the URL and validated with Zod
- Controlled forms with React Hook Form + Zod, server-side field errors, no data loss on failed saves
- Typed service layer behind an interface, so the UI is decoupled from the data source
- Debounced search, pagination, derived state (stock status, stock value), toasts, skeletons, loading / error / empty states, route-level error boundary

## Known limitations

- **Mock data, not a real backend.** Default mode is a localStorage-backed mock API; the live adapter is typed and written but untested against the deployed backend, and live mode is read-only.
- **No production deployment.** No live demo link yet — deploying needs the owner's own Vercel/Netlify account.
- **No E2E tests.** Vitest unit/component tests plus jsdom smoke tests only; Playwright was not run.
- **No price-range filter.** Search, category, stock, sort and pagination are implemented; min/max price filtering is not.
- **Dashboard stats fetch the full list** instead of a dedicated stats endpoint — fine for 12 sample products, not for a real catalogue.
- **No screenshots/GIF in this README yet.**

## Tests

- `npm test` — 32 Vitest tests: Zod schema (7), mock service CRUD/filtering/pagination/SKU uniqueness/persistence/failure toggle (12), URL-params parsing + hook behaviour (6), query key factory (3), ErrorBoundary (2), ProductCard rendering (2).
- `npm run smoke` — boots the whole app in jsdom and asserts the dashboard renders with products, stats, search and pagination; `npm run smoke:error` asserts the error state renders.
