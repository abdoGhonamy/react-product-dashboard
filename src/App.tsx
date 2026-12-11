import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { queryClient } from './app/queryClient';
import { API_MODE } from './features/products/api';
import { ToastProvider } from './components/ui/Toast';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ProductListPage } from './features/products/pages/ProductListPage';
import { ProductDetailPage } from './features/products/pages/ProductDetailPage';
import { ProductFormPage } from './features/products/pages/ProductFormPage';
import { EmptyState } from './components/ui/States';

function NotFound() {
  const navigate = useNavigate();
  return (
    <EmptyState
      title="Page not found"
      message="The page you are looking for does not exist."
      actionLabel="Back to products"
      onAction={() => navigate('/')}
    />
  );
}

/** The boundary is keyed by route so navigating away after a crash resets it. */
function MainRoutes() {
  const location = useLocation();
  return (
    <ErrorBoundary key={location.pathname}>
      <Routes>
        <Route path="/" element={<ProductListPage />} />
        <Route path="/products/new" element={<ProductFormPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/products/:id/edit" element={<ProductFormPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <header className="app-header">
            <div className="header-inner">
              <Link to="/" className="brand">
                Product Dashboard
              </Link>
              <nav className="header-nav">
                <Link to="/">Products</Link>
                <Link to="/products/new" className="btn btn-primary btn-sm">
                  + Add product
                </Link>
              </nav>
            </div>
          </header>

          <main className="container">
            <MainRoutes />
          </main>

          <footer className="app-footer">
            Built with React + TypeScript · React Router · TanStack Query ·{' '}
            {API_MODE === 'mock'
              ? 'Mock API mode — sample data stored in your browser (localStorage)'
              : 'Live ALMohit API mode (read-only)'}
          </footer>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}
