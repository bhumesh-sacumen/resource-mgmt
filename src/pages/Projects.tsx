import React, { useState, useRef } from 'react';
import type { Project, Customer, DropdownValues } from '../types';
import { exportProjects, downloadProjectTemplate, importProjects, readFileText } from '../utils/exportImport';
import { WEEKS, snapToMonday, weekStrToDate } from '../utils/helpers';
import { statusBadge, ynBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { FormField, Input, Select } from '../components/ui/FormField';

interface Props {
  projects: Project[];
  customers: Customer[];
  dropdowns: DropdownValues;
  onAdd: (p: Omit<Project, 'id'>) => void;
  onUpdate: (p: Project) => void;
  onDelete: (id: number) => void;
  onImport: (result: Project[]) => void;
}

const EMPTY: Omit<Project, 'id'> = { customer_name: '', project_name: '', project_type: '', project_manager: '', currency: 'USD', tcv: undefined, sow_signed: 'Yes', project_status: 'Active', tenure_weeks: undefined, valid_from: '', valid_to: '', po_reference: '', termination_notice: undefined };

function calcTenure(from?: string, to?: string): number | undefined {
  if (!from || !to) return undefined;
  const fi = WEEKS.indexOf(from), ti = WEEKS.indexOf(to);
  if (fi === -1 || ti === -1 || ti < fi) return undefined;
  return ti - fi + 1;
}

function WeekPicker({ id, value, onChange }: { id: string; value: string; onChange: (w: string) => void }) {
  const dateVal = value ? weekStrToDate(value) : '';
  return (
    <div className="space-y-1">
      <Input type="date" min="2019-12-16" max="2040-12-31" value={dateVal} onChange={e => {
        if (!e.target.value) { onChange(''); return; }
        const w = snapToMonday(e.target.value);
        if (WEEKS.includes(w)) onChange(w); else onChange('');
      }}/>
      {value ? <div className="text-xs text-blue-600 font-medium">Week: {value}</div> : <div className="text-xs text-slate-400">-- select date --</div>}
    </div>
  );
}

export function Projects({ projects, customers, dropdowns, onAdd, onUpdate, onDelete, onImport }: Props) {
  const importRef = useRef<HTMLInputElement>(null);
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const text = await readFileText(file);
    const { added, updated, result } = importProjects(text, projects);
    onImport(result);
    alert(`Import complete: ${added} added, ${updated} updated.`);
    e.target.value = '';
  };
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [editId, setEditId] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});

  const set = (k: string, v: unknown) => setForm(f => {
    const nf = { ...f, [k]: v };
    if (k === 'valid_from' || k === 'valid_to') nf.tenure_weeks = calcTenure(nf.valid_from, nf.valid_to);
    return nf;
  });

  const openAdd = () => { setForm({ ...EMPTY, customer_name: customers.filter(c=>c.customer_status==='Active')[0]?.customer_name||'' }); setEditId(null); setErr(''); setModal(true); };
  const openEdit = (p: Project) => { setForm({ customer_name:p.customer_name, project_name:p.project_name, project_type:p.project_type||'', project_manager:p.project_manager||'', currency:p.currency, tcv:p.tcv, sow_signed:p.sow_signed, project_status:p.project_status, tenure_weeks:p.tenure_weeks, valid_from:p.valid_from||'', valid_to:p.valid_to||'', po_reference:p.po_reference||'', termination_notice:p.termination_notice }); setEditId(p.id); setErr(''); setModal(true); };

  const save = () => {
    if (!form.customer_name) { setErr('Customer is required'); return; }
    if (!form.project_name.trim()) { setErr('Project Name is required'); return; }
    if (editId !== null) onUpdate({ ...form, id: editId });
    else onAdd(form);
    setModal(false);
  };

  const activeCusts = customers.filter(c => c.customer_status === 'Active');
  const displayed = projects.filter(p =>
    (!filters.customer_name || p.customer_name.toLowerCase().includes(filters.customer_name.toLowerCase())) &&
    (!filters.project_name || p.project_name.toLowerCase().includes(filters.project_name.toLowerCase())) &&
    (!filters.project_type || p.project_type?.toLowerCase().includes(filters.project_type.toLowerCase())) &&
    (!filters.project_manager || p.project_manager?.toLowerCase().includes(filters.project_manager.toLowerCase())) &&
    (!filters.project_status || p.project_status === filters.project_status)
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-between px-7 py-3.5 border-b border-slate-200 bg-white flex-shrink-0">
        <h2 className="font-extrabold text-xl text-slate-900">Projects</h2>
        <div className="flex gap-2">
          <input ref={importRef} type="file" accept=".csv" className="hidden" onChange={handleImport}/>
          <button onClick={() => exportProjects(projects)} className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬇ Export</button>
          <button onClick={() => downloadProjectTemplate()} className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬇ Template</button>
          <button onClick={() => importRef.current?.click()} className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬆ Import</button>
          <button onClick={openAdd} className="bg-blue-600 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg hover:bg-blue-700 transition-colors">+ Add Project</button>
        </div>
      </div>

      <div className="flex-1 p-6 min-h-0 flex flex-col">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="overflow-auto flex-1">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  {['Customer','Project Name','Type','Manager','Currency','TCV','SOW','Status','Tenure (wks)','Valid From','Valid To','PO Ref','Actions'].map(h => (
                    <th key={h} className="bg-slate-50 text-slate-500 font-semibold text-xs uppercase tracking-wide px-3 py-2.5 text-left border-b border-slate-200 whitespace-nowrap sticky top-0 z-10">{h}</th>
                  ))}
                </tr>
                <tr className="sticky top-10 z-10 bg-white border-b border-slate-100">
                  <th className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters.customer_name||''} onChange={e => setFilters(f => ({...f,customer_name:e.target.value}))}/></th>
                  <th className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters.project_name||''} onChange={e => setFilters(f => ({...f,project_name:e.target.value}))}/></th>
                  <th className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters.project_type||''} onChange={e => setFilters(f => ({...f,project_type:e.target.value}))}/></th>
                  <th className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters.project_manager||''} onChange={e => setFilters(f => ({...f,project_manager:e.target.value}))}/></th>
                  <th/><th/><th/>
                  <th className="px-2 py-1"><select className="w-full text-xs border border-slate-200 rounded px-1 py-1" value={filters.project_status||''} onChange={e => setFilters(f => ({...f,project_status:e.target.value}))}><option value="">All</option><option>Active</option><option>Completed</option><option>On Hold</option><option>Archived</option><option>Cancelled</option></select></th>
                  <th/><th/><th/><th/><th/>
                </tr>
              </thead>
              <tbody>
                {displayed.length === 0 && <tr><td colSpan={13} className="text-center py-16 text-slate-400"><div className="text-4xl opacity-25 mb-2">📋</div><p>No projects yet</p></td></tr>}
                {displayed.map(p => (
                  <tr key={p.id} className="hover:bg-blue-50/20 border-b border-slate-100 last:border-0">
                    <td className="px-3 py-2.5">{p.customer_name}</td>
                    <td className="px-3 py-2.5 font-medium">{p.project_name}</td>
                    <td className="px-3 py-2.5 text-slate-600">{p.project_type}</td>
                    <td className="px-3 py-2.5 text-slate-600">{p.project_manager}</td>
                    <td className="px-3 py-2.5">{p.currency}</td>
                    <td className="px-3 py-2.5 text-right">{p.tcv?.toLocaleString()}</td>
                    <td className="px-3 py-2.5">{ynBadge(p.sow_signed)}</td>
                    <td className="px-3 py-2.5">{statusBadge(p.project_status)}</td>
                    <td className="px-3 py-2.5 text-center">{p.tenure_weeks}</td>
                    <td className="px-3 py-2.5 text-slate-500">{p.valid_from}</td>
                    <td className="px-3 py-2.5 text-slate-500">{p.valid_to}</td>
                    <td className="px-3 py-2.5 text-slate-500">{p.po_reference}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <button onClick={() => openEdit(p)} className="text-slate-400 hover:text-blue-600 px-1.5 py-0.5 rounded text-sm" title="Edit">✏️</button>
                      <button onClick={() => onDelete(p.id)} className="text-slate-400 hover:text-red-600 px-1.5 py-0.5 rounded text-sm" title="Delete">🗑</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Edit Project' : 'Add Project'} size="lg"
        footer={<><button onClick={() => setModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button><button onClick={save} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save Project</button></>}>
        {err && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{err}</div>}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Customer" required><Select value={form.customer_name} onChange={e => set('customer_name', e.target.value)}><option value="">-- Select --</option>{activeCusts.map(c => <option key={c.id}>{c.customer_name}</option>)}</Select></FormField>
          <FormField label="Project Name" required><Input value={form.project_name} onChange={e => set('project_name', e.target.value)} placeholder="Unique project name"/></FormField>
          <FormField label="Project Type"><Select value={form.project_type} onChange={e => set('project_type', e.target.value)}><option value="">-- Select --</option>{dropdowns.project_type.map(t => <option key={t}>{t}</option>)}</Select></FormField>
          <FormField label="Project Manager"><Select value={form.project_manager} onChange={e => set('project_manager', e.target.value)}><option value="">-- Select --</option>{dropdowns.project_manager.map(m => <option key={m}>{m}</option>)}</Select></FormField>
          <FormField label="Currency"><Select value={form.currency} onChange={e => set('currency', e.target.value)}>{dropdowns.billing_currency.map(c => <option key={c}>{c}</option>)}</Select></FormField>
          <FormField label="TCV"><Input type="number" value={form.tcv ?? ''} onChange={e => set('tcv', e.target.value ? parseFloat(e.target.value) : undefined)} placeholder="Contract value"/></FormField>
          <FormField label="SOW Signed?"><Select value={form.sow_signed} onChange={e => set('sow_signed', e.target.value)}><option>Yes</option><option>No</option></Select></FormField>
          <FormField label="Project Status"><Select value={form.project_status} onChange={e => set('project_status', e.target.value as Project['project_status'])}>{dropdowns.project_status.map(s => <option key={s}>{s}</option>)}</Select></FormField>
          <FormField label="Valid From (Week)"><WeekPicker id="pf-vf" value={form.valid_from} onChange={w => set('valid_from', w)}/></FormField>
          <FormField label="Valid To (Week)"><WeekPicker id="pf-vt" value={form.valid_to} onChange={w => set('valid_to', w)}/></FormField>
          <FormField label="Tenure (Weeks) — Auto"><Input value={form.tenure_weeks ?? ''} readOnly className="bg-slate-50 cursor-not-allowed" placeholder="Auto-calculated"/></FormField>
          <FormField label="PO Reference"><Input value={form.po_reference} onChange={e => set('po_reference', e.target.value)} placeholder="PO reference number"/></FormField>
          <FormField label="Termination Notice (months)"><Input type="number" value={form.termination_notice ?? ''} onChange={e => set('termination_notice', e.target.value ? parseInt(e.target.value) : undefined)}/></FormField>
        </div>
      </Modal>
    </div>
  );
}
