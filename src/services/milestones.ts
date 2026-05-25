import { supabase } from '../lib/supabase';
import type { Milestone } from '../types';

type MilestoneRow = Omit<Milestone, 'id'>;

export const milestoneService = {
  async getAll(): Promise<Milestone[]> {
    const { data, error } = await supabase
      .from('milestones')
      .select('*')
      .order('due_date');
    if (error) throw error;
    return data ?? [];
  },

  async create(m: MilestoneRow): Promise<Milestone> {
    const { data, error } = await supabase
      .from('milestones')
      .insert(m)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: number, fields: Partial<MilestoneRow>): Promise<Milestone> {
    const { data, error } = await supabase
      .from('milestones')
      .update(fields)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async remove(id: number): Promise<void> {
    const { error } = await supabase.from('milestones').delete().eq('id', id);
    if (error) throw error;
  },

  async deleteByCustomer(customerName: string): Promise<void> {
    const { error } = await supabase
      .from('milestones')
      .delete()
      .eq('customer_name', customerName);
    if (error) throw error;
  },

  async deleteByProject(customerName: string, projectName: string): Promise<void> {
    const { error } = await supabase
      .from('milestones')
      .delete()
      .eq('customer_name', customerName)
      .eq('project_name', projectName);
    if (error) throw error;
  },
};
