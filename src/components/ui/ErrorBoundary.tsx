import { Component } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Render-crash safety net for the routes. React Router's errorElement
 * would need createBrowserRouter; this class boundary gives the same
 * guarantee with the current <Routes> setup: a crash in any page shows a
 * recovery panel instead of a blank screen. The boundary is keyed by the
 * route in App.tsx so navigating away resets it.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Intentionally silent: the fallback UI below is the recovery path.
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="state-panel error-panel" role="alert">
          <h2>Something went wrong</h2>
          <p>This page ran into a problem. Try reloading it, or go back to the product list.</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload page
          </button>{' '}
          <Link className="btn btn-ghost" to="/">
            Back to products
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}
