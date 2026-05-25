import React, { useState } from 'react';
import type { Allocation, Employee } from '../types';
import { WEEKS, snapToMonday, weekStrToDate } from '../utils/helpers';
import { exportAvailability } from '../utils/exportImport';

interface Props {
  employees: Employee[];
  allocations: Allocation[];
}

function WeekPicker({ label, value, onChange, minWeek }: { label: string; value: string; onChange: (w: string) => void; minWeek?: string }) {
  const dateVal = value ? weekStrToDate(value) : '';
  const minDate = minWeek ? weekStrToDate(minWeek) : '2019-12-16';
  return (
    <div>
      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-1">{label}</label>
      <input
        type="date" min={minDate} max="2040-12-31" value={dateVal}
        onChange={e => {
          if (!e.target.value) { onChange(''); return; }
          const w = snapToMonday(e.target.value);
          onChange(WEEKS.includes(w) ? w : '');
        }}
        className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
      <div className="text-xs mt-0.5 font-medium min-h-[14px]">
        {value ? <span className="text-blue-600">{value}</span> : <span className="text-slate-400">-- select date --</span>}
      </div>
    </div>
  );
}

export function Availability({ employees, allocations }: Props) {
  const [fromWeek, setFromWeek] = useState('');
  const [toWeek, setToWeek] = useState('');
  const [reportWeeks, setReportWeeks] = useState<string[]>([]);
  const [groupBySkill, setGroupBySkill] = useState('No');
  const [filterSkill, setFilterSkill] = useState('');
  const [filterDesig, setFilterDesig] = useState('');
  const [filterName, setFilterName] = useState('');
  const [showBench, setShowBench] = useState(false);

  const allSkills = [...new Set(employees.map(e => e.primary_skill).filter(Boolean))].sort();
  const allDesigs = [...new Set(employees.map(e => e.designation).filter(Boolean))].sort();

  const activeEmps = employees.filter(e => e.status === 'Active');

  const getAvailability = (emp: Employee, week: string): number => {
    const totalAlloc = allocations
      .filter(a => a.employee_name === emp.emp_name)
      .reduce((sum, a) => sum + (a.week_data[week] || 0), 0);
    return Math.max(0, 100 - totalAlloc);
  };

  const generateReport = () => {
    if (!fromWeek || !toWeek) { alert('Select both From Week and To Week'); return; }
    const fi = WEEKS.indexOf(fromWeek), ti = WEEKS.indexOf(toWeek);
    if (fi === -1 || ti === -1 || ti < fi) { alert('To Week must be on or after From Week'); return; }
    setReportWeeks(WEEKS.slice(fi, ti + 1));
  };

  const handleFromChange = (w: string) => {
    setFromWeek(w);
    setReportWeeks([]);
    if (w && !toWeek) {
      const fi = WEEKS.indexOf(w);
      const defaultTo = WEEKS[Math.min(fi + 7, WEEKS.length - 1)];
      setToWeek(defaultTo);
    }
  };

  const filtered = activeEmps.filter(e => {
    const matchName = !filterName || e.emp_name.toLowerCase().includes(filterName.toLowerCase());
    const matchSkill = !filterSkill || e.primary_skill === filterSkill;
    const matchDesig = !filterDesig || e.designation === filterDesig;
    const isBench = showBench ? reportWeeks.some(w => getAvailability(e, w) === 100) : true;
    return matchName && matchSkill && matchDesig && isBench;
  });

  const getBgColor = (pct: number): string => {
    if (pct === 0) return 'bg-red-100 text-red-700';
    if (pct <= 25) return 'bg-orange-100 text-orange-700';
    if (pct <= 50) return 'bg-yellow-100 text-yellow-700';
    if (pct <= 75) return 'bg-blue-100 text-blue-700';
    return 'bg-green-100 text-green-700';
  };

  const fromIdx = fromWeek ? WEEKS.indexOf(fromWeek) : 0;
  const toIdx = toWeek ? WEEKS.indexOf(toWeek) : 0;

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center px-7 py-3.5 border-b border-slate-200 bg-white flex-shrink-0">
        <h2 className="font-extrabold text-xl text-slate-900">Availability Report</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex flex-wrap items-end gap-5">
            <WeekPicker label="From Week" value={fromWeek} onChange={handleFromChange} />
            <WeekPicker label="To Week" value={toWeek} onChange={w => { setToWeek(w); setReportWeeks([]); }} minWeek={fromWeek || undefined} />
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-1">Group By Skill</label>
              <select value={groupBySkill} onChange={e => setGroupBySkill(e.target.value)} className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option>No</option>
                <option>Yes</option>
              </select>
            </div>
            <button onClick={generateReport} className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors">
              📈 Generate Report
            </button>
            {reportWeeks.length > 0 && (
              <button onClick={() => exportAvailability(employees, allocations, fromIdx, toIdx)} className="text-xs px-3 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">
                ⬇ Export
              </button>
            )}
          </div>
        </div>

        {reportWeeks.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
              <input className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500 w-40" placeholder="Search name..." value={filterName} onChange={e => setFilterName(e.target.value)}/>
              <select className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white" value={filterSkill} onChange={e => setFilterSkill(e.target.value)}>
                <option value="">All Skills</option>
                {allSkills.map(s => <option key={s}>{s}</option>)}
              </select>
              <select className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white" value={filterDesig} onChange={e => setFilterDesig(e.target.value)}>
                <option value="">All Designations</option>
                {allDesigs.map(d => <option key={d}>{d}</option>)}
              </select>
              <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input type="checkbox" checked={showBench} onChange={e => setShowBench(e.target.checked)} className="rounded"/>
                Bench Only
              </label>
              <span className="ml-auto text-xs text-slate-400">{filtered.length} of {activeEmps.length} employees · {reportWeeks.length} weeks</span>
            </div>
            <div className="overflow-auto">
              <table className="w-full border-collapse text-sm">
                <thead className="sticky top-0 z-20">
                  <tr className="bg-slate-50">
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase border-b border-slate-200 whitespace-nowrap sticky left-0 bg-slate-50 z-20">Employee</th>
                    {groupBySkill === 'Yes' && <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase border-b border-slate-200 whitespace-nowrap">Skill</th>}
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase border-b border-slate-200 whitespace-nowrap">Designation</th>
                    {reportWeeks.map(w => <th key={w} className="px-2 py-2.5 text-center text-xs font-semibold text-slate-500 uppercase border-b border-slate-200 whitespace-nowrap min-w-[80px]">{w}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr><td colSpan={3 + reportWeeks.length} className="text-center py-12 text-slate-400">
                      <p className="text-sm">No employees match the filters</p>
                    </td></tr>
                  )}
                  {(groupBySkill === 'Yes' ? [...filtered].sort((a, b) => (a.primary_skill || '').localeCompare(b.primary_skill || '')) : filtered).map(emp => (
                    <tr key={emp.id} className="border-b border-slate-100 hover:bg-blue-50/20">
                      <td className="px-3 py-2 font-medium sticky left-0 bg-white z-10 whitespace-nowrap">{emp.emp_name}</td>
                      {groupBySkill === 'Yes' && <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{emp.primary_skill}</td>}
                      <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{emp.designation}</td>
                      {reportWeeks.map(w => {
                        const avail = getAvailability(emp, w);
                        return (
                          <td key={w} className="px-2 py-2 text-center">
                            <span className={`inline-flex items-center justify-center text-xs font-semibold px-2 py-0.5 rounded-full w-14 ${getBgColor(avail)}`}>{avail}%</span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-3 px-4 py-2.5 border-t border-slate-100 bg-slate-50/50">
              <span className="text-xs text-slate-400 font-medium">Legend:</span>
              {[{label:'0% (Fully Allocated)',cls:'bg-red-100 text-red-700'},{label:'1–25%',cls:'bg-orange-100 text-orange-700'},{label:'26–50%',cls:'bg-yellow-100 text-yellow-700'},{label:'51–75%',cls:'bg-blue-100 text-blue-700'},{label:'76–100% (Available)',cls:'bg-green-100 text-green-700'}].map(l => (
                <span key={l.label} className={`text-xs font-medium px-2 py-0.5 rounded-full ${l.cls}`}>{l.label}</span>
              ))}
            </div>
          </div>
        )}

        {reportWeeks.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col items-center justify-center py-20 text-slate-400">
            <div className="text-5xl opacity-20 mb-3">📈</div>
            <p className="text-sm font-medium">Select a week range and generate the report</p>
          </div>
        )}
      </div>
    </div>
  );
}
