import React, { useState, useRef } from 'react';
import type { ProjectBudget, Customer, Project } from '../types';
import { exportBudgets, downloadBudgetTemplate, importBudgets, readFileText } from '../utils/exportImport';
import { Modal } from '../components/ui/Modal';
import { FormField, Input, Select } from '../components/ui/FormField';

interface Props {
  budgets: ProjectBudget[];
  customers: Customer[];
  projects: Project[];
  onAdd: (b: Omit<ProjectBudget, 'id'>) => void;
  onUpdate: (b: ProjectBudget) => void;
  onDelete: (id: number) => void;
  onImport: (result: ProjectBudget[]) => void;
}

type TabKey = 'add' | 'viewall';

export function Budget({ budgets, customers, projects, onAdd, onUpdate, onDelete, onImport }: Props) {
  const importRef = useRef<HTMLInputElement>(null);
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const text = await readFileText(file);
    const { added, updated, result } = importBudgets(text, budgets);
    onImport(result);
    alert(`Import complete: ${added} added, ${updated} updated.`);
    e.target.value = '';
  };
  const [tab, setTab] = useState<TabKey>('add');
  const [selCust, setSelCust] = useState('');
  const [selProj, setSelProj] = useState('');
  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [role, setRole] = useState('');
  const [budget, setBudget] = useState('');
  const [err, setErr] = useState('');
  const [groupBy, setGroupBy] = useState('');

  const activeCusts = customers.filter(c => c.customer_status === 'Active');
  const projsForCust = projects.filter(p => p.project_status === 'Active' && (!selCust || p.customer_name === selCust));
  const selectedProject = projects.find(p => p.project_name === selProj);
  const currentBudgets = budgets.filter(b => b.project_name === selProj && b.customer_name === selCust);

  const totalBudget = currentBudgets.reduce((s, b) => {
    if (b.role?.toLowerCase() === 'investments') return s;
    return s + (b.sow_budget || 0);
  }, 0);

  const openAdd = () => {
    if (!selProj) { alert('Please select a project first'); return; }
    setEditId(null); setRole(''); setBudget(''); setErr(''); setModal(true);
  };
  const openEdit = (b: ProjectBudget) => { setEditId(b.id); setRole(b.role||''); setBudget(String(b.sow_budget)); setErr(''); setModal(true); };

  const save = () => {
    if (!role.trim()) { setErr('Role is required'); return; }
    const bNum = parseFloat(budget);
    if (isNaN(bNum) || bNum < 0) { setErr('Budgeted Hours must be a non-negative number'); return; }
    const proj = projects.find(p => p.project_name === selProj);
    if (editId !== null) {
      onUpdate({ id: editId, customer_name: selCust, project_name: selProj, project_type: proj?.project_type, role, sow_budget: bNum });
    } else {
      onAdd({ customer_name: selCust, project_name: selProj, project_type: proj?.project_type, role, sow_budget: bNum });
    }
    setModal(false);
  };

  const allBudgets = groupBy === 'customer_name'
    ? [...budgets].sort((a, b) => a.customer_name.localeCompare(b.customer_name))
    : budgets;

  let lastGroup = '';

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center px-7 py-3.5 border-b border-slate-200 bg-white flex-shrink-0">
        <h2 className="font-extrabold text-xl text-slate-900">Project Budget</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        <div className="flex gap-2 border-b border-slate-200">
          {(['add','viewall'] as TabKey[]).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${tab === t ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              {t === 'add' ? '＋ Add Budget' : '📋 View All Budgets'}
            </button>
          ))}
        </div>

        {tab === 'add' && (
          <>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="grid grid-cols-3 gap-4">
                <FormField label="Customer">
                  <Select value={selCust} onChange={e => { setSelCust(e.target.value); setSelProj(''); }}>
                    <option value="">-- Select Customer --</option>
                    {activeCusts.map(c => <option key={c.id}>{c.customer_name}</option>)}
                  </Select>
                </FormField>
                <FormField label="Project">
                  <Select value={selProj} onChange={e => setSelProj(e.target.value)}>
                    <option value="">-- Select Project --</option>
                    {projsForCust.map(p => <option key={p.id}>{p.project_name}</option>)}
                  </Select>
                </FormField>
                <div className="flex items-end">
                  <button onClick={openAdd} className="bg-blue-600 text-white text-xs font-semibold px-3.5 py-2 rounded-lg hover:bg-blue-700 transition-colors">+ Add Role Budget</button>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-sm text-slate-800">Budget Entries</span>
                  {selectedProject && <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{selectedProject.project_type}</span>}
                  <input ref={importRef} type="file" accept=".csv" className="hidden" onChange={handleImport}/>
                  <button onClick={() => downloadBudgetTemplate()} className="text-xs px-2.5 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬇ Template</button>
                  <button onClick={() => importRef.current?.click()} className="text-xs px-2.5 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬆ Import</button>
                </div>
                {selProj && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-600">
                    Total: {totalBudget} hrs (excl. Investments)
                  </span>
                )}
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50">
                    {['Customer','Project','Project Type','Role','Budgeted Hours','Actions'].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase px-3 py-2.5 border-b border-slate-200">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {currentBudgets.length === 0 && (
                    <tr><td colSpan={6} className="text-center py-12 text-slate-400">
                      <div className="text-3xl opacity-25 mb-2">💰</div>
                      <p className="text-sm">{selProj ? 'No budget entries for this project' : 'Select a customer and project'}</p>
                    </td></tr>
                  )}
                  {currentBudgets.map(b => (
                    <tr key={b.id} className="border-b border-slate-100 hover:bg-blue-50/20">
                      <td className="px-3 py-2.5">{b.customer_name}</td>
                      <td className="px-3 py-2.5 font-medium">{b.project_name}</td>
                      <td className="px-3 py-2.5 text-slate-500">{b.project_type}</td>
                      <td className="px-3 py-2.5">{b.role}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-blue-600">{b.sow_budget} hrs</td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <button onClick={() => openEdit(b)} className="text-slate-400 hover:text-blue-600 px-1.5 py-0.5 rounded text-sm">✏️</button>
                        <button onClick={() => { if (confirm('Delete this budget entry?')) onDelete(b.id); }} className="text-slate-400 hover:text-red-600 px-1.5 py-0.5 rounded text-sm">🗑</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'viewall' && (
          <>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex gap-4 items-end">
              <FormField label="Group By">
                <Select value={groupBy} onChange={e => setGroupBy(e.target.value)} className="w-48">
                  <option value="">No Grouping</option>
                  <option value="customer_name">Customer</option>
                </Select>
              </FormField>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
                <span className="font-bold text-sm text-slate-800">All Budget Entries</span>
                <button onClick={() => exportBudgets(budgets)} className="text-xs px-2.5 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬇ Export</button>
              </div>
              <div className="overflow-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50">
                      {['Customer','Project','Type','Role','Budgeted Hours'].map(h => (
                        <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase px-3 py-2.5 border-b border-slate-200">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allBudgets.length === 0 && <tr><td colSpan={5} className="text-center py-12 text-slate-400">No budget entries</td></tr>}
                    {allBudgets.map(b => {
                      const grp = groupBy ? b.customer_name : '';
                      const showGroup = groupBy && grp !== lastGroup;
                      if (showGroup) lastGroup = grp;
                      return (
                        <React.Fragment key={b.id}>
                          {showGroup && <tr><td colSpan={5} className="bg-blue-50/50 text-blue-700 font-bold px-3 py-1.5 text-xs">📌 {grp}</td></tr>}
                          <tr className="border-b border-slate-100 hover:bg-blue-50/20">
                            <td className="px-3 py-2.5">{b.customer_name}</td>
                            <td className="px-3 py-2.5 font-medium">{b.project_name}</td>
                            <td className="px-3 py-2.5 text-slate-500">{b.project_type}</td>
                            <td className="px-3 py-2.5">{b.role}</td>
                            <td className="px-3 py-2.5 text-center font-bold text-blue-600">{b.sow_budget} hrs</td>
                          </tr>
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Edit Budget Entry' : 'Add Budget Entry'} size="sm"
        footer={<><button onClick={() => setModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button><button onClick={save} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save</button></>}>
        {err && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{err}</div>}
        <div className="space-y-4">
          <FormField label="Role / Resource Type"><Input value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Senior Developer"/></FormField>
          <FormField label="Budgeted Hours"><Input type="number" value={budget} onChange={e => setBudget(e.target.value)} placeholder="e.g. 160" min="0"/></FormField>
          <p className="text-xs text-slate-500">Rows with role "Investments" are tracked separately and excluded from the total.</p>
        </div>
      </Modal>
    </div>
  );
}
