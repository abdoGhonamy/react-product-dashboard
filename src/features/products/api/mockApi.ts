import { ApiError } from '../../../lib/apiError';
import { stockStatus } from '../types';
import type { Category, ListParams, ListResult, Product, ProductInput } from '../types';
import type { ProductApi } from './productsApi';
import { seedCategories, seedProducts } from '../mocks/seed';

const STORAGE_KEY = 'react-product-dashboard:v1';
const DEFAULT_PAGE_SIZE = 9;

/** Simulates network latency so loading states are real, not instant. */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface StoredState {
  products: Product[];
  categories: Category[];
}

function loadState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Array.isArray((parsed as StoredState).products)) {
        return parsed as StoredState;
      }
    }
  } catch {
    // Corrupt storage: fall through to the seed data.
  }
  return {
    products: seedProducts.map((p) => ({ ...p })),
    categories: seedCategories.map((c) => ({ ...c })),
  };
}

function validateInput(input: ProductInput, products: Product[], excludeId?: string): void {
  const fieldErrors: Record<string, string> = {};
  if (!input.name.trim()) fieldErrors.name = 'Product name is required.';
  if (!input.sku.trim()) fieldErrors.sku = 'SKU is required.';
  if (input.sku.trim()) {
    const clash = products.find(
      (p) => p.id !== excludeId && p.sku.toLowerCase() === input.sku.trim().toLowerCase(),
    );
    if (clash) fieldErrors.sku = `SKU "${input.sku.trim()}" is already used by "${clash.name}".`;
  }
  if (!Number.isFinite(input.price) || input.price <= 0) {
    fieldErrors.price = 'Price must be a number greater than 0.';
  }
  if (!Number.isInteger(input.stock) || input.stock < 0) {
    fieldErrors.stock = 'Stock must be a whole number of 0 or more.';
  }
  if (!input.categoryId) fieldErrors.categoryId = 'Choose a category.';
  if (Object.keys(fieldErrors).length > 0) {
    throw new ApiError('Please fix the highlighted fields.', 422, fieldErrors);
  }
}

/**
 * In-memory REST-like API backed by localStorage, with simulated latency.
 * Full CRUD. This is the default data source; see `services/index.ts` to swap
 * it for the live ALMohit API adapter.
 */
export class MockProductApi implements ProductApi {
  private products: Product[];
  private categories: Category[];
  /**
   * Fixed latency in ms. -1 (default) means a realistic random 350–550 ms.
   * Tests pass 0 so they run fast.
   */
  private readonly latencyMs: number;
  /**
   * Dev switch: when on, every call fails with a 500 ApiError, so the error
   * states (list, details, form) can be demonstrated on demand. Turned on
   * from the list page footer or with ?fail=1 (see api/index.ts).
   */
  private failMode = false;

  constructor(options: { latencyMs?: number } = {}) {
    const state = loadState();
    this.products = state.products;
    this.categories = state.categories;
    this.latencyMs = options.latencyMs ?? -1;
  }

  setFailureMode(on: boolean): void {
    this.failMode = on;
  }

  private throwIfFailing(): void {
    if (this.failMode) {
      throw new ApiError('Simulated API failure. Turn the failure simulation off and try again.', 500);
    }
  }

  private latency(): Promise<void> {
    const ms = this.latencyMs >= 0 ? this.latencyMs : 350 + Math.random() * 200;
    return delay(ms);
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ products: this.products, categories: this.categories }));
    } catch {
      // Storage full or unavailable: keep the in-memory state.
    }
  }

  /** Restores the original sample catalogue. Useful from the UI and tests. */
  async resetToSeed(): Promise<void> {
    await this.latency();
    this.throwIfFailing();
    this.products = seedProducts.map((p) => ({ ...p }));
    this.categories = seedCategories.map((c) => ({ ...c }));
    this.persist();
  }

  async listCategories(): Promise<Category[]> {
    await this.latency();
    this.throwIfFailing();
    return this.categories.map((c) => ({ ...c }));
  }

  async listProducts(params: ListParams = {}): Promise<ListResult<Product>> {
    await this.latency();
    this.throwIfFailing();
    const search = (params.search ?? '').trim().toLowerCase();
    const stock = params.stock ?? 'all';
    const sortBy = params.sortBy ?? 'newest';
    const sortDir = params.sortDir ?? 'desc';
    const page = Math.max(1, params.page ?? 1);
    const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;

    let items = this.products.map((p) => ({ ...p }));

    if (search) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.sku.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search),
      );
    }
    if (params.categoryId) {
      items = items.filter((p) => p.categoryId === params.categoryId);
    }
    if (stock !== 'all') {
      items = items.filter((p) => stockStatus(p.stock) === stock);
    }

    items.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortBy === 'price') cmp = a.price - b.price;
      else if (sortBy === 'stock') cmp = a.stock - b.stock;
      else cmp = a.createdAt.localeCompare(b.createdAt);
      return sortDir === 'asc' ? cmp : -cmp;
    });

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;

    return {
      items: items.slice(start, start + pageSize),
      total,
      page: safePage,
      pageSize,
      totalPages,
    };
  }

  async getProduct(id: string): Promise<Product> {
    await this.latency();
    this.throwIfFailing();
    const product = this.products.find((p) => p.id === id);
    if (!product) throw new ApiError(`Product "${id}" was not found.`, 404);
    return { ...product };
  }

  async createProduct(input: ProductInput): Promise<Product> {
    await this.latency();
    this.throwIfFailing();
    validateInput(input, this.products);
    const product: Product = {
      id: `p-${Date.now().toString(36)}`,
      sku: input.sku.trim(),
      name: input.name.trim(),
      description: input.description.trim(),
      price: input.price,
      stock: input.stock,
      categoryId: input.categoryId,
      featured: input.featured,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    this.products.unshift(product);
    this.persist();
    return { ...product };
  }

  async updateProduct(id: string, input: ProductInput): Promise<Product> {
    await this.latency();
    this.throwIfFailing();
    const index = this.products.findIndex((p) => p.id === id);
    if (index === -1) throw new ApiError(`Product "${id}" was not found.`, 404);
    validateInput(input, this.products, id);
    const updated: Product = {
      ...this.products[index],
      sku: input.sku.trim(),
      name: input.name.trim(),
      description: input.description.trim(),
      price: input.price,
      stock: input.stock,
      categoryId: input.categoryId,
      featured: input.featured,
    };
    this.products[index] = updated;
    this.persist();
    return { ...updated };
  }

  async deleteProduct(id: string): Promise<void> {
    await this.latency();
    this.throwIfFailing();
    const index = this.products.findIndex((p) => p.id === id);
    if (index === -1) throw new ApiError(`Product "${id}" was not found.`, 404);
    this.products.splice(index, 1);
    this.persist();
  }
}
