# Claude's review: Product Management Dashboard architecture

Asked on claude.ai (account abdelbadeaghonamy@gmail.com) on Friday, December 11, 2026.
Conversation: https://claude.ai/chat/67e5d1f1-91d3-4595-8a28-7c7b5166b5cf

---

Architecture review: Product Management Dashboard

My overall stance: for a portfolio project, reviewers look for consistency and restraint. A small codebase with one clear pattern repeated everywhere beats a clever one. Don’t add Redux, a generic “createCrudHooks” factory, or a global state library. Server state lives in TanStack Query, URL state lives in the URL, and form state lives in React Hook Form. If you can explain that split in one sentence in your README, you’ve already beaten most portfolio projects.

1. Folder and component structure

Organize by feature, not by file type. A top-level components/, hooks/, services/ split looks fine at 10 files and becomes a mess at 60.


src/
  app/
    App.tsx
    providers.tsx          # QueryClientProvider, RouterProvider
    router.tsx             # route table, lazy pages, error element
    queryClient.ts         # one QueryClient, default options
  features/
    products/
      api/
        productsApi.ts     # the mock service (only place that knows it's fake)
        productKeys.ts     # query key factory
        queries.ts         # useProducts, useProduct
        mutations.ts       # useCreateProduct, useUpdateProduct, useDeleteProduct
      components/
        ProductTable.tsx
        ProductFilters.tsx
        ProductPagination.tsx
        ProductForm.tsx
        ProductCard.tsx    # mobile layout
      pages/
        ProductListPage.tsx
        ProductDetailsPage.tsx
        ProductCreatePage.tsx
        ProductEditPage.tsx
      hooks/
        useProductListParams.ts   # URL <-> typed params
      schemas.ts           # Zod schema + inferred types
      types.ts
  components/ui/           # generic, feature-agnostic
    Button.tsx, Input.tsx, Select.tsx
    Spinner.tsx, Skeleton.tsx
    EmptyState.tsx, ErrorState.tsx
  lib/
    apiError.ts            # ApiError class
    delay.ts
    format.ts              # currency/date formatting
  mocks/
    seed.ts                # ~50 realistic products

Reasoning, with opinions:

Pages are thin. A page reads params, calls a query hook, and picks which state to render (loading/error/empty/data). All real UI is in components. If a page file passes ~100 lines, something should be extracted.
components/ui must not import from features/. This one-way dependency rule is easy to explain and easy to check. Features import from ui, never the reverse.
One feature folder is fine. Some people say a single feature is over-structuring. I disagree: it shows you know how this scales, and it costs nothing.
Don’t build a ProductForm that handles both create and edit through a pile of boolean props. One form component that takes defaultValues and onSubmit is enough. The pages decide what happens on submit.
Table on desktop, cards on mobile is a better responsive answer than a horizontally scrolling table. Hiding columns with CSS is the minimum.
Colocate the Zod schema with the feature, and infer the form type from it: type ProductFormValues = z.infer<typeof productSchema>. Don’t hand-write a second interface that can drift.
2. Data-layer design
The mock service layer

It sits in features/products/api/productsApi.ts and nothing else imports it except the query/mutation hooks. Components never call it directly.

Make it behave like a real backend:

Async functions with artificial latency (300-700ms, with a little randomness). Zero latency hides your loading states, and the loading states are half of what you’re showing off.
Server-side filtering, sorting and pagination. The service takes params and returns { items, total, page, pageSize }. Don’t fetch all products and filter in the component, or the pagination and caching you built are pointless.
Persist to localStorage (seeded on first load). A reviewer will create a product, refresh, and expect it to still be there.
Throw a typed ApiError (status, message), including a 404 for a missing id and an occasional simulated failure you can toggle with an env flag or a ?fail=1 dev switch, so you can show error states on demand.
Keep the function signatures what a real API would have (getProducts(params), getProduct(id), createProduct(input)...). The pitch is “swapping this file for fetch calls touches nothing else.”
Query keys

Use a key factory, never inline arrays scattered around:


