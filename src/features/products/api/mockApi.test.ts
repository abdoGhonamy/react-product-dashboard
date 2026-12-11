import { beforeEach, describe, expect, it } from 'vitest';
import { MockProductApi } from './mockApi';
import { ApiError } from '../../../lib/apiError';
import type { ProductInput } from '../types';

const validInput: ProductInput = {
  sku: 'TEST-001',
  name: 'Test Valve',
  description: 'A valve for testing.',
  price: 99,
  stock: 10,
  categoryId: 'valves',
  featured: false,
};

describe('MockProductApi', () => {
  let api: MockProductApi;

  beforeEach(() => {
    localStorage.clear();
    api = new MockProductApi({ latencyMs: 0 });
  });

  it('seeds 12 products and 4 categories', async () => {
    const products = await api.listProducts({ pageSize: 100 });
    expect(products.total).toBe(12);
    expect((await api.listCategories()).length).toBe(4);
  });

  it('creates a product and reads it back', async () => {
    const created = await api.createProduct(validInput);
    expect(created.id).toBeTruthy();
    const found = await api.getProduct(created.id);
    expect(found.name).toBe('Test Valve');
    expect(found.sku).toBe('TEST-001');
  });

  it('rejects a duplicate SKU (case-insensitive) with a field error', async () => {
    await api.createProduct(validInput);
    let caught: unknown;
    try {
      await api.createProduct({ ...validInput, sku: 'test-001', name: 'Another Valve' });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ApiError);
    expect((caught as ApiError).fieldErrors?.sku).toContain('already used');
  });

  it('rejects invalid input with field errors', async () => {
    let caught: unknown;
    try {
      await api.createProduct({ ...validInput, name: '', price: 0, stock: -1 });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ApiError);
    const fields = (caught as ApiError).fieldErrors ?? {};
    expect(fields.name).toBeTruthy();
    expect(fields.price).toBeTruthy();
    expect(fields.stock).toBeTruthy();
  });

  it('searches by name and SKU, case-insensitive', async () => {
    const byName = await api.listProducts({ search: 'submersible' });
    expect(byName.total).toBe(1);
    expect(byName.items[0]?.sku).toBe('PUMP-SUB-15');

    const bySku = await api.listProducts({ search: 'val-blv' });
    expect(bySku.total).toBe(1);
  });

  it('filters by category and stock level', async () => {
    const pipes = await api.listProducts({ categoryId: 'pipes' });
    expect(pipes.total).toBe(4);

    const outOfStock = await api.listProducts({ stock: 'out' });
    expect(outOfStock.total).toBe(2);

    const low = await api.listProducts({ stock: 'low' });
    expect(low.total).toBe(3);
  });

  it('sorts by price ascending and paginates', async () => {
    const page1 = await api.listProducts({ sortBy: 'price', sortDir: 'asc', page: 1, pageSize: 5 });
    expect(page1.items).toHaveLength(5);
    expect(page1.totalPages).toBe(3);
    const prices = page1.items.map((p) => p.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));

    const page2 = await api.listProducts({ sortBy: 'price', sortDir: 'asc', page: 2, pageSize: 5 });
    expect(page2.items[0]?.price).toBeGreaterThanOrEqual(prices[prices.length - 1] ?? 0);
  });

  it('updates a product and keeps other fields', async () => {
    const created = await api.createProduct(validInput);
    const updated = await api.updateProduct(created.id, { ...validInput, price: 150, stock: 4 });
    expect(updated.price).toBe(150);
    expect(updated.stock).toBe(4);
    expect(updated.name).toBe('Test Valve');
  });

  it('deletes a product; reading it afterwards throws 404', async () => {
    const created = await api.createProduct(validInput);
    await api.deleteProduct(created.id);
    let caught: unknown;
    try {
      await api.getProduct(created.id);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ApiError);
    expect((caught as ApiError).status).toBe(404);
  });

  it('persists changes to localStorage', async () => {
    await api.createProduct(validInput);
    const fresh = new MockProductApi({ latencyMs: 0 });
    const all = await fresh.listProducts({ pageSize: 100 });
    expect(all.total).toBe(13);
  });

  it('clamps a page beyond the last page to the last valid page', async () => {
    const result = await api.listProducts({ page: 99, pageSize: 9 });
    expect(result.totalPages).toBe(2);
    expect(result.page).toBe(2);
    expect(result.items.length).toBe(3);
  });

  it('fails every call with a 500 while failure simulation is on, then recovers', async () => {
    api.setFailureMode(true);
    let caught: unknown;
    try {
      await api.listProducts({ pageSize: 100 });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ApiError);
    expect((caught as ApiError).status).toBe(500);

    api.setFailureMode(false);
    const products = await api.listProducts({ pageSize: 100 });
    expect(products.total).toBe(12);
  });
});
