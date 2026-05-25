-- ProjectFlow schema
-- Run this in the Supabase SQL editor to initialise the database.

-- ── Tables ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS employees (
  id            BIGSERIAL PRIMARY KEY,
  emp_name      TEXT NOT NULL,
  emp_id        TEXT UNIQUE NOT NULL,
  doj           TEXT,
  doe           TEXT,
  department    TEXT,
  designation   TEXT,
  primary_skill TEXT,
  secondary_skills TEXT[] NOT NULL DEFAULT '{}',
  prev_experience  TEXT,
  status        TEXT NOT NULL DEFAULT 'Active'
                  CHECK (status IN ('Active','Exited')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
  id                      BIGSERIAL PRIMARY KEY,
  customer_name           TEXT UNIQUE NOT NULL,
  legal_entity_name       TEXT NOT NULL,
  billing_address         TEXT,
  billing_currency        TEXT NOT NULL DEFAULT 'USD',
  msa_signed              TEXT NOT NULL DEFAULT 'Yes' CHECK (msa_signed IN ('Yes','No')),
  valid_from              TEXT,
  valid_to                TEXT,
  msa_termination_notice  INTEGER,
  customer_status         TEXT NOT NULL DEFAULT 'Active'
                            CHECK (customer_status IN ('Active','Inactive','Archived')),
  file_attachment         TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS projects (
  id                 BIGSERIAL PRIMARY KEY,
  customer_name      TEXT NOT NULL,
  project_name       TEXT NOT NULL,
  project_type       TEXT,
  project_manager    TEXT,
  currency           TEXT NOT NULL DEFAULT 'USD',
  tcv                NUMERIC,
  sow_signed         TEXT NOT NULL DEFAULT 'Yes' CHECK (sow_signed IN ('Yes','No')),
  project_status     TEXT NOT NULL DEFAULT 'Active',
  tenure_weeks       INTEGER,
  valid_from         TEXT,
  valid_to           TEXT,
  po_reference       TEXT,
  termination_notice INTEGER,
  UNIQUE (customer_name, project_name)
);

CREATE TABLE IF NOT EXISTS project_budgets (
  id            BIGSERIAL PRIMARY KEY,
  customer_name TEXT NOT NULL,
  project_name  TEXT NOT NULL,
  project_type  TEXT,
  role          TEXT,
  sow_budget    NUMERIC NOT NULL DEFAULT 0
);

-- Allocation header (no week_data column — weeks are in allocation_weeks)
CREATE TABLE IF NOT EXISTS allocations (
  id             BIGSERIAL PRIMARY KEY,
  customer_name  TEXT NOT NULL,
  project_name   TEXT NOT NULL,
  project_manager TEXT,
  project_type   TEXT,
  project_status TEXT,
  sow_role       TEXT,
  employee_name  TEXT NOT NULL,
  employee_id    TEXT,
  lwd            TEXT,
  skill          TEXT,
  UNIQUE (customer_name, project_name, employee_name)
);

-- Normalised week data (0-100 integer percentage per week)
CREATE TABLE IF NOT EXISTS allocation_weeks (
  id            BIGSERIAL PRIMARY KEY,
  allocation_id BIGINT NOT NULL REFERENCES allocations(id) ON DELETE CASCADE,
  week_str      TEXT NOT NULL,
  fte           NUMERIC NOT NULL DEFAULT 0,
  UNIQUE (allocation_id, week_str)
);

CREATE TABLE IF NOT EXISTS milestones (
  id               BIGSERIAL PRIMARY KEY,
  customer_name    TEXT NOT NULL,
  project_name     TEXT NOT NULL,
  milestone_name   TEXT NOT NULL,
  milestone_amount NUMERIC,
  due_date         TEXT,
  actual_date      TEXT,
  actual_amount    NUMERIC,
  status           TEXT NOT NULL DEFAULT 'Pending'
                     CHECK (status IN ('Pending','Invoiced','Paid','Overdue'))
);

CREATE TABLE IF NOT EXISTS invoices (
  id                   BIGSERIAL PRIMARY KEY,
  customer_name        TEXT NOT NULL,
  project_name         TEXT NOT NULL,
  milestone_id         BIGINT,
  milestone_name       TEXT,
  invoice_number       TEXT,
  invoice_date         TEXT,
  billing_period_start TEXT,
  billing_period_end   TEXT,
  amount               NUMERIC NOT NULL DEFAULT 0,
  currency             TEXT NOT NULL DEFAULT 'USD',
  status               TEXT NOT NULL DEFAULT 'Draft'
                         CHECK (status IN ('Draft','Sent','Paid','Overdue','Cancelled')),
  due_date             TEXT,
  payment_date         TEXT
);

CREATE TABLE IF NOT EXISTS app_users (
  id         BIGSERIAL PRIMARY KEY,
  username   TEXT UNIQUE NOT NULL,
  full_name  TEXT NOT NULL,
  email      TEXT UNIQUE NOT NULL,
  group_name TEXT NOT NULL,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_groups (
  id          BIGSERIAL PRIMARY KEY,
  group_name  TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  permissions JSONB NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id          BIGSERIAL PRIMARY KEY,
  timestamp   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  username    TEXT NOT NULL,
  full_name   TEXT NOT NULL,
  action      TEXT NOT NULL CHECK (action IN ('CREATE','UPDATE','DELETE','ARCHIVE','EXIT')),
  entity_type TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  entity_name TEXT NOT NULL,
  changes     JSONB NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS dropdown_values (
  id       BIGSERIAL PRIMARY KEY,
  category TEXT UNIQUE NOT NULL,
  values   TEXT[] NOT NULL DEFAULT '{}'
);

-- ── Indexes ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_employees_status         ON employees(status);
CREATE INDEX IF NOT EXISTS idx_customers_status         ON customers(customer_status);
CREATE INDEX IF NOT EXISTS idx_projects_customer        ON projects(customer_name);
CREATE INDEX IF NOT EXISTS idx_projects_status          ON projects(project_status);
CREATE INDEX IF NOT EXISTS idx_budgets_project          ON project_budgets(customer_name, project_name);
CREATE INDEX IF NOT EXISTS idx_allocations_project      ON allocations(customer_name, project_name);
CREATE INDEX IF NOT EXISTS idx_allocations_employee     ON allocations(employee_name);
CREATE INDEX IF NOT EXISTS idx_allocation_weeks_alloc   ON allocation_weeks(allocation_id);
CREATE INDEX IF NOT EXISTS idx_milestones_project       ON milestones(customer_name, project_name);
CREATE INDEX IF NOT EXISTS idx_invoices_project         ON invoices(customer_name, project_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_ts            ON audit_logs(timestamp DESC);

-- ── Row Level Security ───────────────────────────────────────────────────────
-- These permissive policies allow the anon key full access.
-- Tighten these once you integrate Supabase Auth.

ALTER TABLE employees         ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers         ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects          ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_budgets   ENABLE ROW LEVEL SECURITY;
ALTER TABLE allocations       ENABLE ROW LEVEL SECURITY;
ALTER TABLE allocation_weeks  ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones        ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices          ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_users         ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_groups       ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs        ENABLE ROW LEVEL SECURITY;
ALTER TABLE dropdown_values   ENABLE ROW LEVEL SECURITY;

DO $$ DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['employees','customers','projects','project_budgets',
    'allocations','allocation_weeks','milestones','invoices','app_users',
    'user_groups','audit_logs','dropdown_values']
  LOOP
    EXECUTE format('CREATE POLICY "anon_all" ON %I FOR ALL TO anon USING (true) WITH CHECK (true)', tbl);
  END LOOP;
END $$;