ts
export const productKeys = {
  all: ['products'] as const,
  lists: () => [...productKeys.all, 'list'] as const,
  list: (params: ProductListParams) => [...productKeys.lists(), params] as const,
  details: () => [...productKeys.all, 'detail'] as const,
  detail: (id: string) => [...productKeys.details(), id] as const,
};

The hierarchy is the point: invalidateQueries({ queryKey: productKeys.lists() }) hits every list variation (any page, any filter) without touching details.

Caching defaults

ts
new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) =>
        !(error instanceof ApiError && error.status < 500) && count < 2,
      refetchOnWindowFocus: false, // optional; be able to justify either choice
    },
  },
});

For the list query, use placeholderData: keepPreviousData so changing page or filter doesn’t flash the whole table to a skeleton. Use isPlaceholderData/isFetching to dim the table slightly instead.

Invalidation rules (write these in your README)
Mutation	What to do
Create	Invalidate lists(). Navigate to the new product’s details page.
Update	setQueryData(detail(id), updated) and invalidate lists().
Delete	removeQueries(detail(id)), invalidate lists().

My opinion: skip optimistic updates in this project. They add rollback logic and edge cases, and getting them subtly wrong looks worse than not having them. Invalidate-and-refetch is correct, simple, and perfectly fine with a mock API. If you want one showpiece, add optimistic updates to a single low-risk action only, and be ready to explain the rollback.

URL as the source of truth for list state

Search, filters, sort and page live in the query string: /products?q=chair&category=furniture&sort=price_desc&page=2. This gives you shareable links, working back/forward buttons, and a refresh that doesn’t lose state.

One hook owns it all:


ts
const paramsSchema = z.object({
  q: z.string().default(''),
  category: z.string().optional(),
  sort: z.enum(['name_asc', 'name_desc', 'price_asc', 'price_desc']).default('name_asc'),
  page: z.coerce.number().int().min(1).catch(1).default(1),
});

useProductListParams() returns { params, setParams }, where params is parsed and validated from useSearchParams (garbage in the URL falls back to defaults instead of crashing). Rules:

Parse with Zod, don’t trust the URL. ?page=abc must not break the page.
Reset page to 1 whenever q, category or sort changes. This is the most commonly missed bug.
Omit defaults from the URL so it stays clean (/products, not /products?page=1&sort=name_asc&q=).
Search input: local state + debounce (~300ms) writing to the URL, and use replace: true for those updates so typing doesn’t fill the history with one entry per keystroke. Page/filter/sort changes should push normally.
The parsed params object is the query key input. Make sure it’s normalized (same shape and key order every time), otherwise identical requests get different cache entries.
Don’t copy URL params into useState and sync with useEffect. Derive from the URL directly.
If the current page is beyond the last page (e.g. after deleting the last item on the final page), redirect to the last valid page.
Loading / error / empty conventions

Decide once, apply everywhere. A small convention you can state:

First load (isPending) → skeleton that matches the layout (table rows / card shapes), not a lone spinner in the middle of nowhere.
Background refetch / page change (isFetching with data) → keep data visible, dim it or show a thin progress indicator.
Error → <ErrorState message retry /> with a retry button wired to refetch(). Distinguish “not found” (details page, 404) from generic failure.
Empty → two different cases, and you should handle both: no products exist at all (CTA: “Create your first product”) vs. filters returned nothing (message + “Clear filters” button).
Mutations → disable the submit button while isPending, show server errors in the form (a banner at minimum), and give success feedback (toast or redirect with a message).
Route-level error boundary (errorElement in the router) as a safety net for render crashes, and a catch-all 404 route.
3. Pitfalls in exactly this stack

TanStack Query

Using v4 knowledge on v5. In v5, it’s isPending (not isLoading for the first-load check), gcTime (not cacheTime), and placeholderData: keepPreviousData (not keepPreviousData: true). Hooks take a single options object. Check what you installed.
Leaving filter/page params out of the query key. The UI changes and the data doesn’t, or the wrong cache entry is shown.
Copying query data into useState. This creates a stale second source of truth. Use the data directly; if you need a derived value, compute it.
Calling useQuery with an undefined id. Route params are string | undefined. Handle it explicitly (enabled: !!id or a guard), and don’t use id! to silence TypeScript.
Over-invalidating (invalidateQueries() with no key refetches everything) or under-invalidating (list still shows the old name after an edit). Use the key hierarchy.
Creating the QueryClient inside a component. It gets recreated on re-render and wipes the cache. Create it once at module level.
Overloading useEffect for fetching. The whole point of the library is that you don’t need it.

