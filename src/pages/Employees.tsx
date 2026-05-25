import React, { useState, useRef } from 'react';
import type { Employee, DropdownValues } from '../types';
import { calcExperience, addExp, fmtDate } from '../utils/helpers';
import { exportEmployees, downloadEmployeeTemplate, importEmployees, readFileText } from '../utils/exportImport';
import { empBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { FormField, Input, Select } from '../components/ui/FormField';

interface Props {
  employees: Employee[];
  dropdowns: DropdownValues;
  onAdd: (e: Omit<Employee, 'id' | 'current_experience' | 'total_experience'>) => void;
  onUpdate: (e: Employee) => void;
  onDelete: (id: number) => void;
  onExit: (id: number, doe: string) => void;
  onImport: (result: Employee[]) => void;
}

const EMPTY: Omit<Employee, 'id' | 'current_experience' | 'total_experience'> = {
  emp_name: '', emp_id: '', doj: '', doe: '', department: '', designation: '',
  primary_skill: '', secondary_skills: [], prev_experience: '0.00', status: 'Active',
};

export function Employees({ employees, dropdowns, onAdd, onUpdate, onDelete, onExit, onImport }: Props) {
  const importRef = useRef<HTMLInputElement>(null);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const text = await readFileText(file);
    const { added, updated, result } = importEmployees(text, employees);
    onImport(result);
    alert(`Import complete: ${added} added, ${updated} updated.`);
    e.target.value = '';
  };
  const [modal, setModal] = useState(false);
  const [exitModal, setExitModal] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [editId, setEditId] = useState<number | null>(null);
  const [exitId, setExitId] = useState<number | null>(null);
  const [exitDoe, setExitDoe] = useState('');
  const [err, setErr] = useState('');
  const [groupBy, setGroupBy] = useState('');
  const [sortBy, setSortBy] = useState('emp_name');
  const [filters, setFilters] = useState<Record<string, string>>({});

  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const openAdd = () => { setForm({ ...EMPTY }); setEditId(null); setErr(''); setModal(true); };
  const openEdit = (e: Employee) => {
    setForm({ emp_name: e.emp_name, emp_id: e.emp_id, doj: e.doj||'', doe: e.doe||'', department: e.department||'', designation: e.designation||'', primary_skill: e.primary_skill||'', secondary_skills: e.secondary_skills||[], prev_experience: e.prev_experience||'0.00', status: e.status });
    setEditId(e.id); setErr(''); setModal(true);
  };
  const openExit = (e: Employee) => { setExitId(e.id); setExitDoe(new Date().toISOString().split('T')[0]); setExitModal(true); };

  const save = () => {
    if (!form.emp_name.trim()) { setErr('Employee Name is required'); return; }
    if (!form.emp_id.trim()) { setErr('Employee ID is required'); return; }
    const finalStatus = form.doe ? 'Exited' : form.status;
    const data = { ...form, status: finalStatus };
    if (editId !== null) { onUpdate({ ...data, id: editId }); }
    else { onAdd(data); }
    setModal(false);
  };

  const confirmExit = () => {
    if (!exitDoe) return;
    if (exitId !== null) onExit(exitId, exitDoe);
    setExitModal(false);
  };

  const toggleSkill = (s: string) => {
    const ss = form.secondary_skills.includes(s) ? form.secondary_skills.filter(x => x !== s) : [...form.secondary_skills, s];
    set('secondary_skills', ss);
  };

  let sorted = [...employees];
  const sf = sortBy.replace('_desc', '');
  const desc = sortBy.endsWith('_desc');
  sorted.sort((a, b) => {
    const av = String((a as unknown as Record<string,unknown>)[sf] ?? '');
    const bv = String((b as unknown as Record<string,unknown>)[sf] ?? '');
    return desc ? bv.localeCompare(av) : av.localeCompare(bv);
  });
  if (groupBy) sorted.sort((a, b) => String((a as unknown as Record<string,unknown>)[groupBy]||'').localeCompare(String((b as unknown as Record<string,unknown>)[groupBy]||'')));

  const filterKeys = ['emp_name','emp_id','doj','doe','department','designation','primary_skill','secondary_skills'];
  const displayed = sorted.filter(e =>
    filterKeys.every(k => {
      const fv = filters[k]; if (!fv) return true;
      return String((e as unknown as Record<string,unknown>)[k]||'').toLowerCase().includes(fv.toLowerCase());
    }) && (!filters.status || e.status === filters.status)
  );

  let lastGroup = '';

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-between px-7 py-3.5 border-b border-slate-200 bg-white flex-shrink-0">
        <h2 className="font-extrabold text-xl text-slate-900">Employees</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-medium">Group By:</span>
          <select className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white" value={groupBy} onChange={e => setGroupBy(e.target.value)}>
            <option value="">None</option>
            <option value="designation">Designation</option>
            <option value="primary_skill">Primary Skill</option>
          </select>
          <span className="text-xs text-slate-500 font-medium">Sort By:</span>
          <select className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white" value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="emp_name">Name A→Z</option>
            <option value="emp_name_desc">Name Z→A</option>
            <option value="status">Status</option>
            <option value="department">Department</option>
          </select>
          <input ref={importRef} type="file" accept=".csv" className="hidden" onChange={handleImport}/>
          <button onClick={() => exportEmployees(employees)} className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬇ Export</button>
          <button onClick={() => downloadEmployeeTemplate()} className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬇ Template</button>
          <button onClick={() => importRef.current?.click()} className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬆ Import</button>
          <button onClick={openAdd} className="bg-blue-600 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg hover:bg-blue-700 transition-colors">+ Add Employee</button>
        </div>
      </div>

      <div className="flex-1 p-6 min-h-0 flex flex-col">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="overflow-auto flex-1">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  {['Emp Name','Emp ID','DOJ','DOE','Department','Designation','Primary Skill','Secondary Skills','Prev Exp','Curr Exp','Total Exp','Status','Actions'].map(h => (
                    <th key={h} className="bg-slate-50 text-slate-500 font-semibold text-xs uppercase tracking-wide px-3 py-2.5 text-left border-b border-slate-200 whitespace-nowrap sticky top-0 z-10">{h}</th>
                  ))}
                </tr>
                <tr className="sticky top-10 z-10 bg-white border-b border-slate-100">
                  {['emp_name','emp_id','doj','doe','department','designation','primary_skill','secondary_skills'].map(k => (
                    <th key={k} className="px-2 py-1"><input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none" placeholder="Filter..." value={filters[k]||''} onChange={e => setFilters(f => ({...f,[k]:e.target.value}))}/></th>
                  ))}
                  <th className="px-2 py-1"/><th className="px-2 py-1"/><th className="px-2 py-1"/>
                  <th className="px-2 py-1">
                    <select className="w-full text-xs border border-slate-200 rounded px-1 py-1" value={filters.status||''} onChange={e => setFilters(f => ({...f,status:e.target.value}))}>
                      <option value="">All</option><option>Active</option><option>Exited</option>
                    </select>
                  </th>
                  <th className="px-2 py-1"/>
                </tr>
              </thead>
              <tbody>
                {displayed.length === 0 && (
                  <tr><td colSpan={13} className="text-center py-16 text-slate-400">
                    <div className="text-4xl opacity-25 mb-2">👤</div><p>No employees yet</p>
                  </td></tr>
                )}
                {displayed.map(e => {
                  const curExp = calcExperience(e.doj);
                  const totExp = addExp(e.prev_experience, curExp);
                  const grpVal = groupBy ? String((e as unknown as Record<string,unknown>)[groupBy] || '(Unassigned)') : '';
                  const showGroup = groupBy && grpVal !== lastGroup;
                  if (showGroup) lastGroup = grpVal;
                  const sec = Array.isArray(e.secondary_skills) ? e.secondary_skills.join(', ') : '';
                  return (
                    <React.Fragment key={e.id}>
                      {showGroup && (
                        <tr><td colSpan={13} className="bg-blue-50/50 text-blue-600 font-bold px-3 py-1.5 text-xs border-t-2 border-blue-100">📌 {grpVal}</td></tr>
                      )}
                      <tr className="hover:bg-blue-50/20 border-b border-slate-100 last:border-0">
                        <td className="px-3 py-2.5 font-medium">{e.emp_name}</td>
                        <td className="px-3 py-2.5 text-slate-600">{e.emp_id}</td>
                        <td className="px-3 py-2.5 text-slate-500">{fmtDate(e.doj)}</td>
                        <td className="px-3 py-2.5 text-slate-500">{fmtDate(e.doe)}</td>
                        <td className="px-3 py-2.5">{e.department}</td>
                        <td className="px-3 py-2.5">{e.designation}</td>
                        <td className="px-3 py-2.5">{e.primary_skill}</td>
                        <td className="px-3 py-2.5 max-w-[140px] overflow-hidden text-ellipsis whitespace-nowrap" title={sec}>{sec}</td>
                        <td className="px-3 py-2.5 text-center">{e.prev_experience}</td>
                        <td className="px-3 py-2.5 text-center">{curExp}</td>
                        <td className="px-3 py-2.5 text-center font-medium">{totExp}</td>
                        <td className="px-3 py-2.5">{empBadge(e.status)}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <button onClick={() => openEdit(e)} className="text-slate-400 hover:text-blue-600 px-1.5 py-0.5 rounded text-sm transition-colors" title="Edit">✏️</button>
                          <button onClick={() => openExit(e)} className="text-slate-400 hover:text-yellow-600 px-1.5 py-0.5 rounded text-sm transition-colors" title="Mark Exit">🚪</button>
                          <button onClick={() => onDelete(e.id)} className="text-slate-400 hover:text-red-600 px-1.5 py-0.5 rounded text-sm transition-colors" title="Delete">🗑</button>
                        </td>
                      </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'Edit Employee' : 'Add Employee'}
        footer={<><button onClick={() => setModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button><button onClick={save} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save Employee</button></>}>
        {err && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{err}</div>}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Employee Name" required><Input value={form.emp_name} onChange={e => set('emp_name', e.target.value)} placeholder="Full name"/></FormField>
          <FormField label="Employee ID" required><Input value={form.emp_id} onChange={e => set('emp_id', e.target.value)} placeholder="Unique ID"/></FormField>
          <FormField label="Date of Joining"><Input type="date" value={form.doj} onChange={e => set('doj', e.target.value)}/></FormField>
          <FormField label="Date of Exit"><Input type="date" value={form.doe} onChange={e => { set('doe', e.target.value); if (e.target.value) set('status','Exited'); else set('status','Active'); }}/></FormField>
          <FormField label="Department"><Select value={form.department} onChange={e => set('department', e.target.value)}><option value="">-- Select --</option>{dropdowns.department.map(d => <option key={d}>{d}</option>)}</Select></FormField>
          <FormField label="Designation"><Select value={form.designation} onChange={e => set('designation', e.target.value)}><option value="">-- Select --</option>{dropdowns.designation.map(d => <option key={d}>{d}</option>)}</Select></FormField>
          <FormField label="Primary Skill"><Select value={form.primary_skill} onChange={e => set('primary_skill', e.target.value)}><option value="">-- Select --</option>{dropdowns.primary_skill.map(d => <option key={d}>{d}</option>)}</Select></FormField>
          <FormField label="Previous Experience (y.mm)"><Input value={form.prev_experience} onChange={e => set('prev_experience', e.target.value)} placeholder="e.g. 2.08"/></FormField>
          <FormField label="Status"><Select value={form.status} onChange={e => set('status', e.target.value as 'Active'|'Exited')}><option>Active</option><option>Exited</option></Select></FormField>
        </div>
        <div className="mt-4">
          <FormField label="Secondary Skills (select multiple)">
            <div className="flex flex-wrap gap-1.5 min-h-[40px] bg-white border border-slate-200 rounded-lg px-3 py-2">
              {form.secondary_skills.map(s => (
                <span key={s} className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full flex items-center gap-1">{s}<button onClick={() => toggleSkill(s)} className="opacity-60 hover:opacity-100">✕</button></span>
              ))}
              {form.secondary_skills.length === 0 && <span className="text-slate-400 text-xs">Click skills below to select…</span>}
            </div>
            <div className="flex flex-wrap gap-1 mt-2">
              {dropdowns.primary_skill.map(s => (
                <button key={s} onClick={() => toggleSkill(s)} className={`text-xs px-2 py-1 rounded-full border transition-colors ${form.secondary_skills.includes(s) ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 hover:border-blue-400'}`}>{s}</button>
              ))}
            </div>
          </FormField>
        </div>
      </Modal>

      <Modal open={exitModal} onClose={() => setExitModal(false)} title="Mark Employee as Exited" size="sm"
        footer={<><button onClick={() => setExitModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button><button onClick={confirmExit} className="px-4 py-2 text-sm bg-yellow-500 text-white rounded-lg hover:bg-yellow-600">Confirm Exit</button></>}>
        <FormField label="Date of Exit" required><Input type="date" value={exitDoe} onChange={e => setExitDoe(e.target.value)}/></FormField>
        <p className="text-xs text-slate-500 mt-3">⚠️ All allocation percentages after this date will be set to 0%.</p>
      </Modal>
    </div>
  );
}
