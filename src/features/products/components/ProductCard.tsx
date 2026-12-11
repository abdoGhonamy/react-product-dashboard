import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { stockBadge } from './stockBadge';

interface ProductCardProps {
  product: Product;
  categoryName: string;
  onDelete: (product: Product) => void;
}

function formatPrice(price: number): string {
  return `${price.toLocaleString('en-EG')} EGP`;
}

export function ProductCard({ product, categoryName, onDelete }: ProductCardProps) {
  const badge = stockBadge(product.stock);
  return (
    <article className="card">
      <div className="card-top">
        <span className="category-chip">{categoryName}</span>
        {product.featured && <span className="featured-star" title="Featured product">★ Featured</span>}
      </div>
      <h3>
        <Link to={`/products/${product.id}`}>{product.name}</Link>
      </h3>
      <p className="card-sku">SKU: {product.sku}</p>
      <p className="card-desc">{product.description}</p>
      <div className="card-meta">
        <span className="card-price">{formatPrice(product.price)}</span>
        <span className={badge.className}>{badge.label}</span>
      </div>
      <div className="card-actions">
        <Link className="btn btn-ghost" to={`/products/${product.id}`}>
          View
        </Link>
        <Link className="btn btn-ghost" to={`/products/${product.id}/edit`}>
          Edit
        </Link>
        <button type="button" className="btn btn-danger-ghost" onClick={() => onDelete(product)}>
          Delete
        </button>
      </div>
    </article>
  );
}
