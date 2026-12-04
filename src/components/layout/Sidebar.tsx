// src/components/layout/Sidebar.tsx
// Role-scoped navigation sidebar.

import React from 'react';

export interface NavItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  children?: NavItem[];
  url?: string;
}

export interface SidebarProps {
  collapsed?: boolean;
  navItems?: NavItem[];
  activeKey?: string;
}

export function Sidebar({ collapsed = false, navItems = [], activeKey }: SidebarProps) {
  if (collapsed) {
    return (
      <aside className="hidden md:flex flex-col bg-bg-sidebar text-white w-64 shrink-0">
        <div className="p-4">
          <h1 className="text-lg font-bold">GABAH</h1>
          <p className="text-xs text-white/60">V2 Management</p>
        </div>
        <nav className="flex-1 px-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink key={item.key} item={item} active={activeKey === item.key} />
          ))}
        </nav>
      </aside>
    );
  }

  return (
    <aside className="hidden md:flex flex-col bg-bg-sidebar text-white w-64 shrink-0 border-r border-white/10">
      <div className="p-4 border-b border-white/10">
        <h1 className="text-lg font-bold">GABAH</h1>
        <p className="text-xs text-white/60">V2 Management</p>
      </div>
      <nav className="flex-1 px-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink key={item.key} item={item} active={activeKey === item.key} />
        ))}
      </nav>
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm font-medium">
            GU
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">User Name</p>
            <p className="text-xs text-white/60 truncate">user@company.com</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean; key?: string }) {
  const [expanded, setExpanded] = React.useState(false);

  if (item.children && item.children.length > 0) {
    return (
      <div key={item.key}>
        <button
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white transition-colors rounded-md"
          onClick={() => setExpanded(!expanded)}
        >
          {item.icon}
          <span className="truncate">{item.label}</span>
          <span className={`text-xs transition-transform ${expanded ? 'rotate-180' : ''}`}>▼</span>
        </button>
        {expanded && (
          <div className="ml-4 border-l border-white/10 pl-2 space-y-1">
            {item.children.map((child) => (
              <NavLink key={child.key} item={child} active={active} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <button
      className={`flex items-center gap-2 w-full px-3 py-2 text-sm transition-colors rounded-md ${
        active
          ? 'bg-white/15 text-white font-medium'
          : 'text-white/70 hover:bg-white/10 hover:text-white'
      }`}
      style={{ background: active ? 'rgba(255,255,255,0.15)' : 'transparent', color: active ? '#fff' : '#7A7A7A' }}
    >
      {item.icon}
      <span className="truncate">{item.label}</span>
    </button>
  );
}

export default Sidebar;
