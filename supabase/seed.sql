-- Seed data for ProjectFlow — mirrors src/lib/mockData.ts
-- Run AFTER schema.sql in the Supabase SQL editor.

-- ── Dropdown values ──────────────────────────────────────────────────────────
INSERT INTO dropdown_values (category, values) VALUES
  ('department',       ARRAY['Engineering','QA','DevOps','Management','Design']),
  ('designation',      ARRAY['Junior Developer','Senior Developer','Tech Lead','Project Manager','QA Engineer','DevOps Engineer','UI/UX Designer','Business Analyst']),
  ('primary_skill',    ARRAY['Python','Java','React','Node.js','Angular','DevOps','QA','UI/UX','Data Science']),
  ('billing_currency', ARRAY['USD','EUR','GBP','INR','AUD']),
  ('customer_status',  ARRAY['Active','Inactive','Archived']),
  ('project_type',     ARRAY['Fixed Price','Time & Material','Retainer','Milestone Based']),
  ('project_manager',  ARRAY['TBD','Alice Johnson','Bob Smith','Carol Davis']),
  ('project_status',   ARRAY['Active','Completed','On Hold','Cancelled'])
ON CONFLICT (category) DO UPDATE SET values = EXCLUDED.values;

-- ── Employees ────────────────────────────────────────────────────────────────
INSERT INTO employees (emp_name, emp_id, doj, doe, department, designation, primary_skill, secondary_skills, prev_experience, status) VALUES
  ('Alice Johnson','EMP001','2020-03-15', NULL,'Engineering','Tech Lead','React',        ARRAY['Node.js','TypeScript'],'3.06','Active'),
  ('Bob Smith',    'EMP002','2019-07-01', NULL,'Engineering','Senior Developer','Python', ARRAY['Django','FastAPI'],   '4.00','Active'),
  ('Carol Davis',  'EMP003','2021-01-10', NULL,'QA',          'QA Engineer','QA',         ARRAY['Selenium','Cypress'], '2.03','Active'),
  ('David Lee',    'EMP004','2018-09-20','2024-06-30','DevOps','DevOps Engineer','DevOps',ARRAY['Kubernetes','Terraform'],'5.00','Exited'),
  ('Eve Martinez', 'EMP005','2022-04-01', NULL,'Design',      'UI/UX Designer','UI/UX',  ARRAY['Figma','Adobe XD'],  '1.06','Active'),
  ('Frank Wilson', 'EMP006','2020-11-15', NULL,'Engineering','Junior Developer','Java',   ARRAY['Spring Boot'],        '0.09','Active')
ON CONFLICT (emp_id) DO NOTHING;

-- ── Customers ────────────────────────────────────────────────────────────────
INSERT INTO customers (customer_name, legal_entity_name, billing_address, billing_currency, msa_signed, valid_from, valid_to, msa_termination_notice, customer_status) VALUES
  ('Acme Corp',      'Acme Corporation Ltd',        '123 Main St, New York, NY 10001',         'USD','Yes','16-Dec-19','12-Jan-26',30,'Active'),
  ('TechGiant Inc',  'TechGiant Incorporated',      '456 Tech Blvd, San Francisco, CA 94105',  'USD','Yes','06-Jan-20','02-Feb-26',60,'Active'),
  ('EuroSoft GmbH',  'EuroSoft GmbH & Co. KG',     'Hauptstrasse 10, Berlin 10115',            'EUR','Yes','03-Feb-20','30-Mar-26',45,'Active'),
  ('RetroSystems',   'Retro Systems Ltd',           '789 Old Road, London SW1A 1AA',            'GBP','No', '02-Mar-20','31-Aug-24',30,'Archived')
ON CONFLICT (customer_name) DO NOTHING;

