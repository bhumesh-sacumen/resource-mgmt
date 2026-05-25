import { supabase } from '../lib/supabase';
import type { User, UserGroup, DropdownValues } from '../types';

const DROPDOWN_KEYS: (keyof DropdownValues)[] = [
  'department','designation','primary_skill','billing_currency',
  'customer_status','project_type','project_manager','project_status',
];

export const settingsService = {
  // ── Users ──────────────────────────────────────────────────────────────────
  async getUsers(): Promise<User[]> {
    const { data, error } = await supabase
      .from('app_users')
      .select('*')
      .order('created_at');
    if (error) throw error;
    return data ?? [];
  },

  async createUser(u: Omit<User, 'id' | 'created_at'>): Promise<User> {
    const { data, error } = await supabase
      .from('app_users')
      .insert({ ...u, created_at: new Date().toISOString() })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateUser(u: User): Promise<User> {
    const { data, error } = await supabase
      .from('app_users')
      .update({ username: u.username, full_name: u.full_name, email: u.email, group_name: u.group_name, is_active: u.is_active })
      .eq('id', u.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async removeUser(id: number): Promise<void> {
    const { error } = await supabase.from('app_users').delete().eq('id', id);
    if (error) throw error;
  },

  // ── Groups ─────────────────────────────────────────────────────────────────
  async getGroups(): Promise<UserGroup[]> {
    const { data, error } = await supabase
      .from('user_groups')
      .select('*')
      .order('id');
    if (error) throw error;
    return (data ?? []).map(r => ({ ...r, permissions: r.permissions ?? {} }));
  },

  // ── Dropdown values ────────────────────────────────────────────────────────
  async getDropdowns(): Promise<DropdownValues> {
    const { data, error } = await supabase
      .from('dropdown_values')
      .select('category, values');
    if (error) throw error;

    const map = Object.fromEntries((data ?? []).map(r => [r.category, r.values]));
    const defaults: DropdownValues = {
      department: [], designation: [], primary_skill: [], billing_currency: [],
      customer_status: [], project_type: [], project_manager: [], project_status: [],
    };
    for (const k of DROPDOWN_KEYS) {
      if (map[k]) defaults[k] = map[k];
    }
    return defaults;
  },

  async saveDropdowns(dropdowns: DropdownValues): Promise<void> {
    const rows = DROPDOWN_KEYS.map(k => ({ category: k, values: dropdowns[k] }));
    const { error } = await supabase
      .from('dropdown_values')
      .upsert(rows, { onConflict: 'category' });
    if (error) throw error;
  },
};
