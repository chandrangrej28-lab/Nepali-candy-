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
    return {
      hasError: true,
      message: error.message || 'Unexpected application error',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#140e1a] text-[#f7f3ee] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#1e1628] border border-rose-500/40 p-6 space-y-4 text-center">
            <h1 className="font-display text-2xl font-bold text-rose-300">
              Connection Interrupted
            </h1>
            <p className="text-sm text-[#cfc6d8]">
              Something went wrong syncing your online Nepali Candy account.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#140e1a] font-bold text-sm cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
