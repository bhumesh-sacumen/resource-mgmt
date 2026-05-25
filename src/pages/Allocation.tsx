import React, { useState, useRef } from 'react';
import type { Allocation, Customer, Project, Employee, ProjectBudget } from '../types';
import { WEEKS } from '../utils/helpers';
import { exportAllocations, downloadAllocationTemplate, importAllocations, readFileText } from '../utils/exportImport';
import { Select } from '../components/ui/FormField';

interface Props {
  allocations: Allocation[];
  customers: Customer[];
  projects: Project[];
  employees: Employee[];
  budgets: ProjectBudget[];
  onSave: (custName: string, projName: string, localRows: Allocation[]) => void;
  onImport: (result: Allocation[]) => void;
  onDeleteOrphan: (id: number) => void;
}

type TabKey = 'project' | 'viewall';

const VISIBLE_WEEKS = 12;

export function Allocation({ allocations, customers, projects, employees, budgets, onSave, onImport, onDeleteOrphan }: Props) {
  const importRef = useRef<HTMLInputElement>(null);
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const text = await readFileText(file);
    const { added, updated, result } = importAllocations(text, allocations, employees, projects);
    onImport(result);
    alert(`Import complete: ${added} added, ${updated} updated.`);
    e.target.value = '';
  };
  const [tab, setTab] = useState<TabKey>('project');
  const [selCust, setSelCust] = useState('');
  const [selProj, setSelProj] = useState('');
  const [weekOffset, setWeekOffset] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [localRows, setLocalRows] = useState<Allocation[]>([]);
  const [groupBy, setGroupBy] = useState('');

  const activeCusts = customers.filter(c => c.customer_status === 'Active');
  const projsForCust = projects.filter(p => p.project_status === 'Active' && (!selCust || p.customer_name === selCust));
  const selectedProject = projects.find(p => p.project_name === selProj);
  const projBudgets = budgets.filter(b => b.customer_name === selCust && b.project_name === selProj);

  const firstWeek = selectedProject?.valid_from ? WEEKS.indexOf(selectedProject.valid_from) : 0;
  const lastWeek = selectedProject?.valid_to ? WEEKS.indexOf(selectedProject.valid_to) : firstWeek + 51;
  const projWeeks = WEEKS.slice(Math.max(0, firstWeek), Math.min(WEEKS.length, lastWeek + 1));
  const visWeeks = projWeeks.slice(weekOffset, weekOffset + VISIBLE_WEEKS);

  const loadProject = (custName: string, projName: string) => {
    const rows = allocations.filter(a => a.customer_name === custName && a.project_name === projName);
    setLocalRows(rows.map(r => ({ ...r, week_data: { ...r.week_data } })));
    setDirty(false);
    setWeekOffset(0);
  };

  const handleCustChange = (c: string) => { setSelCust(c); setSelProj(''); setLocalRows([]); setDirty(false); };
  const handleProjChange = (p: string) => { setSelProj(p); loadProject(selCust, p); };

  const addRow = () => {
    const activeEmps = employees.filter(e => e.status === 'Active');
    const newRow: Allocation = {
      id: Date.now(), customer_name: selCust, project_name: selProj,
      project_manager: selectedProject?.project_manager, project_type: selectedProject?.project_type,
      project_status: selectedProject?.project_status, sow_role: projBudgets[0]?.role || '',
      employee_name: activeEmps[0]?.emp_name || '', employee_id: activeEmps[0]?.emp_id || '',
      skill: activeEmps[0]?.primary_skill || '', week_data: {}
    };
    setLocalRows(r => [...r, newRow]);
    setDirty(true);
  };

  const updateRow = (idx: number, field: string, value: string) => {
    setLocalRows(rows => rows.map((r, i) => {
      if (i !== idx) return r;
      if (field === 'employee_name') {
        const emp = employees.find(e => e.emp_name === value);
        return { ...r, employee_name: value, employee_id: emp?.emp_id || '', skill: emp?.primary_skill || '' };
      }
      return { ...r, [field]: value };
    }));
    setDirty(true);
  };

  const weekPctToHrs = (pct: number) => pct * 40 / 100;

  const getRowUsedHrs = (row: Allocation): number =>
    weekPctToHrs(Object.values(row.week_data).reduce((s, v) => s + (Number(v) || 0), 0));

  const getBudgetBalanceHrs = (role: string): number => {
    if (role === 'Investments') return Infinity;
    const b = projBudgets.find(pb => pb.role === role);
    if (!b) return 0;
    const budget = b.sow_budget || 0;
    let usedByAll = 0;
    localRows.forEach(row => {
      if (row.sow_role !== role) return;
      usedByAll += getRowUsedHrs(row);
    });
    return budget - usedByAll;
  };

  const getBudgetedHrsForRow = (role: string, excludeIdx: number): number => {
    if (role === 'Investments') return Infinity;
    const b = projBudgets.find(pb => pb.role === role);
    if (!b) return 0;
    const budget = b.sow_budget || 0;
    let usedByOthers = 0;
    localRows.forEach((row, i) => {
      if (i === excludeIdx || row.sow_role !== role) return;
      usedByOthers += getRowUsedHrs(row);
    });
    return budget - usedByOthers;
  };

  const updateCell = (idx: number, week: string, val: string) => {
    const rawN = Math.min(100, Math.max(0, parseInt(val) || 0));
    const row = localRows[idx];
    let n = rawN;

    if (row.sow_role && row.sow_role !== 'Investments') {
      const currentBalance = getBudgetBalanceHrs(row.sow_role);
      const oldCellPct = Number(row.week_data[week] || 0);
      const maxAllowedDeltaHrs = Math.max(0, currentBalance);
      const maxN = Math.floor(oldCellPct + (maxAllowedDeltaHrs * 100 / 40));
      n = Math.min(rawN, Math.max(0, maxN));
    }

    setLocalRows(rows => rows.map((r, i) => i !== idx ? r : { ...r, week_data: { ...r.week_data, [week]: n } }));
    setDirty(true);
  };

  const save = () => {
    for (const pb of projBudgets) {
      if (!pb.role || pb.role === 'Investments') continue;
      const balance = getBudgetBalanceHrs(pb.role);
      if (balance < 0) {
        const used = (pb.sow_budget || 0) - balance;
        alert(`Role "${pb.role}" is over budget: ${used.toFixed(1)} hrs used but only ${pb.sow_budget} hrs budgeted (over by ${Math.abs(balance).toFixed(1)} hrs). Adjust before saving.`);
        return;
      }
    }
    onSave(selCust, selProj, localRows);
    setDirty(false);
  };

  const deleteRow = (idx: number) => { setLocalRows(r => r.filter((_, i) => i !== idx)); setDirty(true); };

  const activeEmpNames = new Set(employees.map(e => e.emp_name));
  const activeProjKeys = new Set(projects.map(p => `${p.customer_name}||${p.project_name}`));
  const orphanRows = allocations.filter(a =>
    !activeEmpNames.has(a.employee_name) ||
    !activeProjKeys.has(`${a.customer_name}||${a.project_name}`)
  );
  const cleanAllocs = allocations.filter(a =>
    activeEmpNames.has(a.employee_name) &&
    activeProjKeys.has(`${a.customer_name}||${a.project_name}`)
  );
  const allAllocs = groupBy === 'customer_name'
    ? [...cleanAllocs].sort((a, b) => a.customer_name.localeCompare(b.customer_name))
    : cleanAllocs;

  let lastGroup = '';
  const allWeeks = WEEKS.slice(Math.max(0, WEEKS.indexOf('06-Jan-25')), Math.min(WEEKS.length, WEEKS.indexOf('06-Jan-25') + 8));

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center px-7 py-3.5 border-b border-slate-200 bg-white flex-shrink-0">
        <h2 className="font-extrabold text-xl text-slate-900">Resource Allocation</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        <div className="flex gap-2 border-b border-slate-200">
          {(['project','viewall'] as TabKey[]).map(t => (
            <button key={t} onClick={() => { if (dirty && t !== 'project') { if (!confirm('You have unsaved changes. Discard?')) return; setDirty(false); } setTab(t); }}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${tab === t ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              {t === 'project' ? '📊 Project Allocation' : '📋 View All Allocations'}
            </button>
          ))}
        </div>

        {tab === 'project' && (
          <>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Customer</label>
                  <Select value={selCust} onChange={e => handleCustChange(e.target.value)} className="mt-1">
                    <option value="">-- Select Customer --</option>
                    {activeCusts.map(c => <option key={c.id}>{c.customer_name}</option>)}
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Project</label>
                  <Select value={selProj} onChange={e => handleProjChange(e.target.value)} className="mt-1">
                    <option value="">-- Select Project --</option>
                    {projsForCust.map(p => <option key={p.id}>{p.project_name}</option>)}
                  </Select>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-sm">Allocation Matrix</span>
                  {selectedProject && <span className="text-xs text-slate-500">{selCust} / {selProj} | {selectedProject.valid_from} → {selectedProject.valid_to}</span>}
                </div>
                {selProj && (
                  <div className="flex items-center gap-2">
                    <button onClick={() => setWeekOffset(o => Math.max(0, o - VISIBLE_WEEKS))} disabled={weekOffset === 0} className="text-xs px-2 py-1 border rounded hover:bg-slate-50 disabled:opacity-30">◀ Prev</button>
                    <span className="text-xs text-slate-500">{projWeeks.length > 0 ? `${weekOffset + 1}–${Math.min(weekOffset + VISIBLE_WEEKS, projWeeks.length)} of ${projWeeks.length}` : '0 wks'}</span>
                    <button onClick={() => setWeekOffset(o => Math.min(projWeeks.length - VISIBLE_WEEKS, o + VISIBLE_WEEKS))} disabled={weekOffset + VISIBLE_WEEKS >= projWeeks.length} className="text-xs px-2 py-1 border rounded hover:bg-slate-50 disabled:opacity-30">Next ▶</button>
                    <input ref={importRef} type="file" accept=".csv" className="hidden" onChange={handleImport}/>
                    <button onClick={() => downloadAllocationTemplate()} className="text-xs px-2 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬇ Template</button>
                    <button onClick={() => importRef.current?.click()} className="text-xs px-2 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬆ Import</button>
                    <button onClick={addRow} className="text-xs px-2.5 py-1 border border-slate-200 rounded-lg hover:bg-slate-50">+ Add Row</button>
                    {dirty && <button onClick={save} className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700">💾 Save</button>}
                  </div>
                )}
              </div>
              <div className="overflow-auto">
                {!selProj ? (
                  <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                    <div className="text-4xl opacity-25 mb-2">📅</div>
                    <p className="text-sm">Select a customer and project to view allocations</p>
                  </div>
                ) : (
                  <table className="text-xs border-collapse" style={{ minWidth: '100%' }}>
                    <thead>
                      <tr className="bg-slate-50">
                        {['SOW Role','Employee','Skill'].map(h => <th key={h} className="px-2 py-2 text-left font-semibold text-slate-500 uppercase border-b border-slate-200 whitespace-nowrap sticky left-0 bg-slate-50 z-10 min-w-[120px]">{h}</th>)}
                        <th className="px-2 py-2 text-center font-semibold text-slate-500 uppercase border-b border-slate-200 whitespace-nowrap min-w-[72px]">Budgeted Hrs</th>
                        <th className="px-2 py-2 text-center font-semibold text-slate-500 uppercase border-b border-slate-200 whitespace-nowrap min-w-[60px]">Used Hrs</th>
                        <th className="px-2 py-2 text-center font-semibold text-slate-500 uppercase border-b border-slate-200 whitespace-nowrap min-w-[68px]">Balance (hrs)</th>
                        {visWeeks.map(w => <th key={w} className="px-2 py-2 text-center font-semibold text-slate-500 border-b border-slate-200 whitespace-nowrap min-w-[72px]">{w}</th>)}
                        <th className="px-2 py-2 border-b border-slate-200">Del</th>
                      </tr>
                    </thead>
                    <tbody>
                      {localRows.length === 0 && <tr><td colSpan={7 + visWeeks.length} className="text-center py-8 text-slate-400">No allocation rows — click "+ Add Row"</td></tr>}
                      {localRows.map((row, idx) => (
                        <tr key={row.id} className="border-b border-slate-100 hover:bg-blue-50/20">
                          <td className="px-1 py-1 sticky left-0 bg-white z-10">
                            <select className="text-xs border border-slate-200 rounded px-1 py-0.5 w-full" value={row.sow_role||''} onChange={e => updateRow(idx, 'sow_role', e.target.value)}>
                              <option value="">-- Role --</option>
                              {projBudgets.map(b => <option key={b.id}>{b.role}</option>)}
                            </select>
                          </td>
                          <td className="px-1 py-1 sticky left-[120px] bg-white z-10">
                            <select className="text-xs border border-slate-200 rounded px-1 py-0.5 w-full" value={row.employee_name} onChange={e => updateRow(idx, 'employee_name', e.target.value)}>
                              <option value="">-- Employee --</option>
                              {employees.filter(e => e.status === 'Active').map(e => <option key={e.id}>{e.emp_name}</option>)}
                            </select>
                          </td>
                          <td className="px-1 py-1 sticky left-[240px] bg-white z-10 text-slate-500">{row.skill}</td>
                          {(() => {
                            const isInv = row.sow_role === 'Investments';
                            const budgeted = row.sow_role ? getBudgetedHrsForRow(row.sow_role, idx) : null;
                            const usedHrs = getRowUsedHrs(row);
                            const balance = row.sow_role ? getBudgetBalanceHrs(row.sow_role) : null;
                            const fmtHrs = (h: number) => `${h % 1 === 0 ? h.toFixed(0) : h.toFixed(1)} hrs`;
                            return (
                              <>
                                <td className="px-1 py-1 text-center text-xs font-bold whitespace-nowrap text-blue-700">
                                  {!row.sow_role ? '—' : isInv ? '∞' : budgeted !== null ? fmtHrs(Math.max(0, budgeted)) : '—'}
                                </td>
                                <td className="px-1 py-1 text-center text-xs font-bold whitespace-nowrap text-slate-700">
                                  {usedHrs > 0 ? fmtHrs(usedHrs) : '—'}
                                </td>
                                <td className={`px-1 py-1 text-center text-xs font-bold whitespace-nowrap ${!row.sow_role || isInv ? 'text-green-600' : balance !== null && balance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                                  {!row.sow_role ? '—' : isInv ? '∞' : balance !== null ? fmtHrs(balance) : '—'}
                                </td>
                              </>
                            );
                          })()}
                          {visWeeks.map(w => (
                            <td key={w} className="px-1 py-1 text-center">
                              <div className="relative inline-flex items-center">
                                <input type="number" min="0" max="100" value={row.week_data[w] ?? ''} onChange={e => updateCell(idx, w, e.target.value)}
                                  className={`w-14 text-center text-xs border rounded pl-1 pr-4 py-0.5 ${(row.week_data[w]||0) > 0 ? 'border-blue-400 bg-blue-50 font-semibold text-blue-700' : 'border-slate-200'}`}
                                  placeholder="0"/>
                                <span className="absolute right-1 text-xs text-slate-400 pointer-events-none select-none">%</span>
                              </div>
                            </td>
                          ))}
                          <td className="px-1 py-1 text-center">
                            <button onClick={() => deleteRow(idx)} className="text-red-400 hover:text-red-600 text-xs">🗑</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
            {dirty && <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-2 text-sm text-yellow-700 flex items-center justify-between">
              <span>⚠ You have unsaved changes</span>
              <button onClick={save} className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 ml-4">💾 Save All</button>
            </div>}
          </>
        )}

        {tab === 'viewall' && (
          <>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex gap-4 items-end">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Group By</label>
                <Select value={groupBy} onChange={e => setGroupBy(e.target.value)} className="mt-1 w-48">
                  <option value="">No Grouping</option>
                  <option value="customer_name">Customer</option>
                </Select>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
                <span className="font-bold text-sm">All Allocations</span>
                <button onClick={() => exportAllocations(allocations)} className="text-xs px-2.5 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬇ Export</button>
              </div>
              <div className="overflow-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-50">
                      {['Customer','Project','SOW Role','Employee','Skill','Budgeted Hrs','Used Hrs','Balance (hrs)',...allWeeks].map(h => (
                        <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase px-3 py-2.5 border-b border-slate-200 whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allAllocs.length === 0 && <tr><td colSpan={8 + allWeeks.length} className="text-center py-12 text-slate-400">No allocations</td></tr>}
                    {allAllocs.map(a => {
                      const grp = groupBy ? a.customer_name : '';
                      const showGroup = groupBy && grp !== lastGroup;
                      if (showGroup) lastGroup = grp;
                      return (
                        <React.Fragment key={a.id}>
                          {showGroup && <tr><td colSpan={8 + allWeeks.length} className="bg-blue-50/50 text-blue-700 font-bold px-3 py-1.5 text-xs">📌 {grp}</td></tr>}
                          {(() => {
                            const budgetEntry = budgets.find(b => b.customer_name === a.customer_name && b.project_name === a.project_name && b.role === a.sow_role);
                            const budgetHrs = budgetEntry?.sow_budget || 0;
                            const rowUsedHrs = Object.values(a.week_data).reduce((s, v) => s + (Number(v) || 0), 0) * 40 / 100;
                            const roleUsedHrs = cleanAllocs
                              .filter(x => x.customer_name === a.customer_name && x.project_name === a.project_name && x.sow_role === a.sow_role)
                              .reduce((s, x) => s + Object.values(x.week_data).reduce((ss, v) => ss + (Number(v) || 0), 0) * 40 / 100, 0);
                            const balance = budgetHrs - roleUsedHrs;
                            const isInv = a.sow_role === 'Investments';
                            const fmtH = (h: number) => `${h % 1 === 0 ? h.toFixed(0) : h.toFixed(1)} hrs`;
                            return (
                              <tr className="border-b border-slate-100 hover:bg-blue-50/20">
                                <td className="px-3 py-2">{a.customer_name}</td>
                                <td className="px-3 py-2 font-medium">{a.project_name}</td>
                                <td className="px-3 py-2 text-slate-600">{a.sow_role}</td>
                                <td className="px-3 py-2">{a.employee_name}</td>
                                <td className="px-3 py-2 text-slate-500">{a.skill}</td>
                                <td className="px-3 py-2 text-center font-bold text-blue-700">{isInv ? '∞' : fmtH(budgetHrs)}</td>
                                <td className="px-3 py-2 text-center font-bold text-slate-700">{rowUsedHrs > 0 ? fmtH(rowUsedHrs) : '—'}</td>
                                <td className={`px-3 py-2 text-center font-bold ${isInv ? 'text-green-600' : balance < 0 ? 'text-red-600' : 'text-green-600'}`}>{isInv ? '∞' : fmtH(balance)}</td>
                                {allWeeks.map(w => (
                                  <td key={w} className={`px-3 py-2 text-center text-xs font-medium ${(a.week_data[w]||0) > 0 ? 'text-blue-600' : 'text-slate-300'}`}>
                                    {a.week_data[w] ? `${a.week_data[w]}%` : '-'}
                                  </td>
                                ))}
                              </tr>
                            );
                          })()}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            {orphanRows.length > 0 && (
              <div className="bg-white border border-red-300 rounded-xl shadow-sm overflow-hidden mt-4">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-red-200 bg-red-50">
                  <span className="text-red-600 font-bold text-sm">⚠ {orphanRows.length} Orphaned Allocation(s)</span>
                  <span className="text-xs text-red-500">— project or employee no longer exists</span>
                </div>
                <div className="overflow-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="bg-red-50/50">
                      {['Customer','Project (missing)','Employee (missing)','SOW Role','Action'].map(h => (
                        <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase px-3 py-2.5 border-b border-red-100">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {orphanRows.map(a => {
                        const projMissing = !activeProjKeys.has(`${a.customer_name}||${a.project_name}`);
                        const empMissing = !activeEmpNames.has(a.employee_name);
                        return (
                          <tr key={a.id} className="border-b border-red-50 bg-red-50/30 hover:bg-red-50/60">
                            <td className="px-3 py-2">{a.customer_name}</td>
                            <td className="px-3 py-2">{projMissing ? <span className="text-red-600 font-medium">{a.project_name || '(none)'}</span> : a.project_name}</td>
                            <td className="px-3 py-2">{empMissing ? <span className="text-red-600 font-medium">{a.employee_name || '(none)'}</span> : a.employee_name}</td>
                            <td className="px-3 py-2 text-slate-500">{a.sow_role}</td>
                            <td className="px-3 py-2">
                              <button onClick={() => onDeleteOrphan(a.id)} className="text-xs px-2 py-0.5 bg-red-100 text-red-700 hover:bg-red-200 rounded font-medium" title="Delete orphaned record">🗑 Delete</button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
