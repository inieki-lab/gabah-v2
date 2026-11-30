// src/components/ui/Table.tsx
// Data table primitive with header, rows, and pagination.

import React from 'react';

export interface TableColumn<T = any> {
  key: keyof T;
  header: string;
  sortable?: boolean;
  width?: string;
}

export interface TableProps<T = any> {
  columns: TableColumn<T>[];
  data: T[];
  loading?: boolean;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string;
}

export function Table<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  emptyMessage = 'No data available',
  onRowClick,
  rowClassName,
}: TableProps<T>) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-10 bg-bg-hover animate-pulse rounded mb-2" />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-12 h-12 rounded-full bg-bg-hover flex items-center justify-center mb-3">
          <svg className="w-6 h-6 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4.586a1 1 0 00-.707.293l-2.414 2.414A1 1 0 013 13.586V20a2 2 0 002 2h14a2 2 0 002-2z" />
          </svg>
        </div>
        <p className="text-sm text-text-secondary">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-border text-left text-xs font-semibold text-text-secondary uppercase tracking-wider">
            {columns.map((col) => (
              <th
                key={String(col.key)}
                className={`px-4 py-3 ${col.width ? `w-${col.width}` : ''}`}
              >
                {col.sortable ? (
                  <button className="inline-flex items-center gap-1 hover:text-text-primary transition-colors">
                    {col.header}
                    <span className="text-[10px] text-text-secondary">↕</span>
                  </button>
                ) : (
                  col.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className={`border-b border-border last:border-0 hover:bg-bg-hover transition-colors cursor-pointer ${
                onRowClick ? 'cursor-pointer' : ''
              } ${rowClassName?.(row) || ''}`}
              onClick={() => onRowClick?.(row)}
            >
              {columns.map((col) => (
                <td
                  key={String(col.key)}
                  className="px-4 py-3 text-sm text-text-primary"
                >
                  {String(row[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Table;
