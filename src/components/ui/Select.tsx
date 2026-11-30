// src/components/ui/Select.tsx
// Dropdown select primitive with label, error, and help text.

import React, { forwardRef } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  error?: string;
  help?: string;
  fullWidth?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, options, error, help, fullWidth = false, className = '', id, ...rest }, ref) => {
    const selectId = id || `select-${Math.random().toString(36).slice(2, 9)}`;

    return (
      <div className={`flex flex-col gap-1 ${fullWidth ? 'w-full' : ''}`}>
        <label
          htmlFor={selectId}
          className="text-sm font-medium text-text-primary"
        >
          {label}
        </label>
        <select
          ref={ref}
          id={selectId}
          className={`h-10 px-3 border rounded-md text-sm bg-bg-elevated appearance-none cursor-pointer ${
            error
              ? 'border-danger focus:border-danger focus:ring-danger'
              : 'border-border focus:border-primary focus:ring-primary/10'
          } focus:outline-none focus:ring-2 transition-colors duration-150 ${className}`}
          {...rest}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && <span className="text-xs text-danger">{error}</span>}
        {help && !error && <span className="text-xs text-text-secondary">{help}</span>}
      </div>
    );
  }
);

Select.displayName = 'Select';

export default Select;
