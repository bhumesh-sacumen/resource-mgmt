import React, { useState, useEffect } from 'react';
import { weekStrToDate } from './utils/helpers';
import type { Page, Employee, Customer, Project, ProjectBudget, Allocation, Milestone, Invoice, User, UserGroup, AuditLog, DropdownValues } from './types';
import { Dashboard } from './pages/Dashboard';
import { Employees } from './pages/Employees';
import { Customers } from './pages/Customers';
import { Projects } from './pages/Projects';
import { Budget } from './pages/Budget';
import { Allocation as AllocationPage } from './pages/Allocation';
import { Availability } from './pages/Availability';
import { Milestones } from './pages/Milestones';
import { Invoices } from './pages/Invoices';
import { Settings } from './pages/Settings';
import { employeeService } from './services/employees';
import { customerService } from './services/customers';
import { projectService } from './services/projects';
import { budgetService } from './services/budgets';
import { allocationService } from './services/allocations';
import { milestoneService } from './services/milestones';
import { invoiceService } from './services/invoices';
import { settingsService } from './services/settings';
import { auditService } from './services/audit';
import { initialDropdownValues } from './lib/mockData';

type NavItem = { page: Page; label: string; icon: string };
type NavGroup = { group: string; items: NavItem[] } | NavItem;

const NAV_GROUPS: NavGroup[] = [
  { page: 'dashboard', label: 'Dashboard', icon: '🏠' },
  { group: 'Master Records', items: [
    { page: 'employees', label: 'Employees', icon: '👥' },
    { page: 'customers', label: 'Customers', icon: '🏢' },
    { page: 'projects', label: 'Projects', icon: '📁' },
  ]},
  { group: 'Project Allocations', items: [
    { page: 'budget', label: 'Project Budget', icon: '💰' },
    { page: 'allocation', label: 'Resource Allocation', icon: '📊' },
    { page: 'availability', label: 'Resource Availability', icon: '📅' },
  ]},
  { group: 'Project Invoicing', items: [
    { page: 'milestones', label: 'Project Milestones', icon: '🏁' },
    { page: 'invoices', label: 'Project Invoices', icon: '🧾' },
  ]},
  { page: 'settings', label: 'Settings', icon: '⚙️' },
];

