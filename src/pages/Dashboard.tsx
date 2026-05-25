import React from 'react';
import type { Employee, Customer, Project, Milestone } from '../types';
import { fmtDate } from '../utils/helpers';
import { statusBadge, milestoneBadge } from '../components/ui/Badge';

interface Props {
  employees: Employee[];
  customers: Customer[];
  projects: Project[];
  milestones: Milestone[];
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</div>
      <div className={`text-3xl font-bold mt-1.5 ${color}`}>{value}</div>
    </div>
  );
}

export function Dashboard({ employees, customers, projects, milestones }: Props) {
  const activeEmps = employees.filter(e => e.status === 'Active').length;
  const activeCusts = customers.filter(c => c.customer_status === 'Active').length;
  const activeProjs = projects.filter(p => p.project_status === 'Active').length;
  const pendingMilestones = milestones.filter(m => m.status === 'Pending' || m.status === 'Overdue').length;

  const recentProjects = [...projects].slice(0, 8);
  const upcomingMilestones = [...milestones]
    .filter(m => m.status !== 'Paid')
    .sort((a,b) => (a.due_date||'').localeCompare(b.due_date||''))
    .slice(0, 8);

  return (
    <div className="p-6 overflow-y-auto flex-1">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Active Employees" value={activeEmps} color="text-slate-900" />
        <StatCard label="Active Customers" value={activeCusts} color="text-blue-600" />
        <StatCard label="Active Projects" value={activeProjs} color="text-green-600" />
        <StatCard label="Pending Milestones" value={pendingMilestones} color="text-yellow-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-sm text-slate-800">Recent Projects</div>
          <div className="overflow-auto max-h-64">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Project</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Customer</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Status</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Valid From</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Valid To</th>
                </tr>
              </thead>
              <tbody>
                {recentProjects.map(p => (
                  <tr key={p.id} className="border-t border-slate-100 hover:bg-blue-50/30">
                    <td className="px-3 py-2 font-medium">{p.project_name}</td>
                    <td className="px-3 py-2 text-slate-600">{p.customer_name}</td>
                    <td className="px-3 py-2">{statusBadge(p.project_status)}</td>
                    <td className="px-3 py-2 text-slate-500">{p.valid_from}</td>
                    <td className="px-3 py-2 text-slate-500">{p.valid_to}</td>
                  </tr>
                ))}
                {recentProjects.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-slate-400">No projects yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-sm text-slate-800">Upcoming Milestones</div>
          <div className="overflow-auto max-h-64">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Milestone</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Project</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Due</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody>
                {upcomingMilestones.map(m => (
                  <tr key={m.id} className="border-t border-slate-100 hover:bg-blue-50/30">
                    <td className="px-3 py-2 font-medium">{m.milestone_name}</td>
                    <td className="px-3 py-2 text-slate-600">{m.project_name}</td>
                    <td className="px-3 py-2 text-slate-500">{fmtDate(m.due_date)}</td>
                    <td className="px-3 py-2">{milestoneBadge(m.status)}</td>
                  </tr>
                ))}
                {upcomingMilestones.length === 0 && <tr><td colSpan={4} className="px-3 py-8 text-center text-slate-400">No milestones</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
