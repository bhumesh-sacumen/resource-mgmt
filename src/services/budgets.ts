import { supabase } from '../lib/supabase';
import type { ProjectBudget } from '../types';

type BudgetRow = Omit<ProjectBudget, 'id'>;

export const budgetService = {
  async getAll(): Promise<ProjectBudget[]> {
    const { data, error } = await supabase
      .from('project_budgets')
      .select('*')
      .order('id');
    if (error) throw error;
    return data ?? [];
  },

  async create(b: BudgetRow): Promise<ProjectBudget> {
    const { data, error } = await supabase
      .from('project_budgets')
      .insert(b)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: number, fields: Partial<BudgetRow>): Promise<ProjectBudget> {
    const { data, error } = await supabase
      .from('project_budgets')
      .update(fields)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async remove(id: number): Promise<void> {
    const { error } = await supabase.from('project_budgets').delete().eq('id', id);
    if (error) throw error;
  },

  async deleteByCustomer(customerName: string): Promise<void> {
    const { error } = await supabase
      .from('project_budgets')
      .delete()
      .eq('customer_name', customerName);
    if (error) throw error;
  },

  async deleteByProject(customerName: string, projectName: string): Promise<void> {
    const { error } = await supabase
      .from('project_budgets')
      .delete()
      .eq('customer_name', customerName)
      .eq('project_name', projectName);
    if (error) throw error;
  },

  async bulkUpsert(budgets: BudgetRow[]): Promise<ProjectBudget[]> {
    const { data, error } = await supabase
      .from('project_budgets')
      .upsert(budgets)
      .select();
    if (error) throw error;
    return data ?? [];
  },
};
