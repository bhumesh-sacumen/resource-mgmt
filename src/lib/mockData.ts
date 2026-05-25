import type { Employee, Customer, Project, ProjectBudget, Allocation, Milestone, Invoice, User, UserGroup, AuditLog, DropdownValues } from '../types';

export const initialDropdownValues: DropdownValues = {
  department: ['Engineering','QA','DevOps','Management','Design'],
  designation: ['Junior Developer','Senior Developer','Tech Lead','Project Manager','QA Engineer','DevOps Engineer','UI/UX Designer','Business Analyst'],
  primary_skill: ['Python','Java','React','Node.js','Angular','DevOps','QA','UI/UX','Data Science'],
  billing_currency: ['USD','EUR','GBP','INR','AUD'],
  customer_status: ['Active','Inactive','Archived'],
  project_type: ['Fixed Price','Time & Material','Retainer','Milestone Based'],
  project_manager: ['TBD','Alice Johnson','Bob Smith','Carol Davis'],
  project_status: ['Active','Completed','On Hold','Cancelled'],
};

export const initialEmployees: Employee[] = [
  { id:1, emp_name:'Alice Johnson', emp_id:'EMP001', doj:'2020-03-15', department:'Engineering', designation:'Tech Lead', primary_skill:'React', secondary_skills:['Node.js','TypeScript'], prev_experience:'3.06', status:'Active' },
  { id:2, emp_name:'Bob Smith', emp_id:'EMP002', doj:'2019-07-01', department:'Engineering', designation:'Senior Developer', primary_skill:'Python', secondary_skills:['Django','FastAPI'], prev_experience:'4.00', status:'Active' },
  { id:3, emp_name:'Carol Davis', emp_id:'EMP003', doj:'2021-01-10', department:'QA', designation:'QA Engineer', primary_skill:'QA', secondary_skills:['Selenium','Cypress'], prev_experience:'2.03', status:'Active' },
  { id:4, emp_name:'David Lee', emp_id:'EMP004', doj:'2018-09-20', doe:'2024-06-30', department:'DevOps', designation:'DevOps Engineer', primary_skill:'DevOps', secondary_skills:['Kubernetes','Terraform'], prev_experience:'5.00', status:'Exited' },
  { id:5, emp_name:'Eve Martinez', emp_id:'EMP005', doj:'2022-04-01', department:'Design', designation:'UI/UX Designer', primary_skill:'UI/UX', secondary_skills:['Figma','Adobe XD'], prev_experience:'1.06', status:'Active' },
  { id:6, emp_name:'Frank Wilson', emp_id:'EMP006', doj:'2020-11-15', department:'Engineering', designation:'Junior Developer', primary_skill:'Java', secondary_skills:['Spring Boot'], prev_experience:'0.09', status:'Active' },
];

export const initialCustomers: Customer[] = [
  { id:1, customer_name:'Acme Corp', legal_entity_name:'Acme Corporation Ltd', billing_address:'123 Main St, New York, NY 10001', billing_currency:'USD', msa_signed:'Yes', valid_from:'16-Dec-19', valid_to:'12-Jan-26', msa_termination_notice:30, customer_status:'Active' },
  { id:2, customer_name:'TechGiant Inc', legal_entity_name:'TechGiant Incorporated', billing_address:'456 Tech Blvd, San Francisco, CA 94105', billing_currency:'USD', msa_signed:'Yes', valid_from:'06-Jan-20', valid_to:'02-Feb-26', msa_termination_notice:60, customer_status:'Active' },
  { id:3, customer_name:'EuroSoft GmbH', legal_entity_name:'EuroSoft GmbH & Co. KG', billing_address:'Hauptstrasse 10, Berlin 10115', billing_currency:'EUR', msa_signed:'Yes', valid_from:'03-Feb-20', valid_to:'30-Mar-26', msa_termination_notice:45, customer_status:'Active' },
  { id:4, customer_name:'RetroSystems', legal_entity_name:'Retro Systems Ltd', billing_address:'789 Old Road, London SW1A 1AA', billing_currency:'GBP', msa_signed:'No', valid_from:'02-Mar-20', valid_to:'31-Aug-24', msa_termination_notice:30, customer_status:'Archived' },
];

