import { supabase } from '../lib/supabase';
import type { Employee } from '../types';

type EmployeeRow = Omit<Employee, 'id' | 'current_experience' | 'total_experience'>;

export const employeeService = {
  async getAll(): Promise<Employee[]> {
    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .order('emp_name');
    if (error) throw error;
    return data ?? [];
  },

  async create(emp: EmployeeRow): Promise<Employee> {
    const { data, error } = await supabase
      .from('employees')
      .insert(emp)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: number, fields: Partial<EmployeeRow>): Promise<Employee> {
    const { data, error } = await supabase
      .from('employees')
      .update(fields)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async remove(id: number): Promise<void> {
    const { error } = await supabase.from('employees').delete().eq('id', id);
    if (error) throw error;
  },

  async bulkUpsert(employees: EmployeeRow[]): Promise<Employee[]> {
    const { data, error } = await supabase
      .from('employees')
      .upsert(employees, { onConflict: 'emp_id' })
      .select();
    if (error) throw error;
    return data ?? [];
  },
};
