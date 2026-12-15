import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let readable =
      'Something went wrong while loading Nanban Atho Kadai. Please reload and try again.';
    try {
      const parsed = JSON.parse(this.state.message) as {
        error?: string;
        operationType?: string;
      };
      if (parsed.error?.includes('Missing or insufficient permissions')) {
        readable =
          'Access denied for this action. Please sign in with an authorized account and try again.';
      }
    } catch {
      // keep default message
    }

    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#0B192C]/10 shadow-sm p-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-[#E85D04] flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-lg font-bold text-[#0B192C]">
            Unable to complete request
          </h1>
          <p className="text-sm text-[#0B192C]/70 mt-2">{readable}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B192C] text-white text-sm font-semibold hover:bg-[#13294B] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reload Application</span>
          </button>
        </div>
      </div>
    );
  }
}
