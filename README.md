# GABAH — General Asset & Business Administration Hub

> **GABAH** (*General Asset & Business Administration Hub*) — Aplikasi internal terpadu untuk administrasi aset, operasional peminjaman, helpdesk IT, pemeliharaan, dan manajemen bisnis pendukung.

---

## 🛠️ Current Tech Stack

- **Frontend**: React 19.0+, TypeScript (~5.8), Vite 6, Tailwind CSS v4, Lucide React, Motion.
- **Backend / API**: Node.js 22 (runtime), TypeScript (~5.8), Express 4.21, esbuild (production bundler).
- **Authoritative Database**: PostgreSQL 17 (driver `pg`), normalized relational schema, 52 migrations SQL otomatis.
- **Containerization**: Docker Compose V2 (`gabah-v2` project, fully isolated from legacy GABAH-GAS).
- **Entry point (runtime)**: `server.ts` → compiled to `dist/server.cjs` via `scripts/build-server.cjs` (production). In development, `npm run dev` runs Docker Compose.

### V2 runtime isolation

| | V2 (gabah-v2) | Legacy (gabah-gas) |
|---|---|---|
| Compose project | `gabah-v2` | `gabah-gas` |
| Web port | `8080` (host) → `3000` (container) | (legacy) |
| DB port | `15432` (host) → `5432` (container) | (legacy) |
| Image | `gabah-v2` | (legacy) |
| Network | `gabah_network` | (legacy) |
| Volumes | `postgres_data`, `uploads_data` | (legacy) |
| `container_name` | none | none |

---

## 🌾 Core Modules

### A. Core modules (always available)

1. **Dashboard sesuai hak akses** — role-based home screen.
2. **Administrasi pengguna dan role** — create, edit, assign, archive dynamic roles.
3. **Dynamic RBAC** — permission and data scope engine on PostgreSQL.
4. **Master organisasi dan lokasi** — HO, PIBC, RPC/SC, Pangsub, Kantor Perawatan.
5. **Manajemen aset** — register, ownership, location, mutation, category, stock opname, history.
6. **Peminjaman dan pengembalian** — availability validation, approval workflow, BAST.
7. **Helpdesk / IT ticketing** — ticket lifecycle, status, priority, assignment, notification (IT direct to IT Support).
8. **Notifikasi** — cron-based attention sweep, emails, telegram.
9. **Audit trail** — immutable audit log.
10. **Administration Control Panel** — admin dashboard for superadmin/IT Support.

### B. Modules per assignment and configuration

1. **Pemeliharaan aset** — maintenance schedule, work order, service history.
2. **GA** — configurable read-only visibility of selected IT asset categories (IS, NOT IT asset management rights).
3. **PIBC ME** — meeting room booking (separate app, may integrate).
4. **Manipulasi kontrak** — vendor management, contract lifecycle.

### C. Pengembangan mendatang (scope forthcoming)

1. Booking kendaraan.
2. Integrasi aplikasi ruang rapat.
3. Agent inventaris endpoint Windows/Linux.
4. Integrasi sistem eksternal lainnya.

> **Note on meeting room**: the existing meeting room booking app is a separate module that can integrate. Do not assume it is part of a single unified application.

---

## 🔐 Model Pengguna dan RBAC

Role bersifat **dinamis**, bukan statis hard-coded.

### 1. Role

- Setiap user dapat memiliki **beberapa role**.
- Ketika role berubah, seluruh sesi aktif untuk pengguna tersebut **diresikan ulang** (all sessions invalidated).
- Only the `Superadmin` can create and configure roles and permissions.
- Superadmin cannot be archived, disabled, or lose the last active Superadmin (recovery protection).

### 2. Permission

- Coarse-grained resource permission: `view`, `create`, `update`, `delete`, `approve`, `reject`, `assign`, `transfer`, `export`, `manage`.
- Centralized in `permissions` table.
- Grant per role (role_permissions) or directly (user_permission).
- Enforced on all API endpoints.

### 3. Data scope

- Fine-grained record restriction: `resource_type` + `target_type` + `target_id`.
- Example: user A can only see asset AST-001, user B can see all IT assets, etc.

### 4. Location scope

