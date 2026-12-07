import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container py-5" style={{ maxWidth: '540px' }}>
          <div className="card ngo-card p-4 text-center">
            <span className="section-eyebrow mb-1">Application Notice</span>
            <h3 className="fw-bold text-ngo-primary mb-2">Something went wrong</h3>
            <p className="text-muted small mb-3">
              An unexpected error occurred while rendering this page. Please refresh or return to the homepage.
            </p>
            <div className="d-flex justify-content-center gap-2">
              <button
                type="button"
                className="btn btn-ngo-primary"
                onClick={() => window.location.assign('/')}
              >
                Return Home
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => window.location.reload()}
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