-- ── Projects ─────────────────────────────────────────────────────────────────
INSERT INTO projects (customer_name, project_name, project_type, project_manager, currency, tcv, sow_signed, project_status, tenure_weeks, valid_from, valid_to, po_reference) VALUES
  ('Acme Corp',     'Portal Redesign',    'Fixed Price',     'Alice Johnson','USD',250000,'Yes','Active',   52,'06-Jan-25','05-Jan-26', NULL),
  ('Acme Corp',     'API Integration',    'Time & Material', 'Bob Smith',   'USD',120000,'Yes','Active',   26,'06-Jan-25','07-Jul-25','PO-2025-001'),
  ('TechGiant Inc', 'ML Platform',        'Retainer',        'Alice Johnson','USD',500000,'Yes','Active',  104,'03-Feb-25','02-Feb-26', NULL),
  ('EuroSoft GmbH', 'E-Commerce Revamp', 'Milestone Based', 'Carol Davis', 'EUR',180000,'Yes','On Hold',   40,'03-Mar-25','08-Dec-25', NULL),
  ('TechGiant Inc', 'Legacy Migration',   'Fixed Price',     'Bob Smith',   'USD', 75000,'Yes','Completed', 20,'06-Jan-25','26-May-25', NULL)
ON CONFLICT (customer_name, project_name) DO NOTHING;

-- ── Project budgets ──────────────────────────────────────────────────────────
INSERT INTO project_budgets (customer_name, project_name, project_type, role, sow_budget) VALUES
  ('Acme Corp',    'Portal Redesign', 'Fixed Price','Tech Lead',       20),
  ('Acme Corp',    'Portal Redesign', 'Fixed Price','Senior Developer', 40),
  ('Acme Corp',    'Portal Redesign', 'Fixed Price','QA Engineer',     20),
  ('Acme Corp',    'Portal Redesign', 'Fixed Price','Investments',      0),
  ('TechGiant Inc','ML Platform',     'Retainer',  'Data Scientist',   50),
  ('TechGiant Inc','ML Platform',     'Retainer',  'Senior Developer', 30),
  ('TechGiant Inc','ML Platform',     'Retainer',  'Investments',       0);

-- ── Allocations + weeks ──────────────────────────────────────────────────────
INSERT INTO allocations (customer_name, project_name, project_manager, project_type, project_status, sow_role, employee_name, employee_id, skill) VALUES
  ('Acme Corp',    'Portal Redesign','Alice Johnson','Fixed Price','Active','Tech Lead',       'Alice Johnson','EMP001','React'),
  ('Acme Corp',    'Portal Redesign','Alice Johnson','Fixed Price','Active','Senior Developer','Bob Smith',    'EMP002','Python'),
  ('TechGiant Inc','ML Platform',   'Alice Johnson','Retainer',   'Active','Data Scientist',  'Frank Wilson', 'EMP006','Java');

-- Alice Johnson weeks (id = 1)
INSERT INTO allocation_weeks (allocation_id, week_str, fte)
  SELECT id, w.week_str, w.fte FROM allocations
  CROSS JOIN (VALUES ('06-Jan-25',100),('13-Jan-25',100),('20-Jan-25',80),('27-Jan-25',100)) AS w(week_str,fte)
  WHERE employee_name = 'Alice Johnson' AND project_name = 'Portal Redesign';

-- Bob Smith weeks (id = 2)
INSERT INTO allocation_weeks (allocation_id, week_str, fte)
  SELECT id, w.week_str, w.fte FROM allocations
  CROSS JOIN (VALUES ('06-Jan-25',80),('13-Jan-25',80),('20-Jan-25',100),('27-Jan-25',80)) AS w(week_str,fte)
  WHERE employee_name = 'Bob Smith' AND project_name = 'Portal Redesign';

-- Frank Wilson weeks (id = 3)
INSERT INTO allocation_weeks (allocation_id, week_str, fte)
  SELECT id, w.week_str, w.fte FROM allocations
  CROSS JOIN (VALUES ('03-Feb-25',100),('10-Feb-25',100),('17-Feb-25',100)) AS w(week_str,fte)
  WHERE employee_name = 'Frank Wilson' AND project_name = 'ML Platform';

-- ── Milestones ───────────────────────────────────────────────────────────────
INSERT INTO milestones (customer_name, project_name, milestone_name, milestone_amount, due_date, actual_date, actual_amount, status) VALUES
  ('Acme Corp',    'Portal Redesign','Discovery & Design Phase',100000,'2025-02-28','2025-03-05',100000,'Paid'),
  ('Acme Corp',    'Portal Redesign','Development Phase 1',    100000,'2025-05-31', NULL,         NULL,  'Invoiced'),
  ('Acme Corp',    'Portal Redesign','UAT & Launch',           100000,'2025-09-30', NULL,         NULL,  'Pending'),
  ('TechGiant Inc','ML Platform',   'Q1 Retainer',            125000,'2025-03-31','2025-03-28', 125000,'Paid'),
  ('TechGiant Inc','ML Platform',   'Q2 Retainer',            125000,'2025-06-30', NULL,         NULL,  'Overdue'),
  ('EuroSoft GmbH','E-Commerce Revamp','Kickoff Milestone',    45000,'2025-04-30', NULL,         NULL,  'Pending');

