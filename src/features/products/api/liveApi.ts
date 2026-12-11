import { ApiError } from '../../../lib/apiError';
import type { Category, ListParams, ListResult, Product } from '../types';
import type { ProductApi } from './productsApi';

/**
 * Adapter for the real ALMohit backend (Node.js/Express + PostgreSQL).
 *
 * Public read endpoints, documented in the ALMohit repo
 * (`Water Supply Project(Al moheet)/04-Documentation/docs endPoints.md`):
 *   GET /api/products?search&category&featured&page&limit
 *   GET /api/products/:slug
 *   GET /api/categories
 *
 * Two honest limits, which is why this adapter is NOT the default:
 * 1. The deployed backend URL is not published anywhere I could verify — the
 *    docs only list http://localhost:5000/api, and almoheet.site serves the
 *    Angular frontend, not the API. Set VITE_ALMOHIT_API_URL to a real
 *    deployment to use this adapter.
 * 2. The public API does not expose price or stock, and writes need an admin
 *    session — so live mode is read-only for products, and create/update/
 *    delete throw a clear error instead of pretending to work.
 */

interface AlmohitEnvelope<T> {
  success: boolean;
  data: T;
  pagination?: { page: number; limit: number; total: number };
}

interface AlmohitCategory {
  id: number;
  name_en: string;
  name_ar?: string;
  slug: string;
  product_count?: number;
}

interface AlmohitProduct {
  id: number;
  name_en: string;
  name_ar?: string;
  slug: string;
  description?: string;
  price?: number;
  stock?: number;
  category_id?: number;
  category?: { id: number; name_en: string; slug: string };
  featured?: boolean;
  created_at?: string;
}

function env(name: string): string | undefined {
  const meta = import.meta as unknown as { env?: Record<string, string | undefined> };
  if (meta.env?.[name] !== undefined) return meta.env[name];
  // Fallback for Node-based runs (smoke test, Vitest), where Vite does not
  // inject import.meta.env.
  const proc = globalThis as unknown as { process?: { env?: Record<string, string | undefined> } };
  return proc.process?.env?.[name];
}

export function getLiveApiBaseUrl(): string {
  return env('VITE_ALMOHIT_API_URL') ?? '';
}

export class LiveAlmohitApi implements ProductApi {
  private baseUrl: string;

  constructor(baseUrl?: string) {
    // Deliberately not throwing here: a missing URL must surface as an error
    // state in the UI (with retry), not as a startup crash.
    this.baseUrl = (baseUrl ?? getLiveApiBaseUrl()).replace(/\/$/, '');
  }

  private ensureConfigured(): void {
    if (!this.baseUrl) {
      throw new ApiError(
        'Live ALMohit API is not configured. Set VITE_ALMOHIT_API_URL to the deployed backend URL.',
        500,
      );
    }
  }

  private async request<T>(path: string): Promise<T> {
    this.ensureConfigured();
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`);
    } catch {
      throw new ApiError('Could not reach the ALMohit API. Check the connection and try again.', 0);
    }
    if (!res.ok) {
      throw new ApiError(`ALMohit API returned ${res.status}.`, res.status);
    }
    const body: unknown = await res.json();
    if (!body || typeof body !== 'object' || (body as AlmohitEnvelope<T>).success !== true) {
      throw new ApiError('The ALMohit API returned an unexpected response.', 502);
    }
    return (body as AlmohitEnvelope<T>).data;
  }

  async listCategories(): Promise<Category[]> {
    const data = await this.request<AlmohitCategory[]>('/api/categories');
    return data.map((c) => ({
      id: String(c.id),
      name: c.name_en,
      slug: c.slug,
      description: c.name_ar ?? '',
    }));
  }

  async listProducts(params: ListParams = {}): Promise<ListResult<Product>> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.categoryId) query.set('category', params.categoryId);
    query.set('page', String(params.page ?? 1));
    query.set('limit', String(params.pageSize ?? 9));
    const envelope = await this.requestWithPagination<AlmohitProduct[]>(`/api/products?${query}`);
    const items = envelope.data.map((p) => this.toProduct(p));
    const total = envelope.pagination?.total ?? items.length;
    const pageSize = params.pageSize ?? 9;
    return {
      items,
      total,
      page: envelope.pagination?.page ?? params.page ?? 1,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  private async requestWithPagination<T>(path: string): Promise<AlmohitEnvelope<T>> {
    this.ensureConfigured();
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`);
    } catch {
      throw new ApiError('Could not reach the ALMohit API. Check the connection and try again.', 0);
    }
    if (!res.ok) {
      throw new ApiError(`ALMohit API returned ${res.status}.`, res.status);
    }
    const body: unknown = await res.json();
    if (!body || typeof body !== 'object' || (body as AlmohitEnvelope<T>).success !== true) {
      throw new ApiError('The ALMohit API returned an unexpected response.', 502);
    }
    return body as AlmohitEnvelope<T>;
  }

  async getProduct(id: string): Promise<Product> {
    const data = await this.request<AlmohitProduct>(`/api/products/${encodeURIComponent(id)}`);
    return this.toProduct(data);
  }

  async createProduct(): Promise<Product> {
    throw new ApiError(
      'The public ALMohit API is read-only. Creating products needs an admin session on the ALMohit backend.',
      405,
    );
  }

  async updateProduct(): Promise<Product> {
    throw new ApiError(
      'The public ALMohit API is read-only. Editing products needs an admin session on the ALMohit backend.',
      405,
    );
  }

  async deleteProduct(): Promise<void> {
    throw new ApiError(
      'The public ALMohit API is read-only. Deleting products needs an admin session on the ALMohit backend.',
      405,
    );
  }

  private toProduct(p: AlmohitProduct): Product {
    return {
      id: p.slug,
      sku: p.slug.toUpperCase(),
      name: p.name_en,
      description: p.description ?? p.name_ar ?? '',
      // The public ALMohit API does not expose price or stock; 0 means
      // "not provided by the API", not a real price. See README.
      price: typeof p.price === 'number' ? p.price : 0,
      stock: typeof p.stock === 'number' ? p.stock : 0,
      categoryId: p.category ? String(p.category.id) : String(p.category_id ?? ''),
      featured: p.featured ?? false,
      createdAt: p.created_at ? p.created_at.slice(0, 10) : '',
    };
  }
}
