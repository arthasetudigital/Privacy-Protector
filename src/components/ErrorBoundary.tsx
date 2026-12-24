import React from 'react';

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
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F7F5] dark:bg-[#0E1411] text-[#0E1411] dark:text-[#F4F7F5]">
          <div className="max-w-md w-full rounded-2xl border border-neutral-200 dark:border-[#1E2B24] bg-white dark:bg-[#151D19] p-6">
            <h1 className="text-lg font-bold">Application Error</h1>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
              A recoverable runtime error occurred while rendering this view.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-4 py-2 rounded-xl bg-[#15803D] text-white text-sm font-semibold hover:bg-[#16A34A] transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
