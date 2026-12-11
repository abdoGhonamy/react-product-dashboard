import { useNavigate, useParams } from 'react-router-dom';
import { useCategories, useProduct } from '../api/queries';
import { useCreateProduct, useUpdateProduct } from '../api/mutations';
import { useToast } from '../../../components/ui/useToast';
import type { ProductFormInput } from '../schemas';
import type { ProductInput } from '../types';
import { ProductForm } from '../components/ProductForm';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { ErrorState } from '../../../components/ui/States';

const EMPTY_INPUT: ProductFormInput = {
  sku: '',
  name: '',
  description: '',
  price: 0,
  stock: 0,
  categoryId: '',
  featured: false,
};

export function ProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const isEdit = Boolean(id);

  const categoriesQuery = useCategories();
  const productQuery = useProduct(isEdit ? id : undefined);
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();

  const categories = categoriesQuery.data ?? [];
  const product = productQuery.data;

  async function handleSubmit(input: ProductInput): Promise<void> {
    if (isEdit && id) {
      const saved = await updateMutation.mutateAsync({ id, input });
      toast(`"${saved.name}" saved.`);
      navigate(`/products/${saved.id}`);
    } else {
      const saved = await createMutation.mutateAsync(input);
      toast(`"${saved.name}" created.`);
      navigate(`/products/${saved.id}`);
    }
  }

  if (categoriesQuery.isPending || (isEdit && productQuery.isPending)) {
    return <LoadingSpinner label={isEdit ? 'Loading product…' : 'Loading…'} />;
  }

  if (isEdit && (productQuery.isError || !product)) {
    return <ErrorState message="This product does not exist. It may have been deleted." onRetry={() => navigate('/')} />;
  }

  const initialValues: ProductFormInput = product
    ? {
        sku: product.sku,
        name: product.name,
        description: product.description,
        price: product.price,
        stock: product.stock,
        categoryId: product.categoryId,
        featured: product.featured,
      }
    : EMPTY_INPUT;

  return (
    <div className="form-page">
      <h1>{isEdit ? 'Edit product' : 'Add a new product'}</h1>
      <p className="page-sub">
        {isEdit
          ? 'Update the product details below. Fields marked * are required.'
          : 'Fill in the product details below. Fields marked * are required.'}
      </p>
      <ProductForm
        initialValues={initialValues}
        categories={categories}
        submitLabel={isEdit ? 'Save changes' : 'Create product'}
        onSubmit={handleSubmit}
        onCancel={() => navigate(isEdit && id ? `/products/${id}` : '/')}
      />
    </div>
  );
}