- `location_scopes` table: which physical office locations a user can access.
- Locations: HO, PIBC, RPC/SC, Pangsub, Kantor Perawatan.

### 5. Menu and module visibility

- Menu visibility controlled by `modules`, `menu_items`, and `menu_items_assignment` tables.
- This is **display only** — the backend always enforces permission and data scope.
- A hidden menu does not mean access is disallowed; a visible menu does not mean access is granted.

### 6. Ownership and data scope

- Asset ownership is separate from location: `asset.owner_division` (domain), `asset.asset_location_id` (physical), user role assignment, `data_scopes`.
- Asset availability checks (loan, return, approval) enforce ownership, permission, and scope.

### 7. Superadmin

- Superadmin has full administrative access.
- **Last active superadmin cannot be archived, disabled, or deleted** — protects recovery.

### Jabatan, unit organisasi, lokasi — independent concepts

- Jabatan: function level (e.g., Staf, Kasi, Direktur).
- Unit organisasi: department unit (e.g., IT, GA).
- Lokasi: physical office (e.g., HO, PIBC, RPC/SC, Pangsub, Kantor Perawatan).
- Role: access group created by configuration.
- These are separate in the database and UI.

### Lokasi aktif

- HO — Head Office.
- PIBC — Pangkalan Inspeksi dan Bisnis Cabang.
- RPC/SC — Supply Chain / Regional Procurement Center.
- Pangsub — Payroll Subdistrict.
- Kantor Perawatan — maintenance workshop.

---

## 🏢 Organisasi dan Lokasi

Active locations for RBAC:

- **HO** — Head Office.
- **PIBC** — Pangkalan Inspeksi dan Bisnis Cabang.
- **RPC/SC** — Supply Chain / Regional Procurement Center.
- **Pangsub** — Payroll Subdistrict.
- **Kantor Perawatan** — maintenance workshop.

The current online **Supply Chain** uses the name **RPC** per project decision. RPC/SC and PIBC are operational locations, not organizational roles or divisions.

---

## 📦 Kepemilikan aset

- **IT** owns IT computing assets across locations — create, update, and manage IT assets anywhere.
- **GA** owns GA assets (admin) and receives **configurable read-only visibility** of selected IT asset categories (programming, not management rights).
- **Karyawan biasa** receive access per assignment.
- Asset ownership, physical location, management, and user are independent attributes.

---

## 🚀 Menjalankan Sistem

### Prerequisites

- Docker Engine / Docker Desktop with Docker Compose v2.
- `.env` file created from `.env.example`.

### Configuration

```bash
cp .env.example .env
# Edit .env:
# - PGADMIN_PASSWORD: secure bootstrap admin password
# - PGAPP_PASSWORD: app connection password (non-superuser)
# - GABAH_INITIAL_ADMIN_PASSWORD: admin bootstrap password (unique, strong)
# - GABAH_INITIAL_USER_PASSWORD: initial user bootstrap password
# - GABAH_RATE_LIMIT_SECRET: independent 32+ byte secret shared by replicas
```

### Running

```bash
docker compose config          # validate config
docker compose up -d --build   # start
docker compose ps              # status
docker compose logs -f --tail=200 app   # app logs
```

#### Health check and startup

App waits for PostgreSQL healthcheck. If migration or DB is unavailable, then fails immediately.

#### Stop without deleting data

```bash
docker compose down          # named volumes persist
docker compose up -d --build # restart
```

**Never use `docker compose down -v` for normal operations** (would delete PostgreSQL data and uploads).

### Build and test

```bash
npm ci
npm run build          # build frontend + server
npm run lint           # TypeScript typecheck
npm test               # run relevant suites
```

### Deployment

Run `chmod +x deploy.sh && ./deploy.sh` on Linux server after preparing production `.env`.

---

## 📁 Struktur Direktori Utama (Runtime Active)

