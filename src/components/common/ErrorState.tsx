// src/components/common/ErrorState.tsx
// Global error state placeholder.

import React from 'react';

export interface ErrorStateProps {
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function ErrorState({
  message = 'An error occurred',
  actionLabel,
  onAction,
  className = '',
}: ErrorStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 text-center ${className}`}>
      <div className="w-12 h-12 rounded-full bg-danger-light flex items-center justify-center mb-3">
        <svg className="w-6 h-6 text-danger" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
      </div>
      <h3 className="text-sm font-semibold text-text-primary">Something went wrong</h3>
      <p className="text-sm text-text-secondary mt-1 max-w-xs">{message}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-4 text-sm font-medium text-primary hover:text-primary-hover underline underline-offset-2"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default ErrorState;
