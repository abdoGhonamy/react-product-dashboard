# Product Dashboard — React + TypeScript

A product management dashboard built with **React 19, TypeScript, React Router and Vite**. It is a real, working
application: browse a product catalogue, search and filter it, view product details, and create, edit and delete
products through a validated form — with loading, error and empty states throughout.

This project was built as hands-on React evidence: it shows React components, hooks, routing, typed service layers
and form validation in a real codebase, not a tutorial copy.

## Features

- **Product listing** — searchable (name, SKU, description), filterable by category and stock level (in stock /
  low stock / out of stock), sortable (name, price, stock, newest), paginated.
- **Product details** — full product view with price, stock status, category, stock value and creation date.
- **Create & edit** — a validated form: required name/SKU, price must be > 0, stock must be a whole number ≥ 0,
  category required, duplicate SKUs rejected with a field-level error.
- **Delete** — with a confirmation dialog.
- **Dashboard stats** — total products, total stock value, low-stock and out-of-stock counts.
- **States** — loading skeletons and spinner, error panel with retry, empty states for no results and no products.
  Error states are genuinely demonstrable: a "Simulate API failure" button on the list page (mock mode) or
  `?fail=1` in the URL makes the mock API fail every call with a 500.
- **Responsive layout** — works on desktop, tablet and mobile.

## Stack

- Vite + React 19 + TypeScript (strict mode)
- React Router v7 (list, detail, create, edit routes)
- TanStack Query v5 for server state (caching, background refetch, mutation invalidation)
- React Hook Form + Zod for the product form (typed validation schema) and for URL params
- Plain CSS (no UI framework) — custom, responsive styles in `src/index.css`
- Vitest + React Testing Library for unit/component tests; a jsdom smoke test boots the whole app
- oxlint, zero warnings
- No state library: the data layer is a typed service interface (`ProductApi`), so the UI never knows where
  data comes from.

## How to run

```bash
npm install
npm run dev          # dev server on http://localhost:3000
npm run build        # type-check + production build
npm run preview      # serve the production build locally
npm test             # Vitest unit + component tests (32 tests)
npm run lint         # oxlint (0 warnings)
npm run smoke        # render smoke test (jsdom): boots the app and checks the list renders
npm run smoke:error  # smoke test for the error state (live API mode without a configured URL)
```

## Data & API modes

The UI talks only to the `ProductApi` interface (`src/features/products/api/productsApi.ts`). Swapping the data source is a one-file
change in `src/features/products/api/index.ts`.

### Mock mode (default)

