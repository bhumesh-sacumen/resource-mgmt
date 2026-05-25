import { supabase } from '../lib/supabase';
import type { Project } from '../types';

type ProjectRow = Omit<Project, 'id'>;

export const projectService = {
  async getAll(): Promise<Project[]> {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('project_name');
    if (error) throw error;
    return data ?? [];
  },

  async create(p: ProjectRow): Promise<Project> {
    const { data, error } = await supabase
      .from('projects')
      .insert(p)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: number, fields: Partial<ProjectRow>): Promise<Project> {
    const { data, error } = await supabase
      .from('projects')
      .update(fields)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async remove(id: number): Promise<void> {
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) throw error;
  },

  async deleteByCustomer(customerName: string): Promise<void> {
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('customer_name', customerName);
    if (error) throw error;
  },

  async bulkUpsert(projects: ProjectRow[]): Promise<Project[]> {
    const { data, error } = await supabase
      .from('projects')
      .upsert(projects, { onConflict: 'customer_name,project_name' })
      .select();
    if (error) throw error;
    return data ?? [];
  },
};
