import { LOW_STOCK_THRESHOLD } from '../types';
import type { Product } from '../types';

interface StatCardsProps {
  products: Product[];
}

export function StatCards({ products }: StatCardsProps) {
  const totalProducts = products.length;
  const totalValue = products.reduce((sum, p) => sum + p.price * p.stock, 0);
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD).length;
  const outOfStock = products.filter((p) => p.stock === 0).length;

  return (
    <div className="stats">
      <div className="stat">
        <span className="stat-value">{totalProducts}</span>
        <span className="stat-label">Products</span>
      </div>
      <div className="stat">
        <span className="stat-value">{totalValue.toLocaleString('en-EG')} EGP</span>
        <span className="stat-label">Stock value</span>
      </div>
      <div className="stat stat-warning">
        <span className="stat-value">{lowStock}</span>
        <span className="stat-label">Low stock (≤ {LOW_STOCK_THRESHOLD})</span>
      </div>
      <div className="stat stat-danger">
        <span className="stat-value">{outOfStock}</span>
        <span className="stat-label">Out of stock</span>
      </div>
    </div>
  );
}
