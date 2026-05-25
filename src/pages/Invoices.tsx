import React, { useState } from 'react';
import type { Invoice, Customer, Project } from '../types';
import { fmtDate } from '../utils/helpers';
import { invoiceBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { FormField, Input, Select } from '../components/ui/FormField';

interface Props {
  invoices: Invoice[];
  customers: Customer[];
  projects: Project[];
  onAdd: (inv: Omit<Invoice, 'id'>) => void;
  onUpdate: (inv: Invoice) => void;
  onDelete: (id: number) => void;
}

const EMPTY: Omit<Invoice, 'id'> = { customer_name: '', project_name: '', invoice_number: '', invoice_date: '', billing_period_start: '', billing_period_end: '', amount: 0, currency: 'USD', status: 'Draft', due_date: '', payment_date: '' };

export function Invoices({ invoices, customers, projects, onAdd, onUpdate, onDelete }: Props) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [editId, setEditId] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});

  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const openAdd = () => { setForm({ ...EMPTY }); setEditId(null); setErr(''); setModal(true); };
  const openEdit = (inv: Invoice) => {
    setForm({ customer_name: inv.customer_name, project_name: inv.project_name, invoice_number: inv.invoice_number || '', invoice_date: inv.invoice_date || '', billing_period_start: inv.billing_period_start || '', billing_period_end: inv.billing_period_end || '', amount: inv.amount, currency: inv.currency, status: inv.status, due_date: inv.due_date || '', payment_date: inv.payment_date || '' });
    setEditId(inv.id); setErr(''); setModal(true);
  };

  const save = () => {
    if (!form.customer_name) { setErr('Customer is required'); return; }
    if (!form.project_name) { setErr('Project is required'); return; }
    if (!form.amount || form.amount <= 0) { setErr('Valid amount is required'); return; }
    if (editId !== null) onUpdate({ ...form, id: editId });
    else onAdd(form);
    setModal(false);
  };

  const projsForCust = projects.filter(p => !form.customer_name || p.customer_name === form.customer_name);
  const activeCusts = customers.filter(c => c.customer_status === 'Active');

  const displayed = invoices.filter(inv =>
    (!filters.customer_name || inv.customer_name.toLowerCase().includes(filters.customer_name.toLowerCase())) &&
    (!filters.project_name || inv.project_name.toLowerCase().includes(filters.project_name.toLowerCase())) &&
    (!filters.invoice_number || (inv.invoice_number||'').toLowerCase().includes(filters.invoice_number.toLowerCase())) &&
    (!filters.status || inv.status === filters.status)
  );

  const totalByStatus = (s: string) => invoices.filter(i => i.status === s).reduce((sum, i) => sum + i.amount, 0);
  const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-between px-7 py-3.5 border-b border-slate-200 bg-white flex-shrink-0">
        <h2 className="font-extrabold text-xl text-slate-900">Invoices</h2>
        <button onClick={openAdd} className="bg-blue-600 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg hover:bg-blue-700 transition-colors">+ Add Invoice</button>
      </div>

      <div className="flex gap-3 px-6 py-3 border-b border-slate-100 bg-white flex-shrink-0">
        {[{label:'Draft',color:'bg-slate-100 text-slate-600'},{label:'Sent',color:'bg-blue-100 text-blue-600'},{label:'Paid',color:'bg-green-100 text-green-700'},{label:'Overdue',color:'bg-red-100 text-red-600'},{label:'Cancelled',color:'bg-gray-100 text-gray-500'}].map(s => (
          <div key={s.label} className="flex flex-col items-center gap-0.5 min-w-[80px]">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${s.color}`}>{s.label}</span>
            <span className="text-sm font-bold text-slate-700">${fmt(totalByStatus(s.label))}</span>
          </div>
        ))}
      </div>

      <div className="flex-1 p-6 min-h-0 flex flex-col">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="overflow-auto flex-1">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  {['Customer','Project','Invoice #','Invoice Date','Billing Period','Amount','Currency','Status','Due Date','Payment Date','Actions'].map(h => (
                    <th key={h} className="bg-slate-50 text-slate-500 font-semibold text-xs uppercase tracking-wide px-3 py-2.5 text-left border-b border-slate-200 whitespace-nowrap sticky top-0 z-10">{h}</th>
                  ))}
                </tr>
                <tr className="sticky top-10 z-10 bg-white border-b border-slate-100">
                  <th className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters.customer_name||''} onChange={e => setFilters(f => ({...f,customer_name:e.target.value}))}/></th>
                  <th className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters.project_name||''} onChange={e => setFilters(f => ({...f,project_name:e.target.value}))}/></th>
                  <th className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters.invoice_number||''} onChange={e => setFilters(f => ({...f,invoice_number:e.target.value}))}/></th>
                  <th/><th/>
                  <th/>
                  <th/>
                  <th className="px-2 py-1"><select className="w-full text-xs border border-slate-200 rounded px-1 py-1" value={filters.status||''} onChange={e => setFilters(f => ({...f,status:e.target.value}))}><option value="">All</option><option>Draft</option><option>Sent</option><option>Paid</option><option>Overdue</option><option>Cancelled</option></select></th>
                  <th/><th/><th/>
                </tr>
              </thead>
              <tbody>
                {displayed.length === 0 && <tr><td colSpan={11} className="text-center py-16 text-slate-400"><div className="text-4xl opacity-25 mb-2">🧾</div><p>No invoices yet</p></td></tr>}
                {displayed.map(inv => (
                  <tr key={inv.id} className="hover:bg-blue-50/20 border-b border-slate-100 last:border-0">
                    <td className="px-3 py-2.5">{inv.customer_name}</td>
                    <td className="px-3 py-2.5 font-medium">{inv.project_name}</td>
                    <td className="px-3 py-2.5 text-slate-600 font-mono text-xs">{inv.invoice_number}</td>
                    <td className="px-3 py-2.5 text-slate-500">{fmtDate(inv.invoice_date)}</td>
                    <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{fmtDate(inv.billing_period_start)} – {fmtDate(inv.billing_period_end)}</td>
                    <td className="px-3 py-2.5 text-right font-medium">{inv.amount.toLocaleString()}</td>
                    <td className="px-3 py-2.5">{inv.currency}</td>
                    <td className="px-3 py-2.5">{invoiceBadge(inv.status)}</td>
                    <td className={`px-3 py-2.5 text-slate-500 ${inv.status === 'Overdue' ? 'text-red-600 font-semibold' : ''}`}>{fmtDate(inv.due_date)}</td>
                    <td className="px-3 py-2.5 text-slate-500">{fmtDate(inv.payment_date)}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <button onClick={() => openEdit(inv)} className="text-slate-400 hover:text-blue-600 px-1.5 py-0.5 rounded text-sm" title="Edit">✏️</button>
                      <button onClick={() => { if (confirm('Delete this invoice?')) onDelete(inv.id); }} className="text-slate-400 hover:text-red-600 px-1.5 py-0.5 rounded text-sm" title="Delete">🗑</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Edit Invoice' : 'Add Invoice'} size="lg"
        footer={<><button onClick={() => setModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button><button onClick={save} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save Invoice</button></>}>
        {err && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{err}</div>}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Customer" required><Select value={form.customer_name} onChange={e => { set('customer_name', e.target.value); set('project_name', ''); }}><option value="">-- Select --</option>{activeCusts.map(c => <option key={c.id}>{c.customer_name}</option>)}</Select></FormField>
          <FormField label="Project" required><Select value={form.project_name} onChange={e => set('project_name', e.target.value)}><option value="">-- Select --</option>{projsForCust.map(p => <option key={p.id}>{p.project_name}</option>)}</Select></FormField>
          <FormField label="Invoice Number"><Input value={form.invoice_number} onChange={e => set('invoice_number', e.target.value)} placeholder="e.g. INV-2024-001"/></FormField>
          <FormField label="Invoice Date"><Input type="date" value={form.invoice_date} onChange={e => set('invoice_date', e.target.value)}/></FormField>
          <FormField label="Billing Period Start"><Input type="date" value={form.billing_period_start} onChange={e => set('billing_period_start', e.target.value)}/></FormField>
          <FormField label="Billing Period End"><Input type="date" value={form.billing_period_end} onChange={e => set('billing_period_end', e.target.value)}/></FormField>
          <FormField label="Amount" required><Input type="number" value={form.amount} onChange={e => set('amount', parseFloat(e.target.value) || 0)} placeholder="Invoice amount"/></FormField>
          <FormField label="Currency"><Select value={form.currency} onChange={e => set('currency', e.target.value)}><option>USD</option><option>EUR</option><option>GBP</option><option>INR</option><option>SGD</option><option>AUD</option></Select></FormField>
          <FormField label="Status"><Select value={form.status} onChange={e => set('status', e.target.value as Invoice['status'])}><option>Draft</option><option>Sent</option><option>Paid</option><option>Overdue</option><option>Cancelled</option></Select></FormField>
          <FormField label="Due Date"><Input type="date" value={form.due_date} onChange={e => set('due_date', e.target.value)}/></FormField>
          <FormField label="Payment Date"><Input type="date" value={form.payment_date} onChange={e => set('payment_date', e.target.value)}/></FormField>
        </div>
      </Modal>
    </div>
  );
}
