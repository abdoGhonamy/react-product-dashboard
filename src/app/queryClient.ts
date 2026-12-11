import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../lib/apiError';

/**
 * Shared QueryClient, created once at module level (never inside a
 * component, or re-renders would wipe the cache). Server state is cached
 * for 30s and not refetched just because the window regains focus.
 * Retries only help for server/network errors (5xx): a 4xx means the
 * request itself is wrong, so retrying it is pointless.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) =>
        !(error instanceof ApiError && error.status < 500) && count < 2,
      refetchOnWindowFocus: false,
    },
  },
});
