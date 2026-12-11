import { z } from 'zod';

/**
 * Validation for the product form, shared by the form (React Hook Form) and
 * the unit tests. Duplicate SKUs are not checked here — the service layer
 * enforces uniqueness and returns a field error, because only the service
 * knows all products.
 */
export const productSchema = z.object({
  name: z.string().trim().min(3, 'Product name must be at least 3 characters.'),
  sku: z.string().trim().min(1, 'SKU is required.'),
  description: z.string(),
  price: z.number().gt(0, 'Price must be greater than 0.'),
  stock: z.number().int('Stock must be a whole number.').min(0, 'Stock cannot be negative.'),
  categoryId: z.string().min(1, 'Choose a category.'),
  featured: z.boolean(),
});

export type ProductFormInput = z.infer<typeof productSchema>;