React Hook Form + Zod
8. Number fields returning strings. Inputs give you strings; the price then fails validation or gets sent as "12". Use valueAsNumber in register or z.coerce.number(), and be aware that coerce can cause type friction with zodResolver (input vs. output types). Pick one approach and test it.
9. Edit form showing empty fields. If you pass async data as defaultValues before it has loaded, the form initializes empty and never updates. Either render the form only after the data exists, or call reset(data) when it arrives. The first option is simpler and less buggy.
10. Validation only on the client. Your mock API should also reject bad input (and e.g. duplicate SKUs) with an ApiError, and the form should display that error. This shows you understand the client isn’t the only gatekeeper.
11. Double submits. Disable the button using isSubmitting / mutation isPending.
12. Unlabelled inputs. Every input needs a real <label>, and error messages should be linked with aria-describedby. Easy to do, and most juniors skip it.

React Router
13. Using useNavigate inside effects to “sync” state instead of deriving from useSearchParams.
14. Forgetting that search params are strings. Parse and validate them (see above).
15. No 404 handling, and no handling for a product id that doesn’t exist.
16. Unsaved-changes loss: navigating away from a dirty form silently discards it. A simple useBlocker confirmation is a nice touch (optional, but impressive).

TypeScript / general
17. any as an escape hatch, or as casts on API data. Type the service return values, and derive form types from Zod.
18. Over-abstraction. A generic useCrud<T> hook saves 20 lines and costs readability. Repeat yourself a little here.
19. Zero-latency mocks, so no loading state is ever actually seen. Covered above.
20. Array index as key in a list that sorts and paginates.
21. Debounce implemented wrong (new debounced function created every render, so it never debounces). Use a small useDebouncedValue hook.
22. Inline style/random CSS everywhere with no system. Pick one approach (Tailwind or CSS Modules) and stay consistent.
23. A README that says “built with React” and nothing else. For a job application, the README is part of the deliverable.

4. Pre-submission checklist

Functionality

List: search, filter, sort, pagination all work together and survive a page refresh
Changing any filter/search/sort resets to page 1
Invalid URL params (?page=-5, ?sort=nonsense) don’t crash anything
Create, edit and delete all update the list and details page without a manual refresh
Details page handles a nonexistent id with a proper not-found state
Created products persist after reload

States

Skeleton on first load, not just a spinner
Error state with working retry on list and details
Two distinct empty states (no data vs. no results)
Submit buttons disabled while saving; server errors shown in the form
You’ve actually tested each state by forcing it (slow network, failure toggle)

Code quality

strict TypeScript on, zero any, zero // @ts-ignore
ESLint + Prettier configured, no warnings
Query keys come only from the factory
Components never import the mock API directly
No useEffect used for data fetching or URL syncing
No dead code, leftover console.log, or commented-out blocks
Consistent naming and file conventions

UX and accessibility

Works at 360px, tablet and desktop widths; no horizontal page scroll
All inputs labelled; everything is keyboard-reachable with visible focus
Color contrast is acceptable (run Lighthouse or axe once)
Destructive actions (delete) ask for confirmation

Testing (small but real)

A few tests are better than none: the Zod schema, the URL-params parser, and one or two component tests (list renders, form shows validation errors) with Vitest + Testing Library
Mock the service layer, not fetch

Repo and presentation

README with: screenshots or a GIF, live demo link, how to run, and a short “Architectural decisions” section (feature folders, URL as state, query key factory, why no optimistic updates)
A short “Known limitations / what I’d do next” section. Honesty here reads as maturity.
Clean commit history with meaningful messages
Deployed (Vercel/Netlify) and the deployed version actually works on a fresh load
npm run build passes with no type errors
No secrets or .env committed

If I had to pick the three things that will most impress a reviewer for this project: URL-driven list state done correctly, the key-factory + invalidation discipline, and all the loading/error/empty states genuinely demonstrable. Spend your polish time there before adding any extra feature.
