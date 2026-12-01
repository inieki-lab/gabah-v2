> **DESIGN PROPOSAL — NOT CURRENT RUNTIME TRUTH.** This document was authored for the early Phase 1 foundation proposal. The production application remains the existing root React/TypeScript + Node/Express runtime with PostgreSQL. Treat proposed paths, tables, APIs, flows, and status claims below as historical design material only. Before implementing any item, reconcile it with `docs/v2/PRD.md`, `docs/v2/DECISIONS.md`, `docs/v2/ARCHITECTURE.md`, `docs/v2/ADMINISTRATION-AND-DYNAMIC-RBAC.md`, current source, migrations, and exact-head CI evidence.

# UI/UX Design System — GABAH V2 (Phase 1)

> UI/UX foundation: design tokens, layout primitives, form/table/dialog components,
> state management, dashboard shell, accessibility, and responsive patterns.

---

## 1. Goals

1. **Consistent look and feel** across all screens
2. **Role-based dashboards** — landing page determined by role configuration
3. **Accessible** — WCAG 2.1 AA (contrast ≥ 4.5:1, keyboard navigation, focus states)
4. **Responsive** — desktop + tablet (mobile optional in Phase 1)
5. **Reusable primitives** — no duplicated UI
6. **Clear navigation** — sidebar + breadcrumb + header

---

## 2. Design Tokens (CSS Variables)

```css
:root {
  /* Brand colors */
  --color-primary: #0f766e;
  --color-primary-hover: #115e59;
  --color-primary-light: #f0fdfa;
  --color-primary-border: #134e4a;

  --color-danger: #dc2626;
  --color-danger-light: #fef2f2;
  --color-warning: #f59e0b;
  --color-warning-light: #fffbeb;
  --color-success: #16a34a;
  --color-success-light: #f0fdf4;

  /* Surfaces */
  --color-bg: #f8fafc;
  --color-bg-elevated: #ffffff;
  --color-bg-sidebar: #0f172a;
  --color-bg-sidebar-hover: #1e293b;

  /* Text */
  --color-text-primary: #0f172a;
  --color-text-secondary: #475569;
  --color-text-inverse: #f8fafc;

  /* Borders */
  --color-border: #e2e8f0;
  --color-border-light: #f1f5f9;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;

  /* Typography */
  --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;

  /* Border radius */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;

  /* Shadows */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.07);
  --shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.1);

  /* Z-index */
  --z-dropdown: 100;
  --z-sidebar: 200;
  --z-modal: 300;
  --z-toast: 400;
}
```

---

## 3. Layout Primitives

### 3.1 Page Layout

```
┌─────────────────────────────────────────────────────────────┐
│ Header (logo, user menu, breadcrumb, page title, actions)   │
├──────────┬──────────────────────────────────┬───────────────┤
│          │                                  │               │
│ Sidebar  │  Main content                    │  Breadcrumb   │
│ (nav)    │  (role-scoped views)             │  + page       │
│          │                                  │  title        │
│          │                                  │               │
│          └──────────────────────────────────┴───────────────┘
│             Footer (optional)                               │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Sidebar

- Role-scoped navigation (only shows menus the user can see)
- Collapsible on desktop; drawer on tablet/mobile
- Active link highlighted
- Module groups with sub-menus

### 3.3 Header

- Logo + app name (left)
- User menu (avatar, name, role, settings, logout) (right)
- Breadcrumb (middle)
- Page title + primary action button (right)

### 3.4 Responsive Drawer

- Mobile: sidebar hidden by default, slide-in drawer
- Tablet: collapsible sidebar

---

## 4. Form Components

| Component | Purpose |
|---|---|
| `TextField` | Single-line input |
| `TextArea` | Multi-line input |
| `Select` | Dropdown selection |
| `Checkbox` | Boolean input |
| `RadioGroup` | Single choice |
| `Button` | Primary, secondary, danger, ghost |
| `ButtonGroup` | Related buttons |
| `InputGroup` | With icon, prepend/append |

### Design rules

- Focus state: visible outline (`--color-primary`)
- Disabled state: reduced opacity + `not-allowed` cursor
- Error state: red border + error message below
- Label: required fields marked with `*`
- Help text: below field, in `--color-text-secondary`

---

## 5. Table Components

| Component | Purpose |
|---|---|
| `Table` | Data grid (headers + rows) |
| `TableHeader` | Column headers |
| `TableRow` | Data row |
| `TablePagination` | Page size + page selection |
| `TableFilter` | Search/sort/filter controls |
| `TableLoader` | Loading state |

### Table states

- Loading: skeleton rows
- Empty: empty state with icon + message
- Error: error message + retry
- Row hover: background highlight
- Row selection: checkbox on left

---

## 6. Dialog / Modal Components

| Component | Purpose |
|---|---|
| `Dialog` | Generic overlay dialog |
| `Modal` | Modal with title, close, actions |
| `ConfirmDialog` | Confirm action with cancel/confirm |
| `FormDialog` | Dialog with form |

### States

- Loading: spinner in backdrop
- Error: error message
- Success: success toast + close

---

## 7. Toast / Notification

| Type | Usage |
|---|---|
| `success` | Action completed |
| `error` | Action failed |
| `warning` | Warning |
| `info` | Informational |

Auto-dismiss after 5 seconds (configurable); dismissible by user.

---

## 8. Loading & Empty & Error States

| State | Design |
|---|---|
| Loading | Skeleton shimmer + spinner |
| Empty | Icon + message + optional "create" action |
| Error | Error message + retry button |

---

## 9. Dashboard Home

Role-scoped dashboard (configured via `role_dashboards` table):

| Role | Dashboard |
|---|---|
| Superadmin | System overview (assets, loans, users, audit) |
| Role A | Primary domain |
| Role B | Primary domain |

---

## 10. Accessibility

- Color contrast ≥ 4.5:1
- Focus visible on all interactive elements
- Keyboard navigation (Tab, Enter, Escape)
- ARIA labels on icons + navigation
- Form labels on all inputs
- Screen reader friendly

---

## 11. Testing — UI/UX

| Test | Expected result |
|---|---|
| Login → sidebar shows only user's menus | Visible + hidden |
| Login → correct dashboard | Role-based |
| Table pagination | Loads correctly |
| Form validation | Shows errors |
| Dialog open/close | Opens/closes |
| Mobile drawer | Opens on hamburger |
| Toast | Shows + auto-dismiss |
| Empty state | Shows on empty data |
| Error state | Shows on error |
| Focus states | Visible outline |
| Screen reader | Accessible labels |