export default function App() {
  console.log(import.meta.env);

  const [page, setPage] = useState<Page>('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [budgets, setBudgets] = useState<ProjectBudget[]>([]);
  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<UserGroup[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [dropdowns, setDropdowns] = useState<DropdownValues>(initialDropdownValues);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    async function loadAll() {
      try {
        const [emps, custs, projs, bdgts, allocs, miles, invs, usrs, grps, logs, dds] =
          await Promise.all([
            employeeService.getAll(),
            customerService.getAll(),
            projectService.getAll(),
            budgetService.getAll(),
            allocationService.getAll(),
            milestoneService.getAll(),
            invoiceService.getAll(),
            settingsService.getUsers(),
            settingsService.getGroups(),
            auditService.getLogs(),
            settingsService.getDropdowns(),
          ]);
        setEmployees(emps);
        setCustomers(custs);
        setProjects(projs);
        setBudgets(bdgts);
        setAllocations(allocs);
        setMilestones(miles);
        setInvoices(invs);
        setUsers(usrs);
        setGroups(grps);
        setAuditLogs(logs);
        setDropdowns(dds);
        setCurrentUser(usrs[0] ?? null);
      } catch (e) {
        setDbError(e instanceof Error ? e.message : 'Failed to connect to database');
      } finally {
        setLoading(false);
      }
    }
    loadAll();
  }, []);

  const addAudit = (
    action: AuditLog['action'],
    entity_type: string,
    entity_id: string,
    entity_name: string,
    changes: Record<string, unknown> = {},
  ) => {
    if (!currentUser) return;
    const log: AuditLog = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      username: currentUser.username,
      full_name: currentUser.full_name,
      action, entity_type, entity_id: String(entity_id), entity_name, changes,
    };
    setAuditLogs(ls => [log, ...ls]);
    auditService.addLog(log).catch(console.error);
  };

  // ── Employee handlers ───────────────────────────────────────────────────────
  const empHandlers = {
    onAdd: async (e: Omit<Employee, 'id' | 'current_experience' | 'total_experience'>) => {
      const created = await employeeService.create(e);
      setEmployees(es => [...es, created]);
      addAudit('CREATE', 'Employee', String(created.id), created.emp_name);
    },
    onUpdate: async (e: Employee) => {
      const updated = await employeeService.update(e.id, e);
      setEmployees(es => es.map(x => x.id === e.id ? updated : x));
      addAudit('UPDATE', 'Employee', String(e.id), e.emp_name);
    },
    onDelete: async (id: number) => {
      const emp = employees.find(e => e.id === id); if (!emp) return;
      const linkedAllocs = allocations.filter(a => a.employee_name === emp.emp_name);
      let msg = `Delete employee "${emp.emp_name}"?`;
      if (linkedAllocs.length > 0) msg += `\n\n⚠️ This will also delete ${linkedAllocs.length} allocation record(s) for this employee.`;
      if (!confirm(msg + '\n\nThis action CANNOT be undone.')) return;
      addAudit('DELETE', 'Employee', String(id), emp.emp_name);
      await allocationService.deleteByCustomer(emp.emp_name).catch(() => {});
      await employeeService.remove(id);
      setAllocations(as => as.filter(a => a.employee_name !== emp.emp_name));
      setEmployees(es => es.filter(e => e.id !== id));
    },
    onExit: async (id: number, doe: string) => {
      const emp = employees.find(e => e.id === id); if (!emp) return;
      const doeDate = new Date(doe);
      const newAllocs = allocations.map(a => {
        if (a.employee_name !== emp.emp_name) return a;
        const newWd = { ...a.week_data }; let changed = false;
        Object.keys(newWd).forEach(w => {
          const wd = new Date(weekStrToDate(w));
          if (wd > doeDate && newWd[w]) { newWd[w] = 0; changed = true; }
        });
        return changed ? { ...a, week_data: newWd } : a;
      });
      setAllocations(newAllocs);
      setEmployees(es => es.map(e => e.id === id ? { ...e, doe, status: 'Exited' } : e));
      await employeeService.update(id, { doe, status: 'Exited' });
      for (const alloc of newAllocs.filter(a => a.employee_name === emp.emp_name)) {
        await allocationService.updateAllocationWeeks(alloc.id, alloc.week_data).catch(console.error);
      }
      addAudit('EXIT', 'Employee', String(id), emp.emp_name);
    },
    onImport: async (result: Employee[]) => {
      const rows = result.map(({ id: _, current_experience: _c, total_experience: _t, ...e }) => e);
      const dbResult = await employeeService.bulkUpsert(rows);
      setEmployees(dbResult);
      addAudit('UPDATE', 'Employee', 'import', 'Bulk Import');
    },
  };

  // ── Customer handlers ───────────────────────────────────────────────────────
  const custHandlers = {
    onAdd: async (c: Omit<Customer, 'id'>) => {
      const created = await customerService.create(c);
      setCustomers(cs => [...cs, created]);
      addAudit('CREATE', 'Customer', String(created.id), created.customer_name);
    },
    onUpdate: async (c: Customer) => {
      const updated = await customerService.update(c.id, c);
      setCustomers(cs => cs.map(x => x.id === c.id ? updated : x));
      addAudit('UPDATE', 'Customer', String(c.id), c.customer_name);
    },
    onDelete: async (id: number) => {
      const cust = customers.find(c => c.id === id); if (!cust) return;
      const cName = cust.customer_name;
      const custProjs = projects.filter(p => p.customer_name === cName);
      const activeProjKeys = new Set(custProjs.map(p => `${p.customer_name}||${p.project_name}`));
      const blockingProjs = custProjs.filter(p => {
        const k = `${cName}||${p.project_name}`;
        return allocations.some(a => `${a.customer_name}||${a.project_name}` === k)
          || invoices.some(i => `${i.customer_name}||${i.project_name}` === k);
      });
      const orphanAllocs = allocations.filter(a => a.customer_name === cName && !activeProjKeys.has(`${a.customer_name}||${a.project_name}`));
      const orphanInvs = invoices.filter(i => i.customer_name === cName && !activeProjKeys.has(`${i.customer_name}||${i.project_name}`));
      if (blockingProjs.length > 0) {
        let msg = `Cannot delete "${cName}" — these projects still have linked records:\n\n`;
        blockingProjs.forEach(p => {
          const aC = allocations.filter(a => a.customer_name === cName && a.project_name === p.project_name).length;
          const iC = invoices.filter(i => i.customer_name === cName && i.project_name === p.project_name).length;
          msg += `• ${p.project_name}${aC ? ` — ${aC} allocation(s)` : ''}${iC ? `, ${iC} invoice(s)` : ''}\n`;
        });
        if (orphanAllocs.length || orphanInvs.length) {
          msg += `\nOrphaned records (project already deleted):\n`;
          if (orphanAllocs.length) msg += `  • ${orphanAllocs.length} orphaned allocation(s)\n`;
          if (orphanInvs.length) msg += `  • ${orphanInvs.length} orphaned invoice(s)\n`;
          msg += 'Go to Allocation / Invoices to delete them first.';
        }
        msg += '\n\nArchive this customer to preserve historical data instead.';
        alert(msg); return;
      }
      let extra = custProjs.length > 0 ? `\n\n⚠️ Also deletes ${custProjs.length} project(s) and all their budgets & milestones.` : '';
      if (orphanAllocs.length + orphanInvs.length > 0) extra += `\n🧹 ${orphanAllocs.length + orphanInvs.length} orphaned record(s) will also be cleaned up.`;
      if (!confirm(`Permanently delete customer "${cName}"?${extra}\n\nThis action CANNOT be undone.`)) return;
      addAudit('DELETE', 'Customer', String(id), cName);
      await Promise.all([
        budgetService.deleteByCustomer(cName),
        allocationService.deleteByCustomer(cName),
        milestoneService.deleteByCustomer(cName),
        invoiceService.deleteByCustomer(cName),
        projectService.deleteByCustomer(cName),
      ]);
      await customerService.remove(id);
      setBudgets(bs => bs.filter(b => b.customer_name !== cName));
      setAllocations(as => as.filter(a => a.customer_name !== cName));
      setMilestones(ms => ms.filter(m => m.customer_name !== cName));
      setInvoices(is => is.filter(i => i.customer_name !== cName));
      setProjects(ps => ps.filter(p => p.customer_name !== cName));
      setCustomers(cs => cs.filter(c => c.id !== id));
    },
    onArchive: async (id: number) => {
      await customerService.archive(id);
      setCustomers(cs => cs.map(c => c.id === id ? { ...c, customer_status: 'Archived' } : c));
      addAudit('ARCHIVE', 'Customer', String(id), customers.find(c => c.id === id)?.customer_name || '');
    },
    onImport: async (result: Customer[]) => {
      const rows = result.map(({ id: _, ...c }) => c);
      const dbResult = await customerService.bulkUpsert(rows);
      setCustomers(dbResult);
      addAudit('UPDATE', 'Customer', 'import', 'Bulk Import');
    },
  };

  // ── Project handlers ────────────────────────────────────────────────────────
  const projHandlers = {
    onAdd: async (p: Omit<Project, 'id'>) => {
      const created = await projectService.create(p);
      setProjects(ps => [...ps, created]);
      addAudit('CREATE', 'Project', String(created.id), created.project_name);
    },
    onUpdate: async (p: Project) => {
      const updated = await projectService.update(p.id, p);
      setProjects(ps => ps.map(x => x.id === p.id ? updated : x));
      addAudit('UPDATE', 'Project', String(p.id), p.project_name);
    },
    onDelete: async (id: number) => {
      const proj = projects.find(p => p.id === id); if (!proj) return;
      const pName = proj.project_name, cName = proj.customer_name;
      const allocCount = allocations.filter(a => a.project_name === pName && a.customer_name === cName).length;
      const invCount = invoices.filter(i => i.project_name === pName && i.customer_name === cName).length;
      if (allocCount > 0 || invCount > 0) {
        let msg = `Cannot delete "${pName}" — it still has linked records:\n\n`;
        if (allocCount > 0) {
          const emps = [...new Set(allocations.filter(a => a.project_name === pName && a.customer_name === cName).map(a => a.employee_name))];
          msg += `• ${allocCount} allocation(s) — ${emps.join(', ')}\n`;
        }
        if (invCount > 0) {
          const refs = [...new Set(invoices.filter(i => i.project_name === pName && i.customer_name === cName).map(i => i.invoice_number).filter(Boolean))];
          msg += `• ${invCount} invoice(s)${refs.length ? ` — ${refs.join(', ')}` : ''}\n`;
        }
        msg += '\nDelete these records first, or Archive this project instead.';
        alert(msg); return;
      }
      const bCount = budgets.filter(b => b.project_name === pName && b.customer_name === cName).length;
      const mCount = milestones.filter(m => m.project_name === pName && m.customer_name === cName).length;
      const cascade = [bCount && `${bCount} budget entry/entries`, mCount && `${mCount} milestone(s)`].filter(Boolean);
      const extra = cascade.length ? `\n\n⚠️ Also deletes: ${cascade.join(', ')}.` : '';
      if (!confirm(`Permanently delete project "${pName}"?${extra}\n\nThis action CANNOT be undone.`)) return;
      addAudit('DELETE', 'Project', String(id), pName);
      await Promise.all([
        budgetService.deleteByProject(cName, pName),
        milestoneService.deleteByProject(cName, pName),
      ]);
      await projectService.remove(id);
      setBudgets(bs => bs.filter(b => !(b.project_name === pName && b.customer_name === cName)));
      setMilestones(ms => ms.filter(m => !(m.project_name === pName && m.customer_name === cName)));
      setProjects(ps => ps.filter(p => p.id !== id));
    },
    onImport: async (result: Project[]) => {
      const rows = result.map(({ id: _, ...p }) => p);
      const dbResult = await projectService.bulkUpsert(rows);
      setProjects(dbResult);
      addAudit('UPDATE', 'Project', 'import', 'Bulk Import');
    },
  };

  // ── Budget handlers ─────────────────────────────────────────────────────────
  const budgetHandlers = {
    onAdd: async (b: Omit<ProjectBudget, 'id'>) => {
      const created = await budgetService.create(b);
      setBudgets(bs => [...bs, created]);
      addAudit('CREATE', 'Budget', String(created.id), `${b.project_name} - ${b.role}`);
    },
    onUpdate: async (b: ProjectBudget) => {
      const updated = await budgetService.update(b.id, b);
      setBudgets(bs => bs.map(x => x.id === b.id ? updated : x));
      addAudit('UPDATE', 'Budget', String(b.id), `${b.project_name} - ${b.role}`);
    },
    onDelete: async (id: number) => {
      const label = budgets.find(b => b.id === id)?.role || '';
      addAudit('DELETE', 'Budget', String(id), label);
      await budgetService.remove(id);
      setBudgets(bs => bs.filter(b => b.id !== id));
    },
    onImport: async (result: ProjectBudget[]) => {
      const rows = result.map(({ id: _, ...b }) => b);
      const dbResult = await budgetService.bulkUpsert(rows);
      setBudgets(dbResult);
      addAudit('UPDATE', 'Budget', 'import', 'Bulk Import');
    },
  };

  // ── Allocation handlers ─────────────────────────────────────────────────────
  const allocHandlers = {
    onSave: async (custName: string, projName: string, localRows: Allocation[]) => {
      const others = allocations.filter(a => !(a.customer_name === custName && a.project_name === projName));
      setAllocations([...others, ...localRows]);
      await allocationService.saveProjectAllocations(custName, projName, localRows);
      addAudit('UPDATE', 'Allocation', 'batch', 'Batch Allocation Update');
    },
    onImport: async (result: Allocation[]) => {
      await allocationService.bulkImport(result);
      const freshAllocs = await allocationService.getAll();
      setAllocations(freshAllocs);
      addAudit('UPDATE', 'Allocation', 'import', 'Bulk Import');
    },
    onDeleteOrphan: async (id: number) => {
      if (!confirm('Permanently delete this orphaned allocation record?')) return;
      addAudit('DELETE', 'Allocation', String(id), 'Orphan cleanup');
      await allocationService.deleteOrphan(id);
      setAllocations(as => as.filter(a => a.id !== id));
    },
  };

  // ── Milestone handlers ──────────────────────────────────────────────────────
  const milestoneHandlers = {
    onAdd: async (m: Omit<Milestone, 'id'>) => {
      const created = await milestoneService.create(m);
      setMilestones(ms => [...ms, created]);
      addAudit('CREATE', 'Milestone', String(created.id), created.milestone_name);
    },
    onUpdate: async (m: Milestone) => {
      const updated = await milestoneService.update(m.id, m);
      setMilestones(ms => ms.map(x => x.id === m.id ? updated : x));
      addAudit('UPDATE', 'Milestone', String(m.id), m.milestone_name);
    },
    onDelete: async (id: number) => {
      addAudit('DELETE', 'Milestone', String(id), milestones.find(m => m.id === id)?.milestone_name || '');
      await milestoneService.remove(id);
      setMilestones(ms => ms.filter(m => m.id !== id));
    },
  };

  // ── Invoice handlers ────────────────────────────────────────────────────────
  const invoiceHandlers = {
    onAdd: async (inv: Omit<Invoice, 'id'>) => {
      const created = await invoiceService.create(inv);
      setInvoices(is => [...is, created]);
      addAudit('CREATE', 'Invoice', String(created.id), created.invoice_number || created.project_name);
    },
    onUpdate: async (inv: Invoice) => {
      const updated = await invoiceService.update(inv.id, inv);
      setInvoices(is => is.map(x => x.id === inv.id ? updated : x));
      addAudit('UPDATE', 'Invoice', String(inv.id), inv.invoice_number || inv.project_name);
    },
    onDelete: async (id: number) => {
      addAudit('DELETE', 'Invoice', String(id), invoices.find(i => i.id === id)?.invoice_number || '');
      await invoiceService.remove(id);
      setInvoices(is => is.filter(i => i.id !== id));
    },
  };

  // ── Settings handlers ───────────────────────────────────────────────────────
  const settingsHandlers = {
    onAddUser: async (u: Omit<User, 'id' | 'created_at'>) => {
      const created = await settingsService.createUser(u);
      setUsers(us => [...us, created]);
      addAudit('CREATE', 'User', String(created.id), created.full_name);
    },
    onUpdateUser: async (u: User) => {
      const updated = await settingsService.updateUser(u);
      setUsers(us => us.map(x => x.id === u.id ? updated : x));
      addAudit('UPDATE', 'User', String(u.id), u.full_name);
    },
    onDeleteUser: async (id: number) => {
      addAudit('DELETE', 'User', String(id), users.find(u => u.id === id)?.full_name || '');
      await settingsService.removeUser(id);
      setUsers(us => us.filter(u => u.id !== id));
    },
    onUpdateDropdowns: async (d: DropdownValues) => {
      await settingsService.saveDropdowns(d);
      setDropdowns(d);
      addAudit('UPDATE', 'Settings', 'dropdowns', 'Dropdown Values');
    },
  };

  const renderPage = () => {
    switch (page) {
      case 'dashboard':    return <Dashboard employees={employees} customers={customers} projects={projects} milestones={milestones}/>;
      case 'employees':   return <Employees employees={employees} dropdowns={dropdowns} {...empHandlers}/>;
      case 'customers':   return <Customers customers={customers} projects={projects} dropdowns={dropdowns} isAdmin={currentUser?.group_name === 'Admin'} {...custHandlers}/>;
      case 'projects':    return <Projects projects={projects} customers={customers} dropdowns={dropdowns} {...projHandlers}/>;
      case 'budget':      return <Budget budgets={budgets} customers={customers} projects={projects} {...budgetHandlers}/>;
      case 'allocation':  return <AllocationPage allocations={allocations} customers={customers} projects={projects} employees={employees} budgets={budgets} {...allocHandlers}/>;
      case 'availability':return <Availability employees={employees} allocations={allocations}/>;
      case 'milestones':  return <Milestones milestones={milestones} customers={customers} projects={projects} {...milestoneHandlers}/>;
      case 'invoices':    return <Invoices invoices={invoices} customers={customers} projects={projects} {...invoiceHandlers}/>;
      case 'settings':    return <Settings users={users} groups={groups} auditLogs={auditLogs} dropdowns={dropdowns} currentUser={currentUser} {...settingsHandlers}/>;
      default:            return null;
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"/>
          <p className="text-slate-500 text-sm font-medium">Connecting to database…</p>
        </div>
      </div>
    );
  }

  if (dbError) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="max-w-md text-center space-y-4 p-8">
          <div className="text-4xl">⚠️</div>
          <h2 className="text-xl font-bold text-slate-900">Database connection failed</h2>
          <p className="text-slate-600 text-sm">{dbError}</p>
          <p className="text-slate-500 text-xs">Check that <code className="bg-slate-100 px-1 rounded">VITE_SUPABASE_URL</code> and <code className="bg-slate-100 px-1 rounded">VITE_SUPABASE_ANON_KEY</code> are set in your <code className="bg-slate-100 px-1 rounded">.env</code> file, then reload.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <aside className={`flex flex-col bg-slate-900 text-white transition-all duration-200 flex-shrink-0 ${collapsed ? 'w-16' : 'w-56'}`}>
        <div className={`flex items-center gap-2.5 px-4 py-4 border-b border-slate-700/60 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center flex-shrink-0 shadow-md">
            <span className="text-white font-black text-sm">P</span>
          </div>
          {!collapsed && <span className="font-extrabold text-base tracking-tight">ProjectFlow</span>}
        </div>

        <nav className="flex-1 px-2 py-3 overflow-y-auto">
          {NAV_GROUPS.map((entry, i) => {
            if ('group' in entry) {
              return (
                <div key={entry.group} className={i > 0 ? 'mt-3' : ''}>
                  {!collapsed && (
                    <div className="px-3 pb-1 pt-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{entry.group}</span>
                    </div>
                  )}
                  {collapsed && <div className="border-t border-slate-700/50 my-2 mx-2"/>}
                  <div className="space-y-0.5">
                    {entry.items.map(item => (
                      <button key={item.page} onClick={() => setPage(item.page)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all ${page === item.page ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800 hover:text-white'} ${collapsed ? 'justify-center' : 'pl-5'}`}
                        title={collapsed ? item.label : undefined}>
                        <span className="text-sm leading-none flex-shrink-0">{item.icon}</span>
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              );
            }
            const item = entry as NavItem;
            return (
              <button key={item.page} onClick={() => setPage(item.page)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all mb-1 ${page === item.page ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800 hover:text-white'} ${collapsed ? 'justify-center' : ''}`}
                title={collapsed ? item.label : undefined}>
                <span className="text-base leading-none flex-shrink-0">{item.icon}</span>
                {!collapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className={`px-2 pb-2 ${collapsed ? 'flex justify-center' : ''}`}>
          <a href="/api-docs.html" target="_blank" rel="noreferrer"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-white transition-all ${collapsed ? 'justify-center' : ''}`}
            title="API Documentation">
            <span className="leading-none flex-shrink-0">📄</span>
            {!collapsed && <span>API Docs</span>}
          </a>
        </div>

        <div className={`flex items-center gap-2.5 px-4 py-3 border-t border-slate-700/60 ${collapsed ? 'justify-center' : ''}`}>
          {!collapsed && currentUser && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate">{currentUser.full_name}</p>
              <p className="text-xs text-slate-400 truncate">{currentUser.group_name}</p>
            </div>
          )}
          <button onClick={() => setCollapsed(c => !c)} className="text-slate-400 hover:text-white transition-colors flex-shrink-0 text-xs p-1 rounded-lg hover:bg-slate-700" title="Toggle sidebar">
            {collapsed ? '▶' : '◀'}
          </button>
        </div>
      </aside>

      <main className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {renderPage()}
      </main>
    </div>
  );
}
