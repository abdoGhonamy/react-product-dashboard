import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from './index';
import { productKeys } from './productKeys';
import type { ListParams } from '../types';

/**
 * Read hooks — the only place that calls the service layer for reads.
 * Pages and components never call `api` or `fetch()` directly.
 *
 * The list query keeps the previous page's data visible while the next one
 * loads (`placeholderData: keepPreviousData`), so changing page or filter
 * dims the table instead of flashing a skeleton. Callers tell first load
 * (`isPending`) apart from a background refetch (`isFetching` with data).
 */
export function useCategories() {
  return useQuery({
    queryKey: productKeys.categories(),
    queryFn: () => api.listCategories(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useProducts(params: ListParams) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => api.listProducts(params),
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    // The key needs a string even when there is no id yet; the query is
    // disabled until `id` exists, so the '' key is never fetched.
    queryKey: productKeys.detail(id ?? ''),
    queryFn: () => api.getProduct(id ?? ''),
    enabled: Boolean(id),
  });
}
