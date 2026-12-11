import { describe, expect, it } from 'vitest';
import { productKeys } from './productKeys';

describe('productKeys', () => {
  it('nests lists, details and categories under one root', () => {
    expect(productKeys.all).toEqual(['products']);
    expect(productKeys.lists()).toEqual(['products', 'list']);
    expect(productKeys.details()).toEqual(['products', 'detail']);
    expect(productKeys.categories()).toEqual(['products', 'categories']);
  });

  it('keeps list variations distinct from detail keys', () => {
    const listKey = productKeys.list({ page: 1, pageSize: 9 });
    const detailKey = productKeys.detail('p-1');
    expect(listKey[1]).toBe('list');
    expect(detailKey[1]).toBe('detail');
    expect(listKey).not.toEqual(detailKey);
  });

  it('includes the params in the list key so each filter combination caches separately', () => {
    const a = productKeys.list({ search: 'pipe', page: 1, pageSize: 9 });
    const b = productKeys.list({ search: 'valve', page: 1, pageSize: 9 });
    expect(a).not.toEqual(b);
    expect(a[2]).toEqual({ search: 'pipe', page: 1, pageSize: 9 });
  });
});
