// src/components/layout/PageLayout.tsx
// Main application layout: sidebar + header + main content area.

import React from 'react';
import Header from './Header';
import Sidebar from './Sidebar';

export interface PageLayoutProps {
  sidebarCollapsed?: boolean;
  breadcrumb?: React.ReactNode;
  pageTitle?: string;
  pageActions?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  headerRight?: React.ReactNode;
}

export function PageLayout({
  sidebarCollapsed = false,
  breadcrumb,
  pageTitle,
  pageActions,
  children,
  footer,
  headerRight,
}: PageLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Sidebar collapsed={sidebarCollapsed} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          breadcrumb={breadcrumb}
          pageTitle={pageTitle}
          pageActions={pageActions}
          headerRight={headerRight}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
        {footer && <footer className="px-4 md:px-6 py-3 border-t border-border text-xs text-text-secondary">{footer}</footer>}
      </div>
    </div>
  );
}

export default PageLayout;
