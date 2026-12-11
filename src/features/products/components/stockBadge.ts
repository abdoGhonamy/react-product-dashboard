import { stockStatus } from '../types';

/** Stock badge label + CSS class for a product's stock level. Shared by the list cards and the details page. */
export function stockBadge(stock: number): { label: string; className: string } {
  const status = stockStatus(stock);
  if (status === 'out') return { label: 'Out of stock', className: 'badge badge-out' };
  if (status === 'low') return { label: `Low stock · ${stock} left`, className: 'badge badge-low' };
  return { label: `In stock · ${stock}`, className: 'badge badge-in' };
}
