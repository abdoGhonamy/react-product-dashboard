import type { ListParams } from '../types';

/**
 * Query key factory — the only place query keys are built. Never inline a
 * key array anywhere else, so invalidation can never drift from the keys
 * the queries actually use.
 *
 * Hierarchy: ['products'] → lists (every list variation: any page, any
 * filter) / details / categories. Invalidating `productKeys.lists()` hits
 * every list variation without touching details, and vice versa.
 */
export const productKeys = {
  all: ['products'] as const,
  lists: () => [...productKeys.all, 'list'] as const,
  list: (params: ListParams) => [...productKeys.lists(), params] as const,
  details: () => [...productKeys.all, 'detail'] as const,
  detail: (id: string) => [...productKeys.details(), id] as const,
  categories: () => [...productKeys.all, 'categories'] as const,
};
