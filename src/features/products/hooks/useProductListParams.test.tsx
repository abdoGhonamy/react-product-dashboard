import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import {
  DEFAULT_LIST_PARAMS,
  parseListParams,
  useProductListParams,
} from './useProductListParams';

function paramsOf(query: string): URLSearchParams {
  return new URLSearchParams(query);
}

describe('parseListParams', () => {
  it('returns defaults for an empty query', () => {
    expect(parseListParams(paramsOf(''))).toEqual(DEFAULT_LIST_PARAMS);
  });

  it('parses valid params', () => {
    expect(
      parseListParams(paramsOf('search=pipe&category=valves&stock=low&sort=price:asc&page=2')),
    ).toEqual({
      search: 'pipe',
      category: 'valves',
      stock: 'low',
      sort: 'price:asc',
      page: 2,
    });
  });

  it('falls back to defaults for garbage values instead of crashing', () => {
    expect(parseListParams(paramsOf('page=abc&sort=nonsense&stock=whatever'))).toEqual({
      search: '',
      category: '',
      stock: 'all',
      sort: 'newest:desc',
      page: 1,
    });
  });

  it('clamps pages below 1 to 1', () => {
    expect(parseListParams(paramsOf('page=-5')).page).toBe(1);
    expect(parseListParams(paramsOf('page=0')).page).toBe(1);
    expect(parseListParams(paramsOf('page=2.5')).page).toBe(1);
  });

  it('keeps valid values alongside invalid ones', () => {
    const parsed = parseListParams(paramsOf('search=valve&page=abc'));
    expect(parsed.search).toBe('valve');
    expect(parsed.page).toBe(1);
  });
});

describe('useProductListParams', () => {
  function wrapper({ children }: { children: ReactNode }) {
    return <MemoryRouter initialEntries={['/products?search=pipe&page=2']}>{children}</MemoryRouter>;
  }

  it('reads params from the URL and writes back without the defaults', () => {
    const { result } = renderHook(() => useProductListParams(), { wrapper });
    expect(result.current.params.search).toBe('pipe');
    expect(result.current.params.page).toBe(2);
    expect(result.current.params.sortBy).toBe('newest');
    expect(result.current.params.sortDir).toBe('desc');

    act(() => {
      result.current.setParams({ search: '', page: 1 }, { replace: true });
    });
    expect(result.current.params.search).toBe('');
    expect(result.current.params.page).toBe(1);
  });
});
