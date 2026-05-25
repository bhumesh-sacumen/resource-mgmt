import { supabase } from '../lib/supabase';
import type { Invoice } from '../types';

type InvoiceRow = Omit<Invoice, 'id'>;

export const invoiceService = {
  async getAll(): Promise<Invoice[]> {
    const { data, error } = await supabase
      .from('invoices')
      .select('*')
      .order('invoice_date', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async create(inv: InvoiceRow): Promise<Invoice> {
    const { data, error } = await supabase
      .from('invoices')
      .insert(inv)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: number, fields: Partial<InvoiceRow>): Promise<Invoice> {
    const { data, error } = await supabase
      .from('invoices')
      .update(fields)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async remove(id: number): Promise<void> {
    const { error } = await supabase.from('invoices').delete().eq('id', id);
    if (error) throw error;
  },

  async deleteByCustomer(customerName: string): Promise<void> {
    const { error } = await supabase
      .from('invoices')
      .delete()
      .eq('customer_name', customerName);
    if (error) throw error;
  },

  async deleteByProject(customerName: string, projectName: string): Promise<void> {
    const { error } = await supabase
      .from('invoices')
      .delete()
      .eq('customer_name', customerName)
      .eq('project_name', projectName);
    if (error) throw error;
  },
};
