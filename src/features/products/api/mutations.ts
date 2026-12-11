import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './index';
import { productKeys } from './productKeys';
import type { ProductInput } from '../types';

/**
 * Write hooks. Invalidation follows the key hierarchy (see productKeys.ts):
 *
 * - Create → invalidate every list; the page navigates to the new
 *   product's details page, which fetches fresh.
 * - Update → write the updated product straight into its detail cache
 *   (`setQueryData`), then invalidate the lists so they refetch.
 * - Delete → drop the deleted product's detail cache (`removeQueries`),
 *   then invalidate the lists.
 *
 * Deliberately no optimistic updates: with a mock API, invalidate-and-
 * refetch is correct and simple, and a subtly wrong rollback looks worse
 * than no optimistic update at all.
 */
export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProductInput) => api.createProduct(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() });
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ProductInput }) => api.updateProduct(id, input),
    onSuccess: (updated, variables) => {
      queryClient.setQueryData(productKeys.detail(variables.id), updated);
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteProduct(id),
    onSuccess: (_data, id) => {
      void queryClient.removeQueries({ queryKey: productKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() });
    },
  });
}
