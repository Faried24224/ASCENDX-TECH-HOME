import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#05060D] text-[#F5F8FF] flex items-center justify-center p-6">
          <div className="max-w-[440px] w-full rounded-3xl border border-[#FF2E93]/35 bg-[#0C0F1D] p-7 text-center">
            <div className="w-12 h-12 rounded-full bg-[#FF2E93]/15 text-[#FF8DC2] flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-[20px] font-bold text-white">Something went wrong</h1>
            <p className="mt-2 text-[13.5px] text-[#A6B2CF] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00F0FF] text-[#05070D] text-[13.5px] font-bold cursor-pointer neon-glow-btn"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