export const initialProjects: Project[] = [
  { id:1, customer_name:'Acme Corp', project_name:'Portal Redesign', project_type:'Fixed Price', project_manager:'Alice Johnson', currency:'USD', tcv:250000, sow_signed:'Yes', project_status:'Active', tenure_weeks:52, valid_from:'06-Jan-25', valid_to:'05-Jan-26' },
  { id:2, customer_name:'Acme Corp', project_name:'API Integration', project_type:'Time & Material', project_manager:'Bob Smith', currency:'USD', tcv:120000, sow_signed:'Yes', project_status:'Active', tenure_weeks:26, valid_from:'06-Jan-25', valid_to:'07-Jul-25', po_reference:'PO-2025-001' },
  { id:3, customer_name:'TechGiant Inc', project_name:'ML Platform', project_type:'Retainer', project_manager:'Alice Johnson', currency:'USD', tcv:500000, sow_signed:'Yes', project_status:'Active', tenure_weeks:104, valid_from:'03-Feb-25', valid_to:'02-Feb-26' },
  { id:4, customer_name:'EuroSoft GmbH', project_name:'E-Commerce Revamp', project_type:'Milestone Based', project_manager:'Carol Davis', currency:'EUR', tcv:180000, sow_signed:'Yes', project_status:'On Hold', tenure_weeks:40, valid_from:'03-Mar-25', valid_to:'08-Dec-25' },
  { id:5, customer_name:'TechGiant Inc', project_name:'Legacy Migration', project_type:'Fixed Price', project_manager:'Bob Smith', currency:'USD', tcv:75000, sow_signed:'Yes', project_status:'Completed', tenure_weeks:20, valid_from:'06-Jan-25', valid_to:'26-May-25' },
];

export const initialBudgets: ProjectBudget[] = [
  { id:1, customer_name:'Acme Corp', project_name:'Portal Redesign', project_type:'Fixed Price', role:'Tech Lead', sow_budget:20 },
  { id:2, customer_name:'Acme Corp', project_name:'Portal Redesign', project_type:'Fixed Price', role:'Senior Developer', sow_budget:40 },
  { id:3, customer_name:'Acme Corp', project_name:'Portal Redesign', project_type:'Fixed Price', role:'QA Engineer', sow_budget:20 },
  { id:4, customer_name:'Acme Corp', project_name:'Portal Redesign', project_type:'Fixed Price', role:'Investments', sow_budget:0 },
  { id:5, customer_name:'TechGiant Inc', project_name:'ML Platform', project_type:'Retainer', role:'Data Scientist', sow_budget:50 },
  { id:6, customer_name:'TechGiant Inc', project_name:'ML Platform', project_type:'Retainer', role:'Senior Developer', sow_budget:30 },
  { id:7, customer_name:'TechGiant Inc', project_name:'ML Platform', project_type:'Retainer', role:'Investments', sow_budget:0 },
];

export const initialAllocations: Allocation[] = [
  { id:1, customer_name:'Acme Corp', project_name:'Portal Redesign', project_manager:'Alice Johnson', project_type:'Fixed Price', project_status:'Active', sow_role:'Tech Lead', employee_name:'Alice Johnson', employee_id:'EMP001', skill:'React', week_data:{'06-Jan-25':100,'13-Jan-25':100,'20-Jan-25':80,'27-Jan-25':100} },
  { id:2, customer_name:'Acme Corp', project_name:'Portal Redesign', project_manager:'Alice Johnson', project_type:'Fixed Price', project_status:'Active', sow_role:'Senior Developer', employee_name:'Bob Smith', employee_id:'EMP002', skill:'Python', week_data:{'06-Jan-25':80,'13-Jan-25':80,'20-Jan-25':100,'27-Jan-25':80} },
  { id:3, customer_name:'TechGiant Inc', project_name:'ML Platform', project_manager:'Alice Johnson', project_type:'Retainer', project_status:'Active', sow_role:'Data Scientist', employee_name:'Frank Wilson', employee_id:'EMP006', skill:'Java', week_data:{'03-Feb-25':100,'10-Feb-25':100,'17-Feb-25':100} },
];

