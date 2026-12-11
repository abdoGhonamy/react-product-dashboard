export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  /** Price in EGP. */
  price: number;
  /** Units in stock. */
  stock: number;
  categoryId: string;
  featured: boolean;
  /** ISO date string, e.g. "2026-11-02". */
  createdAt: string;
}

export type StockFilter = 'all' | 'in' | 'low' | 'out';
export type SortKey = 'name' | 'price' | 'stock' | 'newest';
export type SortDir = 'asc' | 'desc';

export interface ListParams {
  search?: string;
  categoryId?: string;
  stock?: StockFilter;
  sortBy?: SortKey;
  sortDir?: SortDir;
  page?: number;
  pageSize?: number;
}

export interface ListResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ProductInput {
  sku: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  categoryId: string;
  featured: boolean;
}

/** Products with 10 or fewer units left count as low stock. */
export const LOW_STOCK_THRESHOLD = 10;

export function stockStatus(stock: number): 'in' | 'low' | 'out' {
  if (stock <= 0) return 'out';
  if (stock <= LOW_STOCK_THRESHOLD) return 'low';
  return 'in';
}
