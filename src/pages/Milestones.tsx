import React, { useState } from 'react';
import type { Milestone, Customer, Project } from '../types';
import { fmtDate } from '../utils/helpers';
import { milestoneBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { FormField, Input, Select } from '../components/ui/FormField';

interface Props {
  milestones: Milestone[];
  customers: Customer[];
  projects: Project[];
  onAdd: (m: Omit<Milestone, 'id'>) => void;
  onUpdate: (m: Milestone) => void;
  onDelete: (id: number) => void;
}

const EMPTY: Omit<Milestone, 'id'> = {
  customer_name: '', project_name: '', milestone_name: '', milestone_amount: undefined,
  due_date: '', actual_date: '', actual_amount: undefined, status: 'Pending',
};

export function Milestones({ milestones, customers, projects, onAdd, onUpdate, onDelete }: Props) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<Omit<Milestone, 'id'>>({ ...EMPTY });
  const [editId, setEditId] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ col: string; dir: 'asc' | 'desc' }>({ col: 'due_date', dir: 'asc' });

  const set = (k: keyof typeof EMPTY, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const openAdd = () => { setForm({ ...EMPTY }); setEditId(null); setErr(''); setModal(true); };
  const openEdit = (m: Milestone) => {
    setForm({ customer_name: m.customer_name, project_name: m.project_name, milestone_name: m.milestone_name, milestone_amount: m.milestone_amount, due_date: m.due_date || '', actual_date: m.actual_date || '', actual_amount: m.actual_amount, status: m.status });
    setEditId(m.id); setErr(''); setModal(true);
  };

  const save = () => {
    if (!form.customer_name) { setErr('Customer is required'); return; }
    if (!form.project_name) { setErr('Project is required'); return; }
    if (!form.milestone_name.trim()) { setErr('Milestone name is required'); return; }
    if (editId !== null) onUpdate({ ...form, id: editId });
    else onAdd(form);
    setModal(false);
  };

  const projsForCust = projects.filter(p => !form.customer_name || p.customer_name === form.customer_name);
  const activeCusts = customers.filter(c => c.customer_status !== 'Archived');

  const toggle = (col: string) => setSort(s => ({ col, dir: s.col === col && s.dir === 'asc' ? 'desc' : 'asc' }));
  const arr = (col: string) => sort.col === col ? (sort.dir === 'asc' ? ' ↑' : ' ↓') : '';

  const displayed = milestones
    .filter(m =>
      (!filters.customer_name || m.customer_name.toLowerCase().includes(filters.customer_name.toLowerCase())) &&
      (!filters.project_name || m.project_name.toLowerCase().includes(filters.project_name.toLowerCase())) &&
      (!filters.milestone_name || m.milestone_name.toLowerCase().includes(filters.milestone_name.toLowerCase())) &&
      (!filters.status || m.status === filters.status)
    )
    .sort((a, b) => {
      const aVal = (a as unknown as Record<string, unknown>)[sort.col] ?? '';
      const bVal = (b as unknown as Record<string, unknown>)[sort.col] ?? '';
      return sort.dir === 'asc' ? String(aVal).localeCompare(String(bVal)) : String(bVal).localeCompare(String(aVal));
    });

  const totalByStatus = (s: string) => milestones.filter(m => m.status === s).reduce((acc, m) => acc + (m.milestone_amount || 0), 0);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-between px-7 py-3.5 border-b border-slate-200 bg-white flex-shrink-0">
        <h2 className="font-extrabold text-xl text-slate-900">Milestones</h2>
        <button onClick={openAdd} className="bg-blue-600 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg hover:bg-blue-700 transition-colors">+ Add Milestone</button>
      </div>

      <div className="flex gap-3 px-6 py-3 border-b border-slate-100 bg-white flex-shrink-0">
        {[{label:'Pending',color:'bg-yellow-100 text-yellow-700'},{label:'Invoiced',color:'bg-blue-100 text-blue-700'},{label:'Paid',color:'bg-green-100 text-green-700'},{label:'Overdue',color:'bg-red-100 text-red-600'}].map(s => (
          <div key={s.label} className="flex flex-col items-center gap-0.5 min-w-[90px]">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${s.color}`}>{s.label}</span>
            <span className="text-sm font-bold text-slate-700">${totalByStatus(s.label).toLocaleString()}</span>
          </div>
        ))}
      </div>

      <div className="flex-1 p-6 min-h-0 flex flex-col">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="overflow-auto flex-1">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  {[
                    ['Customer','customer_name'], ['Project','project_name'], ['Milestone','milestone_name'],
                    ['Budget Amount','milestone_amount'], ['Due Date','due_date'],
                    ['Actual Date','actual_date'], ['Actual Amount','actual_amount'], ['Status','status'], ['Actions','']
                  ].map(([h, col]) => (
                    <th key={h} onClick={() => col && toggle(col)}
                      className={`bg-slate-50 text-slate-500 font-semibold text-xs uppercase tracking-wide px-3 py-2.5 text-left border-b border-slate-200 whitespace-nowrap sticky top-0 z-10 ${col ? 'cursor-pointer hover:text-slate-700' : ''}`}>
                      {h}{col && arr(col)}
                    </th>
                  ))}
                </tr>
                <tr className="sticky top-10 z-10 bg-white border-b border-slate-100">
                  <th className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters.customer_name||''} onChange={e => setFilters(f => ({...f,customer_name:e.target.value}))}/></th>
                  <th className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters.project_name||''} onChange={e => setFilters(f => ({...f,project_name:e.target.value}))}/></th>
                  <th className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters.milestone_name||''} onChange={e => setFilters(f => ({...f,milestone_name:e.target.value}))}/></th>
                  <th/><th/><th/>
                  <th className="px-2 py-1"><select className="w-full text-xs border border-slate-200 rounded px-1 py-1" value={filters.status||''} onChange={e => setFilters(f => ({...f,status:e.target.value}))}><option value="">All</option><option>Pending</option><option>Invoiced</option><option>Paid</option><option>Overdue</option></select></th>
                  <th/><th/>
                </tr>
              </thead>
              <tbody>
                {displayed.length === 0 && (
                  <tr><td colSpan={9} className="text-center py-16 text-slate-400"><div className="text-4xl opacity-25 mb-2">🏁</div><p>No milestones yet</p></td></tr>
                )}
                {displayed.map(m => (
                  <tr key={m.id} className={`hover:bg-blue-50/20 border-b border-slate-100 last:border-0 ${m.status === 'Overdue' ? 'bg-red-50/30' : ''}`}>
                    <td className="px-3 py-2.5">{m.customer_name}</td>
                    <td className="px-3 py-2.5 font-medium">{m.project_name}</td>
                    <td className="px-3 py-2.5">{m.milestone_name}</td>
                    <td className="px-3 py-2.5 text-right">{m.milestone_amount ? `$${m.milestone_amount.toLocaleString()}` : '—'}</td>
                    <td className={`px-3 py-2.5 ${m.status === 'Overdue' ? 'text-red-600 font-semibold' : 'text-slate-500'}`}>{fmtDate(m.due_date)}</td>
                    <td className="px-3 py-2.5 text-slate-500">{fmtDate(m.actual_date)}</td>
                    <td className="px-3 py-2.5 text-right">{m.actual_amount != null ? `$${m.actual_amount.toLocaleString()}` : '—'}</td>
                    <td className="px-3 py-2.5">{milestoneBadge(m.status)}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <button onClick={() => openEdit(m)} className="text-slate-400 hover:text-blue-600 px-1.5 py-0.5 text-sm">✏️</button>
                      <button onClick={() => { if (confirm('Delete this milestone?')) onDelete(m.id); }} className="text-slate-400 hover:text-red-600 px-1.5 py-0.5 text-sm">🗑</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Edit Milestone' : 'Add Milestone'} size="md"
        footer={<><button onClick={() => setModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button><button onClick={save} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save Milestone</button></>}>
        {err && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{err}</div>}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Customer" required>
            <Select value={form.customer_name} onChange={e => { set('customer_name', e.target.value); set('project_name', ''); }}>
              <option value="">-- Select --</option>
              {activeCusts.map(c => <option key={c.id}>{c.customer_name}</option>)}
            </Select>
          </FormField>
          <FormField label="Project" required>
            <Select value={form.project_name} onChange={e => set('project_name', e.target.value)}>
              <option value="">-- Select --</option>
              {projsForCust.map(p => <option key={p.id}>{p.project_name}</option>)}
            </Select>
          </FormField>
          <FormField label="Milestone Name" required className="col-span-2">
            <Input value={form.milestone_name} onChange={e => set('milestone_name', e.target.value)} placeholder="e.g. Phase 1 Delivery"/>
          </FormField>
          <FormField label="Budget Amount">
            <Input type="number" value={form.milestone_amount ?? ''} onChange={e => set('milestone_amount', e.target.value ? parseFloat(e.target.value) : undefined)} placeholder="0"/>
          </FormField>
          <FormField label="Status">
            <Select value={form.status} onChange={e => set('status', e.target.value as Milestone['status'])}>
              <option>Pending</option><option>Invoiced</option><option>Paid</option><option>Overdue</option>
            </Select>
          </FormField>
          <FormField label="Due Date">
            <Input type="date" value={form.due_date} onChange={e => set('due_date', e.target.value)}/>
          </FormField>
          <FormField label="Actual Date">
            <Input type="date" value={form.actual_date} onChange={e => set('actual_date', e.target.value)}/>
          </FormField>
          <FormField label="Actual Amount" className="col-span-2">
            <Input type="number" value={form.actual_amount ?? ''} onChange={e => set('actual_amount', e.target.value ? parseFloat(e.target.value) : undefined)} placeholder="0"/>
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
