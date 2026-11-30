// src/components/ui/TextField.tsx
// Text input primitive with label, error, and help text.

import React, { forwardRef } from 'react';

export interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  help?: string;
  fullWidth?: boolean;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  ({ label, error, help, fullWidth = false, className = '', id, ...rest }, ref) => {
    const inputId = id || `textfield-${Math.random().toString(36).slice(2, 9)}`;

    return (
      <div className={`flex flex-col gap-1 ${fullWidth ? 'w-full' : ''}`}>
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-text-primary"
        >
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          className={`h-10 px-3 border rounded-md text-sm bg-bg-elevated ${
            error
              ? 'border-danger focus:border-danger focus:ring-danger'
              : 'border-border focus:border-primary focus:ring-primary/10'
          } focus:outline-none focus:ring-2 transition-colors duration-150 ${className}`}
          {...rest}
        />
        {error && <span className="text-xs text-danger">{error}</span>}
        {help && !error && <span className="text-xs text-text-secondary">{help}</span>}
      </div>
    );
  }
);

TextField.displayName = 'TextField';

export default TextField;
