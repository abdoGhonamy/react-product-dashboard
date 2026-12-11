import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useCategories, useProduct } from '../api/queries';
import { useDeleteProduct } from '../api/mutations';
import { useToast } from '../../../components/ui/useToast';
import { ApiError } from '../../../lib/apiError';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { ErrorState } from '../../../components/ui/States';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { stockBadge } from '../components/stockBadge';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const deleteMutation = useDeleteProduct();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: product, isPending, isError, error, refetch } = useProduct(id);
  const { data: categories = [] } = useCategories();

  async function confirmDelete(): Promise<void> {
    if (!product) return;
    try {
      await deleteMutation.mutateAsync(product.id);
      toast(`"${product.name}" deleted.`);
      navigate('/');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not delete the product.', 'error');
      setDeleteOpen(false);
    }
  }

  if (isPending) return <LoadingSpinner label="Loading product…" />;

  if (isError || !product) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <>
        <ErrorState
          message={
            notFound
              ? 'This product does not exist. It may have been deleted.'
              : (error instanceof ApiError ? error.message : 'Could not load this product.')
          }
          onRetry={notFound ? undefined : () => void refetch()}
        />
        <p className="back-link">
          <Link to="/">← Back to products</Link>
        </p>
      </>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const badge = stockBadge(product.stock);

  return (
    <div>
      <p className="back-link">
        <Link to="/">← Back to products</Link>
      </p>
      <article className="detail">
        <div className="detail-head">
          <div>
            <span className="category-chip">{category?.name ?? 'Uncategorized'}</span>
            {product.featured && <span className="featured-star">★ Featured</span>}
            <h1>{product.name}</h1>
            <p className="card-sku">SKU: {product.sku}</p>
          </div>
          <div className="detail-actions">
            <Link className="btn btn-primary" to={`/products/${product.id}/edit`}>
              Edit product
            </Link>
            <button type="button" className="btn btn-danger" onClick={() => setDeleteOpen(true)}>
              Delete
            </button>
          </div>
        </div>

        <p className="detail-desc">{product.description || 'No description provided.'}</p>

        <dl className="detail-grid">
          <div>
            <dt>Price</dt>
            <dd>{product.price.toLocaleString('en-EG')} EGP</dd>
          </div>
          <div>
            <dt>Stock</dt>
            <dd>
              <span className={badge.className}>{badge.label}</span>
            </dd>
          </div>
          <div>
            <dt>Category</dt>
            <dd>{category?.name ?? 'Uncategorized'}</dd>
          </div>
          <div>
            <dt>Added</dt>
            <dd>{product.createdAt || '—'}</dd>
          </div>
          <div>
            <dt>Stock value</dt>
            <dd>{(product.price * product.stock).toLocaleString('en-EG')} EGP</dd>
          </div>
        </dl>
      </article>

      {deleteOpen && (
        <ConfirmDialog
          title="Delete product?"
          message={`"${product.name}" will be permanently deleted. This cannot be undone.`}
          confirmLabel={deleteMutation.isPending ? 'Deleting…' : 'Delete product'}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleteOpen(false)}
        />
      )}
    </div>
  );
}