export const initialMilestones: Milestone[] = [
  { id:1, customer_name:'Acme Corp', project_name:'Portal Redesign', milestone_name:'Discovery & Design Phase', milestone_amount:50000, due_date:'2025-02-28', actual_date:'2025-03-05', actual_amount:50000, status:'Paid' },
  { id:2, customer_name:'Acme Corp', project_name:'Portal Redesign', milestone_name:'Development Phase 1', milestone_amount:100000, due_date:'2025-05-31', status:'Invoiced' },
  { id:3, customer_name:'Acme Corp', project_name:'Portal Redesign', milestone_name:'UAT & Launch', milestone_amount:100000, due_date:'2025-09-30', status:'Pending' },
  { id:4, customer_name:'TechGiant Inc', project_name:'ML Platform', milestone_name:'Q1 Retainer', milestone_amount:125000, due_date:'2025-03-31', actual_date:'2025-03-28', actual_amount:125000, status:'Paid' },
  { id:5, customer_name:'TechGiant Inc', project_name:'ML Platform', milestone_name:'Q2 Retainer', milestone_amount:125000, due_date:'2025-06-30', status:'Overdue' },
  { id:6, customer_name:'EuroSoft GmbH', project_name:'E-Commerce Revamp', milestone_name:'Kickoff Milestone', milestone_amount:45000, due_date:'2025-04-30', status:'Pending' },
];

export const initialInvoices: Invoice[] = [
  { id:1, customer_name:'Acme Corp', project_name:'Portal Redesign', milestone_id:1, milestone_name:'Discovery & Design Phase', invoice_number:'INV-2025-001', invoice_date:'2025-03-10', amount:50000, currency:'USD', status:'Paid', due_date:'2025-04-10', payment_date:'2025-04-05' },
  { id:2, customer_name:'Acme Corp', project_name:'Portal Redesign', milestone_id:2, milestone_name:'Development Phase 1', invoice_number:'INV-2025-002', invoice_date:'2025-06-01', amount:100000, currency:'USD', status:'Sent', due_date:'2025-07-01' },
  { id:3, customer_name:'TechGiant Inc', project_name:'ML Platform', milestone_id:4, milestone_name:'Q1 Retainer', invoice_number:'INV-2025-003', invoice_date:'2025-03-25', amount:125000, currency:'USD', status:'Paid', due_date:'2025-04-25', payment_date:'2025-04-20' },
];

export const initialUsers: User[] = [
  { id:1, username:'admin', full_name:'Administrator', email:'admin@company.com', group_name:'Admin', is_active:true, created_at:'2025-01-01T00:00:00' },
  { id:2, username:'manager', full_name:'Project Manager', email:'manager@company.com', group_name:'Manager', is_active:true, created_at:'2025-01-15T00:00:00' },
  { id:3, username:'viewer', full_name:'Read Only User', email:'viewer@company.com', group_name:'Viewer', is_active:true, created_at:'2025-02-01T00:00:00' },
];

const PAGES = ['dashboard','employees','customers','projects','budget','allocation','availability','invoices','settings'];
export const initialGroups: UserGroup[] = [
  { id:1, group_name:'Admin', description:'Full system access', permissions: Object.fromEntries(PAGES.map(p => [p, {view:true,edit:true,delete:true}])) },
  { id:2, group_name:'Manager', description:'All features except Settings', permissions: Object.fromEntries(PAGES.map(p => [p, {view:p!=='settings',edit:p!=='settings',delete:false}])) },
  { id:3, group_name:'Viewer', description:'Dashboard, Availability and Invoices only', permissions: Object.fromEntries(PAGES.map(p => [p, {view:['dashboard','availability','invoices'].includes(p),edit:false,delete:false}])) },
];

export const initialAuditLogs: AuditLog[] = [
  { id:1, timestamp:'2025-01-15 09:23:11', username:'admin', full_name:'Administrator', action:'CREATE', entity_type:'employee', entity_id:'1', entity_name:'Alice Johnson', changes:{emp_name:'Alice Johnson',emp_id:'EMP001'} },
  { id:2, timestamp:'2025-01-16 10:05:33', username:'admin', full_name:'Administrator', action:'CREATE', entity_type:'customer', entity_id:'1', entity_name:'Acme Corp', changes:{customer_name:'Acme Corp'} },
  { id:3, timestamp:'2025-01-20 14:11:02', username:'manager', full_name:'Project Manager', action:'CREATE', entity_type:'project', entity_id:'1', entity_name:'Portal Redesign', changes:{project_name:'Portal Redesign'} },
  { id:4, timestamp:'2025-02-10 11:30:00', username:'admin', full_name:'Administrator', action:'UPDATE', entity_type:'employee', entity_id:'2', entity_name:'Bob Smith', changes:{designation:{before:'Junior Developer',after:'Senior Developer'}} },
  { id:5, timestamp:'2025-03-05 16:45:00', username:'admin', full_name:'Administrator', action:'EXIT', entity_type:'employee', entity_id:'4', entity_name:'David Lee', changes:{status:{before:'Active',after:'Exited'},doe:'2024-06-30'} },
];
