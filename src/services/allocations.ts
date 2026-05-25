import { supabase } from '../lib/supabase';
import type { Allocation } from '../types';

type WeekRow = { allocation_id: number; week_str: string; fte: number };

type RawAlloc = Omit<Allocation, 'id' | 'week_data'>;

function toWeekData(weeks: { week_str: string; fte: number }[]): Record<string, number> {
  return Object.fromEntries(weeks.map(w => [w.week_str, w.fte]));
}

async function upsertWeeks(allocId: number, weekData: Record<string, number>): Promise<void> {
  await supabase.from('allocation_weeks').delete().eq('allocation_id', allocId);
  const rows: WeekRow[] = Object.entries(weekData)
    .filter(([, v]) => v > 0)
    .map(([week_str, fte]) => ({ allocation_id: allocId, week_str, fte }));
  if (rows.length === 0) return;
  const { error } = await supabase.from('allocation_weeks').insert(rows);
  if (error) throw error;
}

export const allocationService = {
  async getAll(): Promise<Allocation[]> {
    const { data, error } = await supabase
      .from('allocations')
      .select('*, allocation_weeks(week_str, fte)')
      .order('employee_name');
    if (error) throw error;

    return (data ?? []).map(row => ({
      id: row.id,
      customer_name: row.customer_name,
      project_name: row.project_name,
      project_manager: row.project_manager,
      project_type: row.project_type,
      project_status: row.project_status,
      sow_role: row.sow_role,
      employee_name: row.employee_name,
      employee_id: row.employee_id,
      lwd: row.lwd,
      skill: row.skill,
      week_data: toWeekData(row.allocation_weeks as { week_str: string; fte: number }[]),
    }));
  },

  // Saves the full allocation list for one project, replacing whatever was there before.
  async saveProjectAllocations(
    custName: string,
    projName: string,
    rows: Allocation[],
  ): Promise<void> {
    const { data: existing } = await supabase
      .from('allocations')
      .select('id, employee_name')
      .eq('customer_name', custName)
      .eq('project_name', projName);

    const existingMap = new Map<string, number>(
      (existing ?? []).map(e => [e.employee_name, e.id]),
    );
    const incomingNames = new Set(rows.map(r => r.employee_name));

    // Delete removed employees
    const toDelete = (existing ?? [])
      .filter(e => !incomingNames.has(e.employee_name))
      .map(e => e.id);
    if (toDelete.length > 0) {
      const { error } = await supabase.from('allocations').delete().in('id', toDelete);
      if (error) throw error;
    }

    // Upsert each row + its weeks
    for (const row of rows) {
      const existingId = existingMap.get(row.employee_name);
      const payload: RawAlloc & { id?: number } = {
        customer_name: custName,
        project_name: projName,
        project_manager: row.project_manager,
        project_type: row.project_type,
        project_status: row.project_status,
        sow_role: row.sow_role,
        employee_name: row.employee_name,
        employee_id: row.employee_id,
        lwd: row.lwd ?? null,
        skill: row.skill,
      };
      if (existingId) payload.id = existingId;

      const { data: saved, error: aErr } = await supabase
        .from('allocations')
        .upsert(payload, { onConflict: 'customer_name,project_name,employee_name' })
        .select('id')
        .single();
      if (aErr || !saved) continue;

      await upsertWeeks(saved.id, row.week_data ?? {});
    }
  },

  // Zeroes future weeks for a specific employee across all their allocations (used on exit).
  async updateAllocationWeeks(allocId: number, weekData: Record<string, number>): Promise<void> {
    await upsertWeeks(allocId, weekData);
  },

  async deleteOrphan(id: number): Promise<void> {
    const { error } = await supabase.from('allocations').delete().eq('id', id);
    if (error) throw error;
  },

  async deleteByCustomer(customerName: string): Promise<void> {
    const { error } = await supabase
      .from('allocations')
      .delete()
      .eq('customer_name', customerName);
    if (error) throw error;
  },

  async deleteByProject(customerName: string, projectName: string): Promise<void> {
    const { error } = await supabase
      .from('allocations')
      .delete()
      .eq('customer_name', customerName)
      .eq('project_name', projectName);
    if (error) throw error;
  },

  // Used by CSV import — upserts every allocation in the result array.
  async bulkImport(allocations: Allocation[]): Promise<void> {
    for (const alloc of allocations) {
      const payload: RawAlloc = {
        customer_name: alloc.customer_name,
        project_name: alloc.project_name,
        project_manager: alloc.project_manager,
        project_type: alloc.project_type,
        project_status: alloc.project_status,
        sow_role: alloc.sow_role,
        employee_name: alloc.employee_name,
        employee_id: alloc.employee_id,
        lwd: alloc.lwd ?? null,
        skill: alloc.skill,
      };
      const { data: saved, error } = await supabase
        .from('allocations')
        .upsert(payload, { onConflict: 'customer_name,project_name,employee_name' })
        .select('id')
        .single();
      if (error || !saved) continue;
      await upsertWeeks(saved.id, alloc.week_data ?? {});
    }
  },
};
