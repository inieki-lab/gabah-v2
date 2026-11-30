// src/components/ui/Checkbox.tsx
// Checkbox primitive with label.

import React, { forwardRef } from 'react';

export interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, error, className = '', id, ...rest }, ref) => {
    const inputId = id || `checkbox-${Math.random().toString(36).slice(2, 9)}`;

    return (
      <label className={`flex items-center gap-2 cursor-pointer ${className}`}>
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          className="w-4 h-4 border-border rounded border-checkboxaccent text-primary focus:ring-primary/10 cursor-pointer"
          {...rest}
        />
        {label && (
          <span className="text-sm text-text-primary">{label}</span>
        )}
      </label>
    );
  }
);

Checkbox.displayName = 'Checkbox';

export default Checkbox;