-- ── Invoices ─────────────────────────────────────────────────────────────────
INSERT INTO invoices (customer_name, project_name, milestone_name, invoice_number, invoice_date, amount, currency, status, due_date, payment_date) VALUES
  ('Acme Corp',    'Portal Redesign','Discovery & Design Phase','INV-2025-001','2025-03-10', 50000,'USD','Paid',   '2025-04-10','2025-04-05'),
  ('Acme Corp',    'Portal Redesign','Development Phase 1',     'INV-2025-002','2025-06-01',100000,'USD','Sent',   '2025-07-01', NULL),
  ('TechGiant Inc','ML Platform',   'Q1 Retainer',              'INV-2025-003','2025-03-25',125000,'USD','Paid',   '2025-04-25','2025-04-20');

-- ── Users ────────────────────────────────────────────────────────────────────
INSERT INTO app_users (username, full_name, email, group_name, is_active, created_at) VALUES
  ('admin',  'Administrator',  'admin@company.com',  'Admin',  true,'2025-01-01T00:00:00Z'),
  ('manager','Project Manager','manager@company.com','Manager',true,'2025-01-15T00:00:00Z'),
  ('viewer', 'Read Only User', 'viewer@company.com', 'Viewer', true,'2025-02-01T00:00:00Z')
ON CONFLICT (username) DO NOTHING;

-- ── User groups ──────────────────────────────────────────────────────────────
INSERT INTO user_groups (group_name, description, permissions) VALUES
  ('Admin',  'Full system access', '{"dashboard":{"view":true,"edit":true,"delete":true},"employees":{"view":true,"edit":true,"delete":true},"customers":{"view":true,"edit":true,"delete":true},"projects":{"view":true,"edit":true,"delete":true},"budget":{"view":true,"edit":true,"delete":true},"allocation":{"view":true,"edit":true,"delete":true},"availability":{"view":true,"edit":true,"delete":true},"invoices":{"view":true,"edit":true,"delete":true},"settings":{"view":true,"edit":true,"delete":true}}'),
  ('Manager','All features except Settings', '{"dashboard":{"view":true,"edit":true,"delete":false},"employees":{"view":true,"edit":true,"delete":false},"customers":{"view":true,"edit":true,"delete":false},"projects":{"view":true,"edit":true,"delete":false},"budget":{"view":true,"edit":true,"delete":false},"allocation":{"view":true,"edit":true,"delete":false},"availability":{"view":true,"edit":true,"delete":false},"invoices":{"view":true,"edit":true,"delete":false},"settings":{"view":false,"edit":false,"delete":false}}'),
  ('Viewer', 'Read-only: dashboard, availability, invoices', '{"dashboard":{"view":true,"edit":false,"delete":false},"employees":{"view":false,"edit":false,"delete":false},"customers":{"view":false,"edit":false,"delete":false},"projects":{"view":false,"edit":false,"delete":false},"budget":{"view":false,"edit":false,"delete":false},"allocation":{"view":false,"edit":false,"delete":false},"availability":{"view":true,"edit":false,"delete":false},"invoices":{"view":true,"edit":false,"delete":false},"settings":{"view":false,"edit":false,"delete":false}}')
ON CONFLICT (group_name) DO NOTHING;

-- ── Sample audit log ─────────────────────────────────────────────────────────
INSERT INTO audit_logs (timestamp, username, full_name, action, entity_type, entity_id, entity_name, changes) VALUES
  ('2025-01-15T09:23:11Z','admin','Administrator','CREATE','Employee','1','Alice Johnson','{"emp_name":"Alice Johnson","emp_id":"EMP001"}'),
  ('2025-01-16T10:05:33Z','admin','Administrator','CREATE','Customer','1','Acme Corp',    '{"customer_name":"Acme Corp"}'),
  ('2025-01-20T14:11:02Z','manager','Project Manager','CREATE','Project','1','Portal Redesign','{"project_name":"Portal Redesign"}');
