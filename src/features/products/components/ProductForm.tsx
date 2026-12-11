import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { productSchema } from '../schemas';
import type { ProductFormInput } from '../schemas';
import { ApiError } from '../../../lib/apiError';
import type { Category, ProductInput } from '../types';

/**
 * One reusable form for create AND edit: the caller passes initial values
 * (an empty product for create, the loaded product for edit), a submit
 * callback, and a button label. Validation is Zod via React Hook Form.
 * The form is never cleared when saving fails — the entered values stay so
 * the user can fix the problem and retry.
 */
interface ProductFormProps {
  initialValues: ProductFormInput;
  categories: Category[];
  submitLabel: string;
  onSubmit: (input: ProductInput) => Promise<void>;
  onCancel: () => void;
}

export function ProductForm({ initialValues, categories, submitLabel, onSubmit, onCancel }: ProductFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormInput>({
    resolver: zodResolver(productSchema),
    defaultValues: initialValues,
  });
  const [submitError, setSubmitError] = useState('');

  async function submit(data: ProductFormInput): Promise<void> {
    setSubmitError('');
    try {
      // ProductFormInput and ProductInput have the same shape.
      await onSubmit(data);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          setError(field as keyof ProductFormInput, { type: 'server', message });
        }
        return;
      }
      setSubmitError(err instanceof ApiError ? err.message : 'Something went wrong while saving.');
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit(submit)} noValidate>
      <div className="form-row">
        <label htmlFor="product-name">
          Product name *
          <input
            id="product-name"
            type="text"
            {...register('name')}
            placeholder="e.g. UPVC Pressure Pipe 110mm × 6m"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'product-name-error' : undefined}
          />
          {errors.name && (
            <span id="product-name-error" className="field-error">
              {errors.name.message}
            </span>
          )}
        </label>
        <label htmlFor="product-sku">
          SKU *
          <input
            id="product-sku"
            type="text"
            {...register('sku')}
            placeholder="e.g. PIPE-UPVC-110"
            aria-invalid={Boolean(errors.sku)}
            aria-describedby={errors.sku ? 'product-sku-error' : undefined}
          />
          {errors.sku && (
            <span id="product-sku-error" className="field-error">
              {errors.sku.message}
            </span>
          )}
        </label>
      </div>

      <label htmlFor="product-description">
        Description
        <textarea
          id="product-description"
          {...register('description')}
          rows={3}
          placeholder="Short description of the product…"
        />
      </label>

      <div className="form-row">
        <label htmlFor="product-price">
          Price (EGP) *
          <input
            id="product-price"
            type="number"
            min="0"
            step="0.01"
            {...register('price', { valueAsNumber: true })}
            placeholder="0.00"
            aria-invalid={Boolean(errors.price)}
            aria-describedby={errors.price ? 'product-price-error' : undefined}
          />
          {errors.price && (
            <span id="product-price-error" className="field-error">
              {errors.price.message}
            </span>
          )}
        </label>
        <label htmlFor="product-stock">
          Stock (units) *
          <input
            id="product-stock"
            type="number"
            min="0"
            step="1"
            {...register('stock', { valueAsNumber: true })}
            placeholder="0"
            aria-invalid={Boolean(errors.stock)}
            aria-describedby={errors.stock ? 'product-stock-error' : undefined}
          />
          {errors.stock && (
            <span id="product-stock-error" className="field-error">
              {errors.stock.message}
            </span>
          )}
        </label>
      </div>

      <div className="form-row">
        <label htmlFor="product-category">
          Category *
          <select
            id="product-category"
            {...register('categoryId')}
            aria-invalid={Boolean(errors.categoryId)}
            aria-describedby={errors.categoryId ? 'product-category-error' : undefined}
          >
            <option value="">Select a category…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {errors.categoryId && (
            <span id="product-category-error" className="field-error">
              {errors.categoryId.message}
            </span>
          )}
        </label>
        <label className="checkbox-label" htmlFor="product-featured">
          <input id="product-featured" type="checkbox" {...register('featured')} />
          Featured product
        </label>
      </div>

      {submitError && (
        <div className="form-error" role="alert">
          {submitError}
        </div>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : submitLabel}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </button>
      </div>
    </form>
  );
}
