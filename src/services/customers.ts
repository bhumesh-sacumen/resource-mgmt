import { supabase } from '../lib/supabase';
import type { Customer } from '../types';

type CustomerRow = Omit<Customer, 'id'>;

export const customerService = {
  async getAll(): Promise<Customer[]> {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('customer_name');
    if (error) throw error;
    return data ?? [];
  },

  async create(c: CustomerRow): Promise<Customer> {
    const { data, error } = await supabase
      .from('customers')
      .insert(c)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: number, fields: Partial<CustomerRow>): Promise<Customer> {
    const { data, error } = await supabase
      .from('customers')
      .update(fields)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async remove(id: number): Promise<void> {
    const { error } = await supabase.from('customers').delete().eq('id', id);
    if (error) throw error;
  },

  async archive(id: number): Promise<void> {
    const { error } = await supabase
      .from('customers')
      .update({ customer_status: 'Archived' })
      .eq('id', id);
    if (error) throw error;
  },

  async bulkUpsert(customers: CustomerRow[]): Promise<Customer[]> {
    const { data, error } = await supabase
      .from('customers')
      .upsert(customers, { onConflict: 'customer_name' })
      .select();
    if (error) throw error;
    return data ?? [];
  },
};
