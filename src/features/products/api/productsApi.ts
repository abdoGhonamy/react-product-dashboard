import type { Category, ListParams, ListResult, Product, ProductInput } from '../types';

/**
 * The single contract the UI depends on. The dashboard talks only to this
 * interface, so the data source can be swapped in one place
 * (see `api/index.ts`): the built-in mock API or the live ALMohit API.
 */
export interface ProductApi {
  listCategories(): Promise<Category[]>;
  listProducts(params?: ListParams): Promise<ListResult<Product>>;
  getProduct(id: string): Promise<Product>;
  createProduct(input: ProductInput): Promise<Product>;
  updateProduct(id: string, input: ProductInput): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
}
