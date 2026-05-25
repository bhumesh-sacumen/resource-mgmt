import React, { useState } from 'react';
import type { User, UserGroup, AuditLog, DropdownValues } from '../types';
import { exportAuditLogs } from '../utils/exportImport';
import { Modal } from '../components/ui/Modal';
import { FormField, Input, Select } from '../components/ui/FormField';

interface Props {
  users: User[];
  groups: UserGroup[];
  auditLogs: AuditLog[];
  dropdowns: DropdownValues;
  currentUser: User | null;
  onAddUser: (u: Omit<User, 'id' | 'created_at'>) => void;
  onUpdateUser: (u: User) => void;
  onDeleteUser: (id: number) => void;
  onUpdateDropdowns: (d: DropdownValues) => void;
}

type TabKey = 'users' | 'groups' | 'audit' | 'dropdowns';

const DROPDOWN_KEYS = ['department','designation','primary_skill','billing_currency','customer_status','project_type','project_manager','project_status'] as const;
const DROPDOWN_LABELS: Record<string, string> = { department:'Department', designation:'Designation', primary_skill:'Primary Skill', billing_currency:'Currency', customer_status:'Customer Status', project_type:'Project Type', project_manager:'Project Manager', project_status:'Project Status' };

export function Settings({ users, groups, auditLogs, dropdowns, currentUser, onAddUser, onUpdateUser, onDeleteUser, onUpdateDropdowns }: Props) {
  const [tab, setTab] = useState<TabKey>('users');
  const [userModal, setUserModal] = useState(false);
  const [editUserId, setEditUserId] = useState<number | null>(null);
  const [uForm, setUForm] = useState({ username:'', full_name:'', email:'', group_name:'Admin', is_active:true, password:'' });
  const [uErr, setUErr] = useState('');
  const [ddKey, setDdKey] = useState<string>('department');
  const [ddNew, setDdNew] = useState('');
  const [ddEdit, setDdEdit] = useState<string[]>([]);
  const [ddDirty, setDdDirty] = useState(false);

  const setU = (k: string, v: unknown) => setUForm(f => ({ ...f, [k]: v }));

  const openAddUser = () => { setUForm({ username:'', full_name:'', email:'', group_name:'Admin', is_active:true, password:'' }); setEditUserId(null); setUErr(''); setUserModal(true); };
  const openEditUser = (u: User) => { setUForm({ username:u.username, full_name:u.full_name, email:u.email, group_name:u.group_name, is_active:u.is_active, password:'' }); setEditUserId(u.id); setUErr(''); setUserModal(true); };

  const saveUser = () => {
    if (!uForm.username.trim()) { setUErr('Username is required'); return; }
    if (!uForm.full_name.trim()) { setUErr('Full Name is required'); return; }
    if (!uForm.email.trim()) { setUErr('Email is required'); return; }
    if (editUserId !== null) {
      onUpdateUser({ id: editUserId, username: uForm.username, full_name: uForm.full_name, email: uForm.email, group_name: uForm.group_name, is_active: uForm.is_active, created_at: users.find(u => u.id === editUserId)?.created_at || '' });
    } else {
      if (!uForm.password) { setUErr('Password is required for new users'); return; }
      onAddUser({ username: uForm.username, full_name: uForm.full_name, email: uForm.email, group_name: uForm.group_name, is_active: uForm.is_active });
    }
    setUserModal(false);
  };

  const loadDdEdit = (k: string) => { setDdKey(k); setDdEdit([...(dropdowns[k as keyof DropdownValues] || [])]); setDdDirty(false); setDdNew(''); };
  const addDdItem = () => { if (!ddNew.trim() || ddEdit.includes(ddNew)) return; setDdEdit(e => [...e, ddNew]); setDdNew(''); setDdDirty(true); };
  const removeDdItem = (v: string) => { setDdEdit(e => e.filter(x => x !== v)); setDdDirty(true); };
  const saveDd = () => { onUpdateDropdowns({ ...dropdowns, [ddKey]: ddEdit }); setDdDirty(false); alert(`Saved "${DROPDOWN_LABELS[ddKey]}" dropdown`); };

  const isAdmin = currentUser?.group_name === 'Admin';

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center px-7 py-3.5 border-b border-slate-200 bg-white flex-shrink-0">
        <h2 className="font-extrabold text-xl text-slate-900">Settings</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        <div className="flex gap-2 border-b border-slate-200">
          {(['users','groups','dropdowns','audit'] as TabKey[]).map(t => (
            <button key={t} onClick={() => { setTab(t); if(t==='dropdowns') loadDdEdit(ddKey); }}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${tab===t ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              {t === 'users' ? '👤 Users' : t === 'groups' ? '🔑 Groups' : t === 'dropdowns' ? '📋 Dropdowns' : '📜 Audit Log'}
            </button>
          ))}
        </div>

        {tab === 'users' && (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <span className="font-bold text-sm">User Management</span>
              {isAdmin && <button onClick={openAddUser} className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700">+ Add User</button>}
            </div>
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50">{['Username','Full Name','Email','Group','Status','Actions'].map(h => <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase px-3 py-2.5 border-b border-slate-200">{h}</th>)}</tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className="border-b border-slate-100 hover:bg-blue-50/20">
                    <td className="px-3 py-2.5 font-mono text-xs">{u.username}</td>
                    <td className="px-3 py-2.5">{u.full_name}</td>
                    <td className="px-3 py-2.5 text-slate-500">{u.email}</td>
                    <td className="px-3 py-2.5"><span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${u.group_name==='Admin'?'bg-purple-100 text-purple-700':u.group_name==='Manager'?'bg-blue-100 text-blue-700':'bg-slate-100 text-slate-600'}`}>{u.group_name}</span></td>
                    <td className="px-3 py-2.5"><span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${u.is_active?'bg-green-100 text-green-700':'bg-red-100 text-red-600'}`}>{u.is_active?'Active':'Inactive'}</span></td>
                    <td className="px-3 py-2.5">
                      {isAdmin && <><button onClick={() => openEditUser(u)} className="text-slate-400 hover:text-blue-600 px-1.5 py-0.5 text-sm">✏️</button><button onClick={() => { if (u.id === currentUser?.id) { alert("Cannot delete your own account"); return; } if (confirm(`Delete user ${u.username}?`)) onDeleteUser(u.id); }} className="text-slate-400 hover:text-red-600 px-1.5 py-0.5 text-sm">🗑</button></>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'groups' && (
          <div className="space-y-4">
            {groups.map(g => (
              <div key={g.id} className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-3">
                  <span className="font-bold text-sm">{g.group_name}</span>
                  <span className="text-xs text-slate-500">{g.description}</span>
                </div>
                <div className="overflow-auto">
                  <table className="w-full text-xs">
                    <thead><tr className="bg-slate-50"><th className="text-left px-3 py-2 font-semibold text-slate-500 border-b border-slate-200">Page</th><th className="text-center px-3 py-2 font-semibold text-slate-500 border-b border-slate-200">View</th><th className="text-center px-3 py-2 font-semibold text-slate-500 border-b border-slate-200">Edit</th><th className="text-center px-3 py-2 font-semibold text-slate-500 border-b border-slate-200">Delete</th></tr></thead>
                    <tbody>
                      {Object.entries(g.permissions).map(([page, perms]) => (
                        <tr key={page} className="border-b border-slate-100">
                          <td className="px-3 py-2 capitalize font-medium">{page}</td>
                          <td className="px-3 py-2 text-center">{perms.view ? '✅' : '❌'}</td>
                          <td className="px-3 py-2 text-center">{perms.edit ? '✅' : '❌'}</td>
                          <td className="px-3 py-2 text-center">{perms.delete ? '✅' : '❌'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'dropdowns' && (
          <div className="grid grid-cols-[200px,1fr] gap-4">
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-3 space-y-1">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Select a List</p>
              {DROPDOWN_KEYS.map(k => (
                <button key={k} onClick={() => loadDdEdit(k)}
                  className={`w-full text-left text-xs px-3 py-2 rounded-lg transition-colors ${ddKey===k ? 'bg-blue-600 text-white font-semibold' : 'hover:bg-slate-100 text-slate-600'}`}>
                  {DROPDOWN_LABELS[k]}
                </button>
              ))}
            </div>
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4">
              <div className="flex items-center justify-between mb-4">
                <span className="font-bold text-sm">{DROPDOWN_LABELS[ddKey]}</span>
                {ddDirty && <button onClick={saveDd} className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700">💾 Save Changes</button>}
              </div>
              <div className="flex gap-2 mb-4">
                <Input value={ddNew} onChange={e => setDdNew(e.target.value)} placeholder="New item..." onKeyDown={e => e.key === 'Enter' && addDdItem()} className="flex-1 text-sm"/>
                <button onClick={addDdItem} className="text-xs px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200">+ Add</button>
              </div>
              <div className="space-y-1">
                {ddEdit.map(v => (
                  <div key={v} className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
                    <span className="text-sm">{v}</span>
                    <button onClick={() => removeDdItem(v)} className="text-red-400 hover:text-red-600 text-xs">✕</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <span className="font-bold text-sm">Audit Log</span>
              <button onClick={() => exportAuditLogs(auditLogs)} className="text-xs px-2.5 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">⬇ Download Excel</button>
            </div>
            <div className="overflow-auto max-h-[600px]">
              <table className="w-full text-sm">
                <thead className="sticky top-0"><tr className="bg-slate-50">{['Timestamp','User','Action','Entity','Name','Changes'].map(h => <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase px-3 py-2.5 border-b border-slate-200 whitespace-nowrap">{h}</th>)}</tr></thead>
                <tbody>
                  {auditLogs.length === 0 && <tr><td colSpan={6} className="text-center py-12 text-slate-400">No audit log entries</td></tr>}
                  {[...auditLogs].reverse().map(log => (
                    <tr key={log.id} className="border-b border-slate-100 hover:bg-blue-50/20">
                      <td className="px-3 py-2 text-slate-500 text-xs whitespace-nowrap">{log.timestamp}</td>
                      <td className="px-3 py-2 font-medium">{log.full_name}</td>
                      <td className="px-3 py-2"><span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${log.action==='CREATE'?'bg-green-100 text-green-700':log.action==='DELETE'?'bg-red-100 text-red-600':log.action==='UPDATE'?'bg-blue-100 text-blue-700':'bg-slate-100 text-slate-600'}`}>{log.action}</span></td>
                      <td className="px-3 py-2 text-slate-500 text-xs">{log.entity_type}</td>
                      <td className="px-3 py-2">{log.entity_name}</td>
                      <td className="px-3 py-2 text-xs text-slate-400 max-w-[200px] overflow-hidden text-ellipsis whitespace-nowrap">{JSON.stringify(log.changes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal open={userModal} onClose={() => setUserModal(false)} title={editUserId ? 'Edit User' : 'Add User'} size="sm"
        footer={<><button onClick={() => setUserModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button><button onClick={saveUser} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save User</button></>}>
        {uErr && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{uErr}</div>}
        <div className="space-y-4">
          <FormField label="Username" required><Input value={uForm.username} onChange={e => setU('username', e.target.value)} readOnly={!!editUserId}/></FormField>
          <FormField label="Full Name" required><Input value={uForm.full_name} onChange={e => setU('full_name', e.target.value)}/></FormField>
          <FormField label="Email" required><Input type="email" value={uForm.email} onChange={e => setU('email', e.target.value)}/></FormField>
          <FormField label="Group"><Select value={uForm.group_name} onChange={e => setU('group_name', e.target.value)}>{groups.map(g => <option key={g.id}>{g.group_name}</option>)}</Select></FormField>
          {!editUserId && <FormField label="Password" required><Input type="password" value={uForm.password} onChange={e => setU('password', e.target.value)}/></FormField>}
          <FormField label="Status"><Select value={uForm.is_active ? 'Active' : 'Inactive'} onChange={e => setU('is_active', e.target.value === 'Active')}><option>Active</option><option>Inactive</option></Select></FormField>
        </div>
      </Modal>
    </div>
  );
}
