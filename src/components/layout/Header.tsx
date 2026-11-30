// src/components/layout/Header.tsx
// Application header: breadcrumb, page title, user menu, actions.

import React from 'react';

export interface HeaderProps {
  breadcrumb?: React.ReactNode;
  pageTitle?: string;
  pageActions?: React.ReactNode;
  headerRight?: React.ReactNode;
}

export function Header({ breadcrumb, pageTitle, pageActions, headerRight }: HeaderProps) {
  return (
    <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-4 md:px-6 py-3 bg-bg-elevated border-b border-border">
      <div className="flex items-center gap-3">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-sm">
            {breadcrumb && <li>{breadcrumb}</li>}
          </ol>
        </nav>
        {pageTitle && (
          <h1 className="text-lg font-semibold text-text-primary">{pageTitle}</h1>
        )}
      </div>
      <div className="flex items-center gap-3">
        {headerRight}
        {pageActions && (
          <div className="flex items-center gap-2">{pageActions}</div>
        )}
      </div>
    </header>
  );
}

export default Header;
