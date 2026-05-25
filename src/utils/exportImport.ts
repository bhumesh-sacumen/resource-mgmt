import type { Employee, Customer, Project, ProjectBudget, Allocation, AuditLog } from '../types';
import { WEEKS } from './helpers';

function downloadFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function toCSV(headers: string[], rows: (string | number | boolean | undefined | null)[][]): string {
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v);
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers, ...rows].map(r => r.map(esc).join(',')).join('\r\n');
}

export function parseCSV(text: string): Record<string, string>[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? '']));
  });
}

export function readFileText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = e => resolve(e.target?.result as string);
    r.onerror = reject;
    r.readAsText(file);
  });
}

// ─── EMPLOYEES ───────────────────────────────────────────────────────────────
const EMP_HEADERS = ['Emp Name','Emp ID','DOJ','DOE','Department','Designation','Primary Skill','Secondary Skills','Prev Exp','Status'];

export function exportEmployees(employees: Employee[]) {
  const rows = employees.map(e => [e.emp_name, e.emp_id, e.doj, e.doe, e.department, e.designation, e.primary_skill, (e.secondary_skills||[]).join(', '), e.prev_experience, e.status]);
  downloadFile('employees.csv', toCSV(EMP_HEADERS, rows));
}

export function downloadEmployeeTemplate() {
  downloadFile('employees_template.csv', toCSV(EMP_HEADERS, [['Alice Johnson','EMP001','2023-01-15','','Engineering','Developer','React','TypeScript,Node','2.5','Active']]));
}

export function importEmployees(text: string, existing: Employee[]): { added: number; updated: number; result: Employee[] } {
  const rows = parseCSV(text);
  const result = [...existing];
  let added = 0, updated = 0;
  let nextId = Math.max(0, ...existing.map(e => e.id)) + 1;
  for (const row of rows) {
    if (!row['Emp ID']?.trim()) continue;
    const idx = result.findIndex(e => e.emp_id === row['Emp ID'].trim());
    const emp: Employee = {
      id: idx >= 0 ? result[idx].id : nextId++,
      emp_name: row['Emp Name'] || '',
      emp_id: row['Emp ID'].trim(),
      doj: row['DOJ'] || undefined,
      doe: row['DOE'] || undefined,
      department: row['Department'] || undefined,
      designation: row['Designation'] || undefined,
      primary_skill: row['Primary Skill'] || undefined,
      secondary_skills: row['Secondary Skills'] ? row['Secondary Skills'].split(',').map(s => s.trim()).filter(Boolean) : [],
      prev_experience: row['Prev Exp'] || '0.00',
      status: row['DOE'] ? 'Exited' : ((row['Status'] as 'Active'|'Exited') || 'Active'),
    };
    if (idx >= 0) { result[idx] = emp; updated++; } else { result.push(emp); added++; }
  }
  return { added, updated, result };
}

// ─── CUSTOMERS ───────────────────────────────────────────────────────────────
const CUST_HEADERS = ['Customer Name','Legal Entity Name','Billing Address','Billing Currency','MSA Signed','Valid From','Valid To','MSA Termination Notice (days)','Customer Status'];

export function exportCustomers(customers: Customer[]) {
  const rows = customers.map(c => [c.customer_name, c.legal_entity_name, c.billing_address, c.billing_currency, c.msa_signed, c.valid_from, c.valid_to, c.msa_termination_notice, c.customer_status]);
  downloadFile('customers.csv', toCSV(CUST_HEADERS, rows));
}

export function downloadCustomerTemplate() {
  downloadFile('customers_template.csv', toCSV(CUST_HEADERS, [['Acme Corp','Acme Corporation Ltd','123 Main St','USD','Yes','2024-01-01','2025-12-31','30','Active']]));
}

export function importCustomers(text: string, existing: Customer[]): { added: number; updated: number; result: Customer[] } {
  const rows = parseCSV(text);
  const result = [...existing];
  let added = 0, updated = 0;
  let nextId = Math.max(0, ...existing.map(c => c.id)) + 1;
  for (const row of rows) {
    if (!row['Customer Name']?.trim()) continue;
    const idx = result.findIndex(c => c.customer_name === row['Customer Name'].trim());
    const cust: Customer = {
      id: idx >= 0 ? result[idx].id : nextId++,
      customer_name: row['Customer Name'].trim(),
      legal_entity_name: row['Legal Entity Name'] || '',
      billing_address: row['Billing Address'] || undefined,
      billing_currency: row['Billing Currency'] || 'USD',
      msa_signed: (row['MSA Signed'] as 'Yes'|'No') || 'Yes',
      valid_from: row['Valid From'] || undefined,
      valid_to: row['Valid To'] || undefined,
      msa_termination_notice: row['MSA Termination Notice (days)'] ? parseInt(row['MSA Termination Notice (days)']) : undefined,
      customer_status: (row['Customer Status'] as Customer['customer_status']) || 'Active',
    };
    if (idx >= 0) { result[idx] = cust; updated++; } else { result.push(cust); added++; }
  }
  return { added, updated, result };
}

