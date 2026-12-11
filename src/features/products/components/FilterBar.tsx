import type { Category, SortDir, SortKey, StockFilter } from '../types';

export interface Filters {
  search: string;
  categoryId: string;
  stock: StockFilter;
  sortBy: SortKey;
  sortDir: SortDir;
}

/** Module-private on purpose: exporting a constant from a component file breaks fast refresh. */
const DEFAULT_FILTERS: Filters = {
  search: '',
  categoryId: '',
  stock: 'all',
  sortBy: 'newest',
  sortDir: 'desc',
};

interface FilterBarProps {
  /** Committed filters (from the URL). */
  filters: Filters;
  /** The search box text, updated on every keystroke and committed debounced. */
  searchDraft: string;
  categories: Category[];
  onFiltersChange: (filters: Filters) => void;
  onSearchDraftChange: (value: string) => void;
}

export function FilterBar({ filters, searchDraft, categories, onFiltersChange, onSearchDraftChange }: FilterBarProps) {
  function set<K extends keyof Filters>(key: K, value: Filters[K]): void {
    onFiltersChange({ ...filters, [key]: value });
  }

  return (
    <div className="filter-bar" role="search">
      <label className="filter-search">
        <span className="visually-hidden">Search products</span>
        <input
          type="search"
          value={searchDraft}
          onChange={(e) => onSearchDraftChange(e.target.value)}
          placeholder="Search by name, SKU or description…"
          aria-label="Search products"
        />
      </label>
      <label>
        <span className="visually-hidden">Filter by category</span>
        <select
          value={filters.categoryId}
          onChange={(e) => set('categoryId', e.target.value)}
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="visually-hidden">Filter by stock</span>
        <select
          value={filters.stock}
          onChange={(e) => set('stock', e.target.value as StockFilter)}
          aria-label="Filter by stock"
        >
          <option value="all">Any stock level</option>
          <option value="in">In stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
      </label>
      <label>
        <span className="visually-hidden">Sort products</span>
        <select
          value={`${filters.sortBy}:${filters.sortDir}`}
          onChange={(e) => {
            const [sortBy, sortDir] = e.target.value.split(':') as [SortKey, SortDir];
            onFiltersChange({ ...filters, sortBy, sortDir });
          }}
          aria-label="Sort products"
        >
          <option value="newest:desc">Newest first</option>
          <option value="name:asc">Name A–Z</option>
          <option value="name:desc">Name Z–A</option>
          <option value="price:asc">Price: low to high</option>
          <option value="price:desc">Price: high to low</option>
          <option value="stock:asc">Stock: low to high</option>
          <option value="stock:desc">Stock: high to low</option>
        </select>
      </label>
      {(filters.search || filters.categoryId || filters.stock !== 'all') && (
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            onFiltersChange(DEFAULT_FILTERS);
            onSearchDraftChange('');
          }}
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
