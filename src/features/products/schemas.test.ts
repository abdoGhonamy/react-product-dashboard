import { describe, expect, it } from 'vitest';
import { productSchema } from './schemas';

const valid = {
  name: 'UPVC Pressure Pipe 110mm',
  sku: 'PIPE-UPVC-110',
  description: 'High-pressure UPVC pipe.',
  price: 285,
  stock: 120,
  categoryId: 'pipes',
  featured: false,
};

describe('productSchema', () => {
  it('accepts a valid product', () => {
    expect(productSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects a name shorter than 3 characters', () => {
    const result = productSchema.safeParse({ ...valid, name: 'UP' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('at least 3 characters');
    }
  });

  it('rejects an empty SKU', () => {
    const result = productSchema.safeParse({ ...valid, sku: '   ' });
    expect(result.success).toBe(false);
  });

  it('rejects a price of 0 or less', () => {
    expect(productSchema.safeParse({ ...valid, price: 0 }).success).toBe(false);
    expect(productSchema.safeParse({ ...valid, price: -5 }).success).toBe(false);
  });

  it('rejects a non-integer or negative stock', () => {
    expect(productSchema.safeParse({ ...valid, stock: 1.5 }).success).toBe(false);
    expect(productSchema.safeParse({ ...valid, stock: -1 }).success).toBe(false);
  });

  it('accepts a stock of 0', () => {
    expect(productSchema.safeParse({ ...valid, stock: 0 }).success).toBe(true);
  });

  it('rejects a missing category', () => {
    const result = productSchema.safeParse({ ...valid, categoryId: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('category');
    }
  });
});
