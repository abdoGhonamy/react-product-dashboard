import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import type { ListParams, SortDir, SortKey, StockFilter } from '../types';

/**
 * List state lives in the URL (?search=&category=&stock=&sort=&page=), so a
 * filtered list is bookmarkable, survives refresh, and back/forward work.
 * This hook is the only place that reads or writes those params.
 *
 * Rules:
 * - The URL is parsed and validated with Zod; garbage (?page=abc,
 *   ?sort=nonsense) falls back to defaults instead of crashing.
 * - Defaults are omitted from the URL, so it stays clean
 *   (/products, not /products?page=1&sort=newest:desc).
 * - Changing search, category, stock or sort resets the page to 1 — the
 *   caller passes page: 1 with those changes; this hook never guesses.
 * - Search commits use replace: true (typing must not fill the history
 *   with one entry per keystroke); page/filter/sort changes push normally.
 * - Params are derived from the URL on every render. Never copy them into
 *   useState and sync with useEffect — that creates a second source of
 *   truth. (The search *input* is the one exception: it keeps local draft
 *   state so typing stays responsive, committed to the URL debounced.)
 */

const SORT_VALUES = [
  'newest:desc',
  'name:asc',
  'name:desc',
  'price:asc',
  'price:desc',
  'stock:asc',
  'stock:desc',
] as const;

const listParamsSchema = z.object({
  search: z.string().default(''),
  category: z.string().default(''),
  stock: z.enum(['all', 'in', 'low', 'out']).catch('all'),
  sort: z.enum(SORT_VALUES).catch('newest:desc'),
  page: z.coerce.number().int().min(1).catch(1),
});

export type UrlListParams = z.infer<typeof listParamsSchema>;

export type SortValue = (typeof SORT_VALUES)[number];

/** Joins sort key + direction into the URL value. Only combinations the UI offers exist in SORT_VALUES ('newest' is only ever paired with 'desc'). */
export function toSortValue(sortBy: SortKey, sortDir: SortDir): SortValue {
  return `${sortBy}:${sortDir}` as SortValue;
}

export interface ProductListParams extends UrlListParams {
  sortBy: SortKey;
  sortDir: SortDir;
}

/** Defaults, also used by FilterBar's "Clear filters". */
export const DEFAULT_LIST_PARAMS: UrlListParams = {
  search: '',
  category: '',
  stock: 'all',
  sort: 'newest:desc',
  page: 1,
};

/** Pure parser — the part the tests cover. Invalid values fall back to defaults. */
export function parseListParams(searchParams: URLSearchParams): UrlListParams {
  const result = listParamsSchema.safeParse(Object.fromEntries(searchParams.entries()));
  if (result.success) return result.data;
  // Unreachable in practice (every field has a default or a catch), but
  // never let a bad URL crash the page.
  return listParamsSchema.parse({});
}

/** The parsed params as the query input: same shape and key order every time, so identical requests share one cache entry. */
export function toListParams(params: ProductListParams, pageSize: number): ListParams {
  return {
    search: params.search || undefined,
    categoryId: params.category || undefined,
    stock: params.stock as StockFilter,
    sortBy: params.sortBy,
    sortDir: params.sortDir,
    page: params.page,
    pageSize,
  };
}

export function useProductListParams(): {
  params: ProductListParams;
  setParams: (next: Partial<UrlListParams>, options?: { replace?: boolean }) => void;
} {
  const [searchParams, setSearchParams] = useSearchParams();

  const params = useMemo<ProductListParams>(() => {
    const parsed = parseListParams(searchParams);
    const [sortBy, sortDir] = parsed.sort.split(':') as [SortKey, SortDir];
    return { ...parsed, sortBy, sortDir };
  }, [searchParams]);

  const setParams = useCallback(
    (next: Partial<UrlListParams>, options?: { replace?: boolean }) => {
      setSearchParams(
        (prev) => {
          const merged = { ...parseListParams(prev), ...next };
          const out = new URLSearchParams();
          if (merged.search) out.set('search', merged.search);
          if (merged.category) out.set('category', merged.category);
          if (merged.stock !== 'all') out.set('stock', merged.stock);
          if (merged.sort !== 'newest:desc') out.set('sort', merged.sort);
          if (merged.page !== 1) out.set('page', String(merged.page));
          return out;
        },
        { replace: options?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  return { params, setParams };
}