```
/
├── server.ts                  # Server Express entry (production)
├── server/
│   ├── app/                   # Express app factory and routes
│   ├── auth/                  # Authentication (sessions, password hashing, refresh)
│   ├── authorization/         # Dynamic RBAC engine (permission, data scope, location scope)
│   ├── infrastructure/        # DB, session store, password hashing, logging
│   ├── adapters/              # Express middleware
│   ├── module-menu/           # Module / menu engine
│   ├── config/                # Environment validation
│   ├── migrations/            # 52 SQL migrations
│   ├── server.ts              # Thin HTTP entry (create app + listen)
│   └── ...
├── src/                       # Frontend React 19 SPA
│   ├── components/
│   │   ├── ui/                # Form, table, dialog, toast primitives
│   │   ├── layout/            # Sidebar, Header, PageLayout, ResponsiveDrawer
│   │   ├── common/            # Skeleton, EmptyState, ErrorState
│   │   └── views/             # Role-scoped views
│   ├── services/              # gabahApi, gabahService, rbacService
│   ├── dashboard/             # Dynamic role dashboard
│   ├── navigation/            # Dynamic role navigation
│   ├── styles/design-tokens.css
│   └── main.tsx
├── scripts/                   # Tests, build scripts, CI verification scripts
├── docs/                      # Documentation
└── .github/workflows/         # CI/CD
```

**Runtime and modules**

- `server.ts` is the **current runtime entry point**.
- The backend is being migrated to a layered modular monolith, but until the migration is complete, `server.ts` remains authoritative.
- Modules (RBAC, asset, loan, ticketing, etc.) are implemented as services/coordinators.

---

## 📚 Dokumentasi Utama & Peta Acuan

| Dokumen | Status | Otoritas |
|---|---|---|
| [PROJECT-CONTEXT.md](./docs/PROJECT-CONTEXT.md) | Produk | Business decisions |
| [IMPLEMENTATION-TRUTH-REGISTER.md](./docs/IMPLEMENTATION-TRUTH-REGISTER.md) | Implementasi | Source truth |
| [AI-CHANGE-GUARDRAILS.md](./docs/AI-CHANGE-GUARDRAILS.md) | Eng | Change guardrails |
| [v2/PRD.md](./docs/v2/PRD.md) | Produk | Full V2 scope |

### Arsitektur & keamanan

- [docs/architecture/ARCHITECTURE.md](./docs/architecture/ARCHITECTURE.md)
- [docs/architecture/RBAC.md](./docs/architecture/RBAC.md)
- [docs/architecture/DATABASE-DESIGN.md](./docs/architecture/DATABASE-DESIGN.md)
- [docs/architecture/API-DESIGN.md](./docs/architecture/API-DESIGN.md)
- [docs/architecture/DECISIONS.md](./docs/architecture/DECISIONS.md)
- [docs/architecture/OWASP-TOP10.md](./docs/architecture/OWASP-TOP10.md)

### Desain & pengujian

- [docs/design/DESIGN-SYSTEM.md](./docs/design/DESIGN-SYSTEM.md)
- [docs/testing/UAT.md](./docs/testing/UAT.md)

### Riwayat pekerjaan

- [docs/progress/WORKLOG-2026-11-30.md](./docs/progress/WORKLOG-2026-11-30.md) — daily work log
- [docs/progress/WORKLOG-2026-11-30-RUNTIME.md](./docs/progress/WORKLOG-2026-11-30-RUNTIME.md) — runtime and CI recovery worklog

---

## 🛠️ Toolbox

| Task | Command |
|---|---|
| Install / start | `docker compose up -d --build` |
| Status | `docker compose ps` |
| Logs | `docker compose logs -f --tail=200 app` |
| Restart | `docker compose up -d --build` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Test | `npm run test*` |

---

## 🔒 Security Baseline

- All API endpoints enforce authentication and authorization (UI hiding is not security).
- Password hashing with bcrypt.
- `HttpOnly`, `Secure`, `SameSite=strict` session cookies.
- HTTPS and HSTS in production.
- CSP header (report-only initial rollout).
- Rate limiting on login and public endpoints.
- Audit trail and immutable logs.
- Secrets never committed (`.env` excluded, `*.session` and `*.token` denied).
- Secrets and debug data never persist to `server/data/`.

---

## ⚠️ Known limitations

- Dynamic asset numbering format is still under standardization.
- Desktop client (endpoints Windows/Linux) is not yet delivered.
- Multi-region deployment requires external reference and testing.

---

## 🙏 Credits

GABAH is developed by the engineering team. All rights reserved.
