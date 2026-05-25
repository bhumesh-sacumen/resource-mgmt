import React, { useState, useRef } from 'react';
import type { Customer, Project, DropdownValues } from '../types';
import { exportCustomers, downloadCustomerTemplate, importCustomers, readFileText } from '../utils/exportImport';
import { fmtDate } from '../utils/helpers';
import { statusBadge, ynBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { FormField, Input, Select } from '../components/ui/FormField';

interface Props {
  customers: Customer[];
  projects: Project[];
  dropdowns: DropdownValues;
  onAdd: (c: Omit<Customer, 'id'>) => void;
  onUpdate: (c: Customer) => void;
  onDelete: (id: number) => void;
  onArchive: (id: number) => void;
  onImport: (result: Customer[]) => void;
  isAdmin: boolean;
}

const EMPTY: Omit<Customer, 'id'> = { customer_name: '', legal_entity_name: '', billing_address: '', billing_currency: 'USD', msa_signed: 'Yes', valid_from: '', valid_to: '', msa_termination_notice: undefined, customer_status: 'Active' };

export function Customers({ customers, projects, dropdowns, onAdd, onUpdate, onDelete, onArchive, onImport, isAdmin }: Props) {
  const importRef = useRef<HTMLInputElement>(null);
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const text = await readFileText(file);
    const { added, updated, result } = importCustomers(text, customers);
    onImport(result);
    alert(`Import complete: ${added} added, ${updated} updated.`);
    e.target.value = '';
  };
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [editId, setEditId] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [sortBy, setSortBy] = useState('customer_name');
  const [filters, setFilters] = useState<Record<string, string>>({});

  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const openAdd = () => { setForm({ ...EMPTY }); setEditId(null); setErr(''); setModal(true); };
  const openEdit = (c: Customer) => {
    setForm({ customer_name: c.customer_name, legal_entity_name: c.legal_entity_name, billing_address: c.billing_address||'', billing_currency: c.billing_currency, msa_signed: c.msa_signed, valid_from: c.valid_from||'', valid_to: c.valid_to||'', msa_termination_notice: c.msa_termination_notice, customer_status: c.customer_status });
    setEditId(c.id); setErr(''); setModal(true);
  };

  const save = () => {
    if (!form.customer_name.trim()) { setErr('Customer Name is required'); return; }
    if (!form.legal_entity_name.trim()) { setErr('Legal Entity Name is required'); return; }
    if (editId !== null) { onUpdate({ ...form, id: editId }); }
    else { onAdd(form); }
    setModal(false);
  };

  const sf = sortBy.replace('_desc', '');
  const desc = sortBy.endsWith('_desc');
  const sorted = [...customers].sort((a, b) => {
    const av = String((a as unknown as Record<string,unknown>)[sf]||'');
    const bv = String((b as unknown as Record<string,unknown>)[sf]||'');
    return desc ? bv.localeCompare(av) : av.localeCompare(bv);
  });
  const displayed = sorted.filter(c =>
    (!filters.customer_name || c.customer_name.toLowerCase().includes(filters.customer_name.toLowerCase())) &&
    (!filters.legal_entity_name || c.legal_entity_name.toLowerCase().includes(filters.legal_entity_name.toLowerCase())) &&
    (!filters.msa_signed || c.msa_signed === filters.msa_signed) &&
    (!filters.customer_status || c.customer_status === filters.customer_status)
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-between px-7 py-3.5 border-b border-slate-200 bg-white flex-shrink-0">
        <h2 className="font-extrabold text-xl text-slate-900">Customers</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-medium">Sort By:</span>
          <select className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white" value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="customer_name">Customer Name A→Z</option>
            <option value="customer_name_desc">Customer Name Z→A</option>
            <option value="customer_status">Status</option>
          </select>
          <input ref={importRef} type="file" accept=".csv" className="hidden" onChange={handleImport}/>
          <button onClick={() => exportCustomers(customers)} className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬇ Export</button>
          <button onClick={() => downloadCustomerTemplate()} className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬇ Template</button>
          <button onClick={() => importRef.current?.click()} className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬆ Import</button>
          <button onClick={openAdd} className="bg-blue-600 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg hover:bg-blue-700 transition-colors">+ Add Customer</button>
        </div>
      </div>

      <div className="flex-1 p-6 min-h-0 flex flex-col">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="overflow-auto flex-1">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  {['Customer Name','Legal Entity','Billing Address','Currency','MSA Signed','Valid From','Valid To','Termination (days)','Status','Actions'].map(h => (
                    <th key={h} className="bg-slate-50 text-slate-500 font-semibold text-xs uppercase tracking-wide px-3 py-2.5 text-left border-b border-slate-200 whitespace-nowrap sticky top-0 z-10">{h}</th>
                  ))}
                </tr>
                <tr className="sticky top-10 z-10 bg-white border-b border-slate-100">
                  <th className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters.customer_name||''} onChange={e => setFilters(f => ({...f,customer_name:e.target.value}))}/></th>
                  <th className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters.legal_entity_name||''} onChange={e => setFilters(f => ({...f,legal_entity_name:e.target.value}))}/></th>
                  <th className="px-2 py-1"/>
                  <th className="px-2 py-1"/>
                  <th className="px-2 py-1"><select className="w-full text-xs border border-slate-200 rounded px-1 py-1" value={filters.msa_signed||''} onChange={e => setFilters(f => ({...f,msa_signed:e.target.value}))}><option value="">All</option><option>Yes</option><option>No</option></select></th>
                  <th className="px-2 py-1"/><th className="px-2 py-1"/><th className="px-2 py-1"/>
                  <th className="px-2 py-1"><select className="w-full text-xs border border-slate-200 rounded px-1 py-1" value={filters.customer_status||''} onChange={e => setFilters(f => ({...f,customer_status:e.target.value}))}><option value="">All</option><option>Active</option><option>Inactive</option><option>Archived</option></select></th>
                  <th className="px-2 py-1"/>
                </tr>
              </thead>
              <tbody>
                {displayed.length === 0 && <tr><td colSpan={10} className="text-center py-16 text-slate-400"><div className="text-4xl opacity-25 mb-2">🏢</div><p>No customers yet</p></td></tr>}
                {displayed.map(c => {
                  const hasOverrun = c.valid_to && projects.some(p => p.customer_name === c.customer_name && p.valid_to && p.valid_to > c.valid_to!);
                  return (
                    <tr key={c.id} className="hover:bg-blue-50/20 border-b border-slate-100 last:border-0">
                      <td className="px-3 py-2.5 font-medium">{c.customer_name}</td>
                      <td className="px-3 py-2.5 text-slate-600">{c.legal_entity_name}</td>
                      <td className="px-3 py-2.5 text-slate-500 max-w-[120px] overflow-hidden text-ellipsis whitespace-nowrap">{c.billing_address}</td>
                      <td className="px-3 py-2.5">{c.billing_currency}</td>
                      <td className="px-3 py-2.5">{ynBadge(c.msa_signed)}</td>
                      <td className="px-3 py-2.5 text-slate-500">{fmtDate(c.valid_from)}</td>
                      <td className={`px-3 py-2.5 ${hasOverrun ? 'text-red-600 font-bold' : 'text-slate-500'}`} title={hasOverrun ? '⚠ One or more projects end after this date' : ''}>{fmtDate(c.valid_to)}{hasOverrun && ' ⚠'}</td>
                      <td className="px-3 py-2.5 text-center">{c.msa_termination_notice}</td>
                      <td className="px-3 py-2.5">{statusBadge(c.customer_status)}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <button onClick={() => openEdit(c)} className="text-slate-400 hover:text-blue-600 px-1.5 py-0.5 rounded text-sm transition-colors" title="Edit">✏️</button>
                        <button onClick={() => { if (confirm(`Archive ${c.customer_name}?`)) onArchive(c.id); }} className="text-slate-400 hover:text-yellow-600 px-1.5 py-0.5 rounded text-sm transition-colors" title="Archive">📦</button>
                        {isAdmin && <button onClick={() => onDelete(c.id)} className="text-slate-400 hover:text-red-600 px-1.5 py-0.5 rounded text-sm transition-colors" title="Delete">🗑</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Edit Customer' : 'Add Customer'}
        footer={<><button onClick={() => setModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button><button onClick={save} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save Customer</button></>}>
        {err && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{err}</div>}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Customer Name" required><Input value={form.customer_name} onChange={e => set('customer_name', e.target.value)}/></FormField>
          <FormField label="Legal Entity Name" required><Input value={form.legal_entity_name} onChange={e => set('legal_entity_name', e.target.value)}/></FormField>
          <FormField label="Billing Address" className="col-span-2"><Input value={form.billing_address} onChange={e => set('billing_address', e.target.value)}/></FormField>
          <FormField label="Billing Currency"><Select value={form.billing_currency} onChange={e => set('billing_currency', e.target.value)}>{dropdowns.billing_currency.map(c => <option key={c}>{c}</option>)}</Select></FormField>
          <FormField label="MSA Signed?"><Select value={form.msa_signed} onChange={e => set('msa_signed', e.target.value)}><option>Yes</option><option>No</option></Select></FormField>
          <FormField label="Valid From"><Input type="date" value={form.valid_from} onChange={e => set('valid_from', e.target.value)}/></FormField>
          <FormField label="Valid To"><Input type="date" value={form.valid_to} onChange={e => set('valid_to', e.target.value)}/></FormField>
          <FormField label="MSA Termination Notice (days)"><Input type="number" value={form.msa_termination_notice ?? ''} onChange={e => set('msa_termination_notice', e.target.value ? parseInt(e.target.value) : undefined)} placeholder="e.g. 30"/></FormField>
          <FormField label="Customer Status"><Select value={form.customer_status} onChange={e => set('customer_status', e.target.value as Customer['customer_status'])}>{dropdowns.customer_status.map(s => <option key={s}>{s}</option>)}</Select></FormField>
        </div>
      </Modal>
    </div>
  );
}