A built-in REST-like API (`src/features/products/api/mockApi.ts`) with sample data (a water-supply catalogue in the style of
the [ALMohit](https://almoheet.site) product range), simulated latency (~350–550 ms), full CRUD, and persistence
to `localStorage`. A "Reset sample data" button on the list page restores the original catalogue. The mock also
validates input server-side (duplicate SKUs are rejected with a field error) and returns typed `ApiError`s
(404 for a missing id). To see the error states, use the "Simulate API failure" button in the list footer or
open any page with `?fail=1` — every call then fails with a 500 until you turn it off.

### Live mode — ALMohit API (read-only)

`src/features/products/api/liveApi.ts` is a typed adapter for the real ALMohit backend (Node.js/Express + PostgreSQL), using
its documented public endpoints:

- `GET /api/products?search&category&page&limit`
- `GET /api/products/:slug`
- `GET /api/categories`

Enable it with a `.env` file:

```env
VITE_API_MODE=live
VITE_ALMOHIT_API_URL=https://<your-backend-deployment>
```

Two honest limits:

1. **It has not been tested against the deployed ALMohit backend.** The deployed backend URL is not published
   anywhere I could verify — the API docs only list `http://localhost:5000/api`, and `almoheet.site` serves the
   Angular frontend, not the API. Until the deployment URL is known and reachable, mock mode is the default.
2. **Live mode is read-only.** The public ALMohit API does not expose price or stock and writes need an admin
   session, so create/update/delete throw a clear error in live mode instead of pretending to work. The dev
   server runs on port 3000 because `localhost:3000` is on the ALMohit backend's CORS allow-list.

## Architecture

```
Pages (routes)                 Hooks (data)                Services
┌──────────────────┐     ┌──────────────────────┐     ┌──────────────────────┐
│ ProductListPage  │────▶│ useProducts(params)  │────▶│ ProductApi interface │
│ ProductDetailPage│────▶│ useProduct(id)       │     │  ├─ MockProductApi   │
│ ProductFormPage  │────▶│ useCreate/Update/    │     │  │  (localStorage,    │
│                  │     │   DeleteProduct      │     │  │   latency, CRUD)   │
│                  │     │ useCategories        │     │  └─ LiveAlmohitApi  │
└──────────────────┘     └──────────────────────┘     │     (read-only)      │
        │                        ▲                      └──────────────────────┘
        │ URL filters            │ TanStack Query              ▲
        │ (?search=&category=    │ (cache, invalidation,       │ one-file swap in
        │  &stock=&sort=&page=)  │  background refetch)        │ api/index.ts
        ▼                        │                             │
┌──────────────────┐     ┌──────────────────────┐             │
│ Components       │     │ ProductForm (React   │             │
│ ProductCard,     │     │  Hook Form + Zod)    │             │
│ FilterBar,       │     │ Toasts, states,      │             │
│ StatCards, Modal │     │ skeletons            │             │
└──────────────────┘     └──────────────────────┘             │
```

Rules the code follows: pages never call `fetch()` or the service directly — only the hooks do; filter
state lives in the URL so lists are bookmarkable and survive back-navigation; mutations invalidate the
`products` queries so the UI refreshes from the service; a missing product shows a not-found state, never
a crash; the form keeps its data when saving fails.

## Architectural decisions

- **Feature folders, not file-type folders.** Everything about products lives under
  `src/features/products/` (api, components, pages, hooks, schemas, types); generic UI primitives live
  under `src/components/ui/` and shared helpers under `src/lib/` and `src/app/`. A flat
  `components/ + hooks/ + services/` split looks fine at 10 files and becomes a mess at 60 — and the
  one-way rule is easy to check: features import from `ui`, never the reverse.
- **URL as the source of truth for list state.** Search, category, stock, sort and page live in the query
  string, parsed and validated with a Zod schema in `useProductListParams` — garbage in the URL
  (`?page=abc`, `?sort=nonsense`) falls back to defaults instead of crashing, defaults are omitted from
  the URL, and changing any filter/search/sort resets the page to 1. A page beyond the last page
  redirects to the last valid page. Params are never copied into `useState` (the search input's local
  draft, committed debounced, is the one exception).
- **Query key factory + invalidation discipline.** All keys come from `productKeys` (`lists` / `list(params)` /
  `details` / `detail(id)` / `categories`); nothing inlines a key array. Mutations follow the hierarchy:
  create invalidates lists (the page navigates to the new product's details), update writes the updated
  product into its detail cache with `setQueryData` and invalidates lists, delete drops the detail cache
  with `removeQueries` and invalidates lists.
- **No optimistic updates.** With a mock API, invalidate-and-refetch is correct and simple; a subtly wrong
  rollback looks worse than no optimistic update at all.
- **Three kinds of state, three owners.** Server state lives in TanStack Query, URL state lives in the URL,
  form state lives in React Hook Form. No Redux, no global store, no generic `useCrud` factory — a little
  repetition beats a clever abstraction here.
- **Loading / error / empty conventions.** First load (`isPending`) shows a skeleton matching the layout;
  a background refetch (`isFetching` with data, thanks to `placeholderData: keepPreviousData`) keeps the
  data visible and dims it; errors show a panel with a working retry; a 404 on the details page is a
  not-found state, not a generic error; empty has two cases — no products at all ("Add your first
  product") vs. filters returned nothing ("Clear filters"). A route-level error boundary is the safety
  net for render crashes, and a catch-all route handles unknown URLs.

## Project structure

```
src/
  main.tsx                 # entry point
  App.tsx                  # router + QueryClientProvider + ToastProvider + error boundary
  index.css                # all styles
  app/
    queryClient.ts         # shared TanStack Query client (created once, module level)
  lib/
    apiError.ts            # typed ApiError (status + field errors)
  components/ui/           # generic, feature-agnostic: Toast, useToast, ConfirmDialog,
                           # LoadingSpinner, States, ErrorBoundary
  features/products/
    api/
      productsApi.ts       # ProductApi interface — the contract the UI uses
      mockApi.ts           # built-in mock REST API (localStorage, latency, CRUD, failure toggle)
      liveApi.ts           # adapter for the real ALMohit backend (read-only)
      index.ts             # one-file swap point: mock vs live
      productKeys.ts       # query key factory — the only place keys are built
      queries.ts           # useProducts, useProduct, useCategories
      mutations.ts         # useCreate/Update/DeleteProduct (invalidation rules)
    components/            # ProductCard, ProductForm, FilterBar, StatCards, stockBadge
    pages/                 # ProductListPage, ProductDetailPage, ProductFormPage
    hooks/
      useProductListParams.ts  # URL <-> typed list params (Zod)
    mocks/
      seed.ts              # sample catalogue (mock mode)
    schemas.ts             # Zod validation schema for the product form
    types.ts               # Product, Category, filters, stock helpers
  test/setup.ts            # Vitest + Testing Library setup
scripts/
  smoke-test.tsx           # jsdom render test run by `npm run smoke`
```

## What this demonstrates (React)

- Function components + hooks (`useState`, `useEffect`, `useCallback`) and TanStack Query for server state
  (caching, `placeholderData` while refetching, invalidation after mutations, key factory)
- React Router: routes, URL params (`useParams`), navigation (`useNavigate`, `Link`), and filter state
  synced to the URL and validated with Zod so lists are bookmarkable
- Controlled forms with React Hook Form + Zod validation, server-side field errors, labelled inputs with
  `aria-describedby`, and no data loss on failed saves
- Typed service layer behind an interface, so the UI is decoupled from the data source
- Debounced search, pagination, derived state (stock status, stock value), toasts, skeletons, loading /
  error / empty states, and a route-level error boundary

## Known limitations

- **Mock data, not a real backend.** The default mode is a localStorage-backed mock API. The live ALMohit
  adapter is typed and written, but has never run against the deployed backend (its URL is not published),
  and live mode is read-only — the public API exposes no price/stock and writes need an admin session.
- **No production deployment.** There is no live demo link yet — deploying needs the owner's own
  Vercel/Netlify account.
- **No E2E tests.** Coverage is Vitest unit/component tests plus jsdom smoke tests; Playwright was not run
  (no browser is available in this environment).
- **No price-range filter.** Search, category, stock, sort and pagination are implemented; min/max price
  filtering is not.
- **Dashboard stats fetch the full list** (one extra query with a large page size) instead of a dedicated
  stats endpoint — fine for 12 sample products, not for a real catalogue.
- **No screenshots/GIF in this README yet** — the app runs locally with `npm run dev`.

## Tests

- `npm test` — 32 Vitest tests: Zod schema validation (7), mock service CRUD/filtering/pagination/SKU
  uniqueness/persistence/failure toggle/page clamping (12), URL-params parsing (5) + hook behaviour (1),
  query key factory (3), ErrorBoundary (2), ProductCard rendering + delete callback (2).
- `npm run smoke` — boots the whole app in jsdom and asserts the dashboard renders with products, stats,
  search and pagination; `npm run smoke:error` asserts the error state renders when the live API is
  selected without a configured URL. `?page=99` redirects to the last valid page and `?fail=1` shows the
  error state — both verified live in jsdom.
