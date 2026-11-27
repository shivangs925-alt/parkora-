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
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#101820] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1D303D] border border-[#2A4050] rounded-2xl p-6 text-center space-y-4">
            <h1 className="font-display font-bold text-xl text-[#A8ED65]">
              ParkSmart Encountered an Issue
            </h1>
            <p className="text-sm text-[#AAB6C2] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ps-btn-primary text-sm"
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
