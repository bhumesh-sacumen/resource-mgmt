import { supabase } from '../lib/supabase';
import type { AuditLog } from '../types';

export const auditService = {
  async getLogs(): Promise<AuditLog[]> {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(500);
    if (error) throw error;
    return (data ?? []).map(r => ({ ...r, changes: r.changes ?? {} }));
  },

  async addLog(log: Omit<AuditLog, 'id'>): Promise<void> {
    const { error } = await supabase.from('audit_logs').insert({
      timestamp: log.timestamp,
      username: log.username,
      full_name: log.full_name,
      action: log.action,
      entity_type: log.entity_type,
      entity_id: log.entity_id,
      entity_name: log.entity_name,
      changes: log.changes,
    });
    if (error) throw error;
  },
};