// ─── PROJECTS ────────────────────────────────────────────────────────────────
const PROJ_HEADERS = ['Customer Name','Project Name','Project Type','Project Manager','Currency','TCV','SOW Signed','Project Status','Valid From','Valid To','PO Reference','Termination Notice'];

export function exportProjects(projects: Project[]) {
  const rows = projects.map(p => [p.customer_name, p.project_name, p.project_type, p.project_manager, p.currency, p.tcv, p.sow_signed, p.project_status, p.valid_from, p.valid_to, p.po_reference, p.termination_notice]);
  downloadFile('projects.csv', toCSV(PROJ_HEADERS, rows));
}

export function downloadProjectTemplate() {
  downloadFile('projects_template.csv', toCSV(PROJ_HEADERS, [['Acme Corp','My Project','Fixed Price','John Doe','USD','500000','Yes','Active','2024-01-01','2024-12-31','PO-001','30']]));
}

export function importProjects(text: string, existing: Project[]): { added: number; updated: number; result: Project[] } {
  const rows = parseCSV(text);
  const result = [...existing];
  let added = 0, updated = 0;
  let nextId = Math.max(0, ...existing.map(p => p.id)) + 1;
  for (const row of rows) {
    if (!row['Customer Name']?.trim() || !row['Project Name']?.trim()) continue;
    const idx = result.findIndex(p => p.customer_name === row['Customer Name'].trim() && p.project_name === row['Project Name'].trim());
    const proj: Project = {
      id: idx >= 0 ? result[idx].id : nextId++,
      customer_name: row['Customer Name'].trim(),
      project_name: row['Project Name'].trim(),
      project_type: row['Project Type'] || undefined,
      project_manager: row['Project Manager'] || undefined,
      currency: row['Currency'] || 'USD',
      tcv: row['TCV'] ? parseFloat(row['TCV']) : undefined,
      sow_signed: (row['SOW Signed'] as 'Yes'|'No') || 'Yes',
      project_status: (row['Project Status'] as Project['project_status']) || 'Active',
      valid_from: row['Valid From'] || undefined,
      valid_to: row['Valid To'] || undefined,
      po_reference: row['PO Reference'] || undefined,
      termination_notice: row['Termination Notice'] ? parseInt(row['Termination Notice']) : undefined,
    };
    if (idx >= 0) { result[idx] = proj; updated++; } else { result.push(proj); added++; }
  }
  return { added, updated, result };
}

// ─── BUDGET ──────────────────────────────────────────────────────────────────
const BUDGET_HEADERS = ['Customer Name','Project Name','Role','Budgeted Hours'];

export function exportBudgets(budgets: ProjectBudget[]) {
  const rows = budgets.map(b => [b.customer_name, b.project_name, b.role, b.sow_budget]);
  downloadFile('project_budgets.csv', toCSV(BUDGET_HEADERS, rows));
}

export function downloadBudgetTemplate() {
  downloadFile('budget_template.csv', toCSV(BUDGET_HEADERS, [['Acme Corp','My Project','Developer','40'],['Acme Corp','My Project','QA','20']]));
}

export function importBudgets(text: string, existing: ProjectBudget[]): { added: number; updated: number; result: ProjectBudget[] } {
  const rows = parseCSV(text);
  const result = [...existing];
  let added = 0, updated = 0;
  let nextId = Math.max(0, ...existing.map(b => b.id)) + 1;
  for (const row of rows) {
    if (!row['Customer Name']?.trim() || !row['Project Name']?.trim()) continue;
    const role = (row['Role'] || '').trim();
    const idx = result.findIndex(b => b.customer_name === row['Customer Name'].trim() && b.project_name === row['Project Name'].trim() && (b.role || '') === role);
    const budget: ProjectBudget = {
      id: idx >= 0 ? result[idx].id : nextId++,
      customer_name: row['Customer Name'].trim(),
      project_name: row['Project Name'].trim(),
      role: role || undefined,
      sow_budget: parseFloat(row['Budgeted Hours'] || '0') || 0,
    };
    if (idx >= 0) { result[idx] = budget; updated++; } else { result.push(budget); added++; }
  }
  return { added, updated, result };
}

