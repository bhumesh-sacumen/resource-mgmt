export interface Employee {
  id: number;
  emp_name: string;
  emp_id: string;
  doj?: string;
  doe?: string;
  department?: string;
  designation?: string;
  primary_skill?: string;
  secondary_skills: string[];
  prev_experience?: string;
  status: 'Active' | 'Exited';
  current_experience?: string;
  total_experience?: string;
}

export interface Customer {
  id: number;
  customer_name: string;
  legal_entity_name: string;
  billing_address?: string;
  billing_currency: string;
  msa_signed: 'Yes' | 'No';
  valid_from?: string;
  valid_to?: string;
  msa_termination_notice?: number;
  customer_status: 'Active' | 'Inactive' | 'Archived';
  file_attachment?: string;
}

export interface Project {
  id: number;
  customer_name: string;
  project_name: string;
  project_type?: string;
  project_manager?: string;
  currency: string;
  tcv?: number;
  sow_signed: 'Yes' | 'No';
  project_status: 'Active' | 'Completed' | 'On Hold' | 'Cancelled' | 'Archived';
  tenure_weeks?: number;
  valid_from?: string;
  valid_to?: string;
  po_reference?: string;
  termination_notice?: number;
}

export interface ProjectBudget {
  id: number;
  customer_name: string;
  project_name: string;
  project_type?: string;
  role?: string;
  sow_budget: number;
}

export interface Allocation {
  id: number;
  customer_name: string;
  project_name: string;
  project_manager?: string;
  project_type?: string;
  project_status?: string;
  sow_role?: string;
  employee_name: string;
  employee_id: string;
  lwd?: string;
  skill?: string;
  week_data: Record<string, number>;
}

export interface Milestone {
  id: number;
  customer_name: string;
  project_name: string;
  milestone_name: string;
  milestone_amount?: number;
  due_date?: string;
  actual_date?: string;
  actual_amount?: number;
  status: 'Pending' | 'Invoiced' | 'Paid' | 'Overdue';
}

export interface Invoice {
  id: number;
  customer_name: string;
  project_name: string;
  milestone_id?: number;
  milestone_name?: string;
  invoice_number?: string;
  invoice_date?: string;
  billing_period_start?: string;
  billing_period_end?: string;
  amount: number;
  currency: string;
  status: 'Draft' | 'Sent' | 'Paid' | 'Overdue' | 'Cancelled';
  due_date?: string;
  payment_date?: string;
}

export interface User {
  id: number;
  username: string;
  full_name: string;
  email: string;
  group_name: string;
  is_active: boolean;
  created_at: string;
}

export interface UserGroup {
  id: number;
  group_name: string;
  description: string;
  permissions: Record<string, { view: boolean; edit: boolean; delete: boolean }>;
}

export interface AuditLog {
  id: number;
  timestamp: string;
  username: string;
  full_name: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'ARCHIVE' | 'EXIT';
  entity_type: string;
  entity_id: string;
  entity_name: string;
  changes: Record<string, unknown>;
}

export type Page = 'dashboard' | 'employees' | 'customers' | 'projects' | 'budget' | 'allocation' | 'availability' | 'milestones' | 'invoices' | 'settings';

export interface DropdownValues {
  department: string[];
  designation: string[];
  primary_skill: string[];
  billing_currency: string[];
  customer_status: string[];
  project_type: string[];
  project_manager: string[];
  project_status: string[];
}
