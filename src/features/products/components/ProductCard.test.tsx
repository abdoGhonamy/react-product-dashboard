import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ProductCard } from './ProductCard';
import type { Product } from '../types';

const product: Product = {
  id: 'p-test',
  sku: 'TEST-001',
  name: 'Test Valve',
  description: 'A valve for testing.',
  price: 165,
  stock: 0,
  categoryId: 'valves',
  featured: true,
  createdAt: '2026-11-03',
};

describe('ProductCard', () => {
  it('renders the name, price, category and out-of-stock badge', () => {
    render(
      <MemoryRouter>
        <ProductCard product={product} categoryName="Valves" onDelete={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Test Valve')).toBeInTheDocument();
    expect(screen.getByText('Valves')).toBeInTheDocument();
    expect(screen.getByText('165 EGP')).toBeInTheDocument();
    expect(screen.getByText('Out of stock')).toBeInTheDocument();
    expect(screen.getByText('★ Featured')).toBeInTheDocument();
    expect(screen.getByText('SKU: TEST-001')).toBeInTheDocument();
  });

  it('calls onDelete with the product when Delete is clicked', async () => {
    const user = (await import('@testing-library/user-event')).default;
    const onDelete = vi.fn();
    render(
      <MemoryRouter>
        <ProductCard product={product} categoryName="Valves" onDelete={onDelete} />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledWith(product);
  });
});