// ─── ALLOCATIONS ─────────────────────────────────────────────────────────────
export function exportAllocations(allocations: Allocation[]) {
  const usedWeeks = new Set<string>();
  allocations.forEach(a => Object.keys(a.week_data || {}).forEach(w => usedWeeks.add(w)));
  const weekList = WEEKS.filter(w => usedWeeks.has(w));
  const headers = ['Customer Name','Project Name','Employee Name','SOW Role', ...weekList];
  const rows = allocations.map(a => [a.customer_name, a.project_name, a.employee_name, a.sow_role||'', ...weekList.map(w => a.week_data?.[w] ?? '')]);
  downloadFile('allocations.csv', toCSV(headers, rows));
}

export function downloadAllocationTemplate() {
  const sampleWeeks = WEEKS.slice(0, 6);
  const headers = ['Customer Name','Project Name','Employee Name','SOW Role', ...sampleWeeks];
  downloadFile('allocations_template.csv', toCSV(headers, [['Acme Corp','My Project','Alice Johnson','Developer','0.5','1','1','1','0.5','0']]));
}

export function importAllocations(text: string, existing: Allocation[], employees: Employee[], projects: Project[]): { added: number; updated: number; result: Allocation[] } {
  const rows = parseCSV(text);
  const result = [...existing];
  let added = 0, updated = 0;
  let nextId = Math.max(0, ...existing.map(a => a.id)) + 1;
  const weekSet = new Set(WEEKS);
  for (const row of rows) {
    if (!row['Customer Name']?.trim() || !row['Project Name']?.trim() || !row['Employee Name']?.trim()) continue;
    const cName = row['Customer Name'].trim();
    const pName = row['Project Name'].trim();
    const eName = row['Employee Name'].trim();
    const empInfo = employees.find(e => e.emp_name === eName);
    const projInfo = projects.find(p => p.customer_name === cName && p.project_name === pName);
    const weekData: Record<string, number> = {};
    Object.entries(row).forEach(([k, v]) => {
      if (weekSet.has(k)) { const n = parseFloat(v); if (!isNaN(n) && n > 0) weekData[k] = n; }
    });
    const idx = result.findIndex(a => a.customer_name === cName && a.project_name === pName && a.employee_name === eName);
    const alloc: Allocation = {
      id: idx >= 0 ? result[idx].id : nextId++,
      customer_name: cName, project_name: pName,
      project_manager: projInfo?.project_manager, project_type: projInfo?.project_type, project_status: projInfo?.project_status,
      sow_role: row['SOW Role'] || undefined,
      employee_name: eName, employee_id: empInfo?.emp_id || '',
      lwd: empInfo?.doe, skill: empInfo?.primary_skill,
      week_data: idx >= 0 ? { ...result[idx].week_data, ...weekData } : weekData,
    };
    if (idx >= 0) { result[idx] = alloc; updated++; } else { result.push(alloc); added++; }
  }
  return { added, updated, result };
}

// ─── AVAILABILITY ────────────────────────────────────────────────────────────
export function exportAvailability(employees: Employee[], allocations: Allocation[], fromIdx: number, toIdx: number) {
  const weekRange = WEEKS.slice(fromIdx, toIdx + 1);
  const headers = ['Employee Name','Employee ID','Designation','Primary Skill','Status', ...weekRange];
  const rows = employees.filter(e => e.status === 'Active').map(emp => {
    const empAllocs = allocations.filter(a => a.employee_name === emp.emp_name);
    const vals = weekRange.map(w => {
      const total = empAllocs.reduce((s, a) => s + (a.week_data?.[w] || 0), 0);
      return Math.max(0, +(1 - total).toFixed(2));
    });
    return [emp.emp_name, emp.emp_id, emp.designation, emp.primary_skill, emp.status, ...vals];
  });
  downloadFile('availability.csv', toCSV(headers, rows));
}

// ─── AUDIT LOG ───────────────────────────────────────────────────────────────
export function exportAuditLogs(logs: AuditLog[]) {
  const headers = ['Timestamp','Username','Full Name','Action','Entity Type','Entity ID','Entity Name','Changes'];
  const rows = logs.map(l => [l.timestamp, l.username, l.full_name, l.action, l.entity_type, l.entity_id, l.entity_name, JSON.stringify(l.changes)]);
  downloadFile('audit_log.csv', toCSV(headers, rows));
}
