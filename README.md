# ProjectFlow

A consulting/staffing operations platform for managing employees, customers, projects, resource allocation, milestones, and invoices.

## Tech stack

| Layer | Technology |
|---|---|
| UI | React 18, TypeScript, Tailwind CSS |
| Build | Vite 5 |
| Database | Supabase (PostgreSQL + PostgREST) |
| API docs | Redoc (OpenAPI 3.1) |

---

## Quick start

### 1 — Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Open the **SQL Editor** and run the two files in order:
   ```
   supabase/schema.sql   ← creates all tables, indexes, and RLS policies
   supabase/seed.sql     ← inserts sample data (optional but recommended)
   ```
3. Copy your **Project URL** and **anon public key** from **Settings → API**.

### 2 — Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 3 — Install and run

```bash
npm install
npm run dev        # development server → http://localhost:5173
npm run build      # type-check + production build
npm run preview    # serve production build locally
```

---

## API documentation

Interactive API reference is available at **`http://localhost:5173/api-docs.html`** while the dev server is running (or at `/api-docs.html` on any deployment). It is also linked from the sidebar under **API Docs**.

The underlying spec lives at [`public/openapi.yaml`](public/openapi.yaml) — a full OpenAPI 3.1 document covering all 12 database tables, CRUD operations, PostgREST filter/embed syntax, and authentication headers.

---

## Project structure

```
src/
├── lib/
│   ├── supabase.ts        Supabase client (reads .env)
│   └── mockData.ts        Seed data (used as fallback defaults)
├── services/              One file per entity — all DB calls live here
│   ├── employees.ts
│   ├── customers.ts
│   ├── projects.ts
│   ├── budgets.ts
│   ├── allocations.ts     Handles week_data ↔ allocation_weeks normalisation
│   ├── milestones.ts
│   ├── invoices.ts
│   ├── settings.ts        Users, groups, dropdown values
│   └── audit.ts
├── pages/                 One file per navigation page
├── components/ui/         DataTable, Modal, FormField, Badge
├── utils/
│   ├── helpers.ts         Week string utilities, WEEKS array, experience calc
│   └── exportImport.ts    CSV export/import for every entity
├── types.ts               All TypeScript interfaces
└── App.tsx                Global state, async handlers, routing, sidebar

supabase/
├── schema.sql             Full DB schema — run first
└── seed.sql               Sample data — run after schema

public/
├── openapi.yaml           OpenAPI 3.1 spec
└── api-docs.html          Redoc viewer
```

---

## Database schema overview

All state is stored in Supabase PostgreSQL. Entities are linked by **name string** (e.g. `customer_name`, `project_name`) rather than foreign-key IDs — this is a deliberate design choice in the original app that is preserved in the DB schema.

| Table | Key columns | Notes |
|---|---|---|
| `employees` | `emp_id` (unique) | `status`: Active / Exited |
| `customers` | `customer_name` (unique) | `valid_from/to`: week-string format `DD-Mon-YY` |
| `projects` | `(customer_name, project_name)` unique | `valid_from/to`: week-string format |
| `project_budgets` | FK by name to projects | Hours per SOW role |
| `allocations` | `(customer_name, project_name, employee_name)` unique | Header row only |
| `allocation_weeks` | FK → `allocations.id` (CASCADE) | One row per week per allocation; `fte` = % of 40-hr week (0–100) |
| `milestones` | FK by name to projects | |
| `invoices` | FK by name to projects | |
| `app_users` | `username` (unique) | Application-level users, not Supabase Auth users |
| `user_groups` | `group_name` (unique) | Permissions stored as JSONB |
| `audit_logs` | append-only | Written fire-and-forget on every mutation |
| `dropdown_values` | `category` (unique) | Configurable option lists |

**Row Level Security** is enabled on all tables with a permissive anon policy for development. Tighten these policies by integrating [Supabase Auth](https://supabase.com/docs/guides/auth) when ready for production.

---

## Key design notes

- **All state lives in `App.tsx`** — data is loaded once on mount via `Promise.all`, then each handler writes to Supabase and updates local state (optimistic UI). No external state library is used.
- **Cascade deletes are application-level** — deleting a customer cascades to its projects, budgets, allocations, milestones, and invoices via explicit service calls in `App.tsx` handlers (not via DB-level `ON DELETE CASCADE`), because the name-based linking prevents FK constraints.
- **Week strings** — allocation weeks use a `DD-Mon-YY` format (e.g. `06-Jan-25`). The `WEEKS` constant in `src/utils/helpers.ts` pre-generates every Monday from Dec 2019 to Dec 2040.
- **CSV import/export** — every entity supports CSV round-trip via `src/utils/exportImport.ts`. Import is upsert-by-natural-key; the same natural keys are used in Supabase `upsert` calls.
