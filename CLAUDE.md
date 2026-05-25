# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start the Vite dev server.
- `npm run build` — type-check (`tsc`) then build for production. This is the only way TypeScript is checked; there is no separate lint or typecheck script.
- `npm run preview` — serve the production build locally.

There is no test suite, linter, or test runner configured.

## Architecture

ProjectFlow is a single-page React + TypeScript + Tailwind app for managing consulting/staffing operations (employees, customers, projects, budgets, resource allocation, milestones, invoices). It is built with Vite.

### State lives entirely in `App.tsx` — there is no backend or persistence

[src/App.tsx](src/App.tsx) is the single source of truth. It holds every entity collection in `useState` (employees, customers, projects, budgets, allocations, milestones, invoices, users, groups, auditLogs, dropdowns), seeded from [src/lib/mockData.ts](src/lib/mockData.ts). State is in-memory only: **a page refresh resets everything**. There is no router — `page` state drives a `switch` in `renderPage()`, and the sidebar `NAV_GROUPS` array defines navigation.

All mutations flow through handler objects defined in `App.tsx` (`empHandlers`, `custHandlers`, `projHandlers`, etc.) that are spread as props into page components. Pages are presentational + local UI state; they never own entity data. New entity IDs come from the module-level `uid()` counter starting at 1000.

### Entities are linked by name string, not by ID

This is the most important cross-cutting concept. Allocations, budgets, milestones, and invoices reference their parent customer/project/employee by **name** (`customer_name`, `project_name`, `employee_name`), not foreign-key ID. The composite key for a project is effectively `` `${customer_name}||${project_name}` ``.

Consequences to respect when editing:
- **Cascading deletes and referential-integrity checks are manual** and implemented inline in the `App.tsx` handlers. `custHandlers.onDelete` and `projHandlers.onDelete` block deletion when linked allocations/invoices exist (suggesting Archive instead), cascade-delete budgets/milestones, and clean up orphaned records. Renaming a customer/project does NOT update children — be aware this can orphan records.
- "Orphaned" records = allocations/invoices whose parent project no longer exists. The Allocation page surfaces these and `allocHandlers.onDeleteOrphan` removes them.
- Audit logging is manual: every handler calls `addAudit(...)` to append an `AuditLog`. Keep this up when adding mutations.

### Time-series allocation model

Resource allocation is week-bucketed. [src/utils/helpers.ts](src/utils/helpers.ts) generates the global `WEEKS` array (Mondays from Dec 2019 to Dec 2040) formatted as `DD-Mon-YY` (e.g. `16-Dec-19`). An `Allocation.week_data` is a `Record<weekString, number>` where the number is fractional FTE for that week (0–1). Availability is derived as `1 - sum(allocations for that week)`. Week strings are the canonical format throughout; use `weekStrToDate`, `weekIndex`, and `snapToMonday` rather than re-parsing dates by hand.

### CSV import/export

[src/utils/exportImport.ts](src/utils/exportImport.ts) handles all CSV I/O (the only "persistence" mechanism). Each entity has `exportX`, `downloadXTemplate`, and `importX` functions. Imports are **upsert by natural key** (e.g. employee by `Emp ID`, project by customer+project name) and return `{ added, updated, result }` where `result` is the full new array to pass into the corresponding `onImport` handler. CSV column headers are human-readable strings and must stay in sync between the export, template, and import functions for an entity.

### Layout conventions

- Shared primitives in [src/components/ui/](src/components/ui/): `DataTable` (generic, with per-column filtering), `Modal`, `FormField`/`Select`, `Badge`.
- One file per page in [src/pages/](src/pages/), each receiving data + handlers as props from `App.tsx`.
- Styling is Tailwind utility classes inline in JSX; there is no component CSS beyond [src/index.css](src/index.css).
- TypeScript `strict` is **off** and unused locals/params are allowed (see [tsconfig.json](tsconfig.json)), so the compiler will not catch many common issues — rely on careful reading.
