import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Aquarium World UI Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6FAFC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#D8E7F0] rounded-xl p-8 text-center">
            <h1 className="text-xl font-semibold text-[#041B2D] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#4A687C] mb-6">
              We encountered a temporary issue loading this view. Please refresh to restore your aquarium session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#041B2D] text-white text-sm font-medium rounded-lg hover:bg-[#083354] transition-colors"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
