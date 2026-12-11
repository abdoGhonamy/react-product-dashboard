import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, API_MODE } from '../api';
import { queryClient } from '../../../app/queryClient';
import { MockProductApi } from '../api/mockApi';
import { productKeys } from '../api/productKeys';
import { useCategories, useProducts } from '../api/queries';
import { useDeleteProduct } from '../api/mutations';
import { useToast } from '../../../components/ui/useToast';
import { ApiError } from '../../../lib/apiError';
import type { Product } from '../types';
import { FilterBar } from '../components/FilterBar';
import type { Filters } from '../components/FilterBar';
import { ProductCard } from '../components/ProductCard';
import { LoadingGrid } from '../../../components/ui/LoadingSpinner';
import { EmptyState, ErrorState } from '../../../components/ui/States';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { StatCards } from '../components/StatCards';
import {
  DEFAULT_LIST_PARAMS,
  toListParams,
  toSortValue,
  useProductListParams,
} from '../hooks/useProductListParams';

const PAGE_SIZE = 9;

/**
 * Product list. Filter state lives in the URL (?search=&category=&stock=
 * &sort=&page=) via useProductListParams, so a filtered list is
 * bookmarkable and the filters survive going to a product and back.
 */
export function ProductListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { params, setParams } = useProductListParams();
  const deleteMutation = useDeleteProduct();

  const filters: Filters = {
    search: params.search,
    categoryId: params.category,
    stock: params.stock,
    sortBy: params.sortBy,
    sortDir: params.sortDir,
  };

  // The search box is local draft state, committed to the URL debounced (300ms).
  const [searchDraft, setSearchDraft] = useState(params.search);
  // The URL is an external source of truth: when the user navigates back or
  // clears the filters, the draft must follow the committed search value.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- syncing with the URL, an external system
    setSearchDraft(params.search);
  }, [params.search]);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchDraft !== params.search) {
        setParams({ search: searchDraft, page: 1 }, { replace: true });
      }
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchDraft]);

  function changeFilters(next: Filters): void {
    setParams({
      search: next.search,
      category: next.categoryId,
      stock: next.stock,
      sort: toSortValue(next.sortBy, next.sortDir),
      page: 1,
    });
  }

  const listParams = useMemo(
    () => toListParams(params, PAGE_SIZE),
    // toListParams is deterministic: same params object → same query input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params],
  );

  const {
    data: result,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useProducts(listParams);
  const statsQuery = useProducts({ page: 1, pageSize: 1000 });
  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data ?? [];

  // If the requested page no longer exists (e.g. the last item on the final
  // page was just deleted), redirect to the last valid page instead of
  // showing an empty list.
  useEffect(() => {
    if (result && params.page > result.totalPages) {
      setParams({ page: result.totalPages }, { replace: true });
    }
  }, [result, params.page, setParams]);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  // Dev-only failure simulation (mock mode): makes every API call fail so
  // the error states can be demonstrated. Also on via ?fail=1 in the URL.
  const [failSimulated, setFailSimulated] = useState(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('fail') === '1',
  );

  async function toggleFailureSimulation(): Promise<void> {
    if (api instanceof MockProductApi) {
      const next = !failSimulated;
      api.setFailureMode(next);
      setFailSimulated(next);
      await queryClient.invalidateQueries({ queryKey: productKeys.lists() });
      await queryClient.invalidateQueries({ queryKey: productKeys.categories() });
      toast(next ? 'Failure simulation on — the API will now fail.' : 'Failure simulation off.');
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast(`"${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not delete the product.', 'error');
      setDeleteTarget(null);
    }
  }

  async function resetSampleData(): Promise<void> {
    if (api instanceof MockProductApi) {
      await api.resetToSeed();
      await queryClient.invalidateQueries({ queryKey: productKeys.lists() });
      await queryClient.invalidateQueries({ queryKey: productKeys.categories() });
      toast('Sample data restored.');
    }
  }

  const categoryName = (id: string): string =>
    categories.find((c) => c.id === id)?.name ?? 'Uncategorized';

  const hasActiveFilters = Boolean(params.search || params.category || params.stock !== 'all');

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Products</h1>
          <p className="page-sub">Manage your catalogue — search, filter, add, edit and delete products.</p>
        </div>
        <Link className="btn btn-primary" to="/products/new">
          + Add product
        </Link>
      </div>

      <StatCards products={statsQuery.data?.items ?? []} />

      <FilterBar
        filters={filters}
        searchDraft={searchDraft}
        categories={categories}
        onFiltersChange={changeFilters}
        onSearchDraftChange={setSearchDraft}
      />

      {isError && (
        <ErrorState
          message={error instanceof ApiError ? error.message : 'Could not load products. Please try again.'}
          onRetry={() => void refetch()}
        />
      )}

      {isPending ? (
        <LoadingGrid />
      ) : result ? (
        <>
          {isFetching && <p className="muted updating-note">Updating…</p>}
          {result.total === 0 ? (
            hasActiveFilters ? (
              <EmptyState
                title="No products found"
                message="Try changing the filters or clearing the search to see the full catalogue."
                actionLabel="Clear filters"
                onAction={() => {
                  setParams(DEFAULT_LIST_PARAMS, { replace: true });
                  setSearchDraft('');
                }}
              />
            ) : (
              <EmptyState
                title="No products yet"
                message="Your catalogue is empty. Add your first product to get started."
                actionLabel="Add your first product"
                onAction={() => navigate('/products/new')}
              />
            )
          ) : (
            <>
              <p className="result-count" aria-live="polite">
                Showing {result.items.length} of {result.total} product{result.total === 1 ? '' : 's'}
              </p>
              <div className={isFetching ? 'grid grid-updating' : 'grid'} aria-busy={isFetching}>
                {result.items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    categoryName={categoryName(product.categoryId)}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </div>
              {result.totalPages > 1 && (
                <div className="pagination">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={params.page <= 1 || isFetching}
                    onClick={() => setParams({ page: params.page - 1 })}
                  >
                    ← Previous
                  </button>
                  <span>
                    Page {result.page} of {result.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={params.page >= result.totalPages || isFetching}
                    onClick={() => setParams({ page: params.page + 1 })}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </>
      ) : null}

      {API_MODE === 'mock' && (
        <div className="page-foot">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void resetSampleData()}>
            Reset sample data
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-pressed={failSimulated}
            onClick={() => void toggleFailureSimulation()}
          >
            {failSimulated ? 'Stop simulating failure' : 'Simulate API failure'}
          </button>
          <span className="muted">Changes are saved in your browser (localStorage).</span>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete product?"
          message={`"${deleteTarget.name}" will be permanently deleted. This cannot be undone.`}
          confirmLabel={deleteMutation.isPending ? 'Deleting…' : 'Delete product'}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
