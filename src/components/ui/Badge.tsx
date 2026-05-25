import React from 'react';

type BadgeColor = 'green' | 'yellow' | 'red' | 'blue' | 'gray' | 'purple';

interface BadgeProps { color: BadgeColor; children: React.ReactNode; }

const colorMap: Record<BadgeColor, string> = {
  green:  'bg-green-100 text-green-700',
  yellow: 'bg-yellow-100 text-yellow-700',
  red:    'bg-red-100 text-red-600',
  blue:   'bg-blue-100 text-blue-600',
  gray:   'bg-slate-100 text-slate-500',
  purple: 'bg-purple-100 text-purple-600',
};

export function Badge({ color, children }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${colorMap[color]}`}>
      {children}
    </span>
  );
}

export function statusBadge(s?: string) {
  const map: Record<string, BadgeColor> = { Active:'green', Completed:'blue', 'On Hold':'yellow', Archived:'gray', Cancelled:'red', Inactive:'red' };
  return <Badge color={map[s||''] || 'gray'}>{s||''}</Badge>;
}

export function milestoneBadge(s?: string) {
  const map: Record<string, BadgeColor> = { Pending:'yellow', Invoiced:'blue', Paid:'green', Overdue:'red' };
  return <Badge color={map[s||''] || 'gray'}>{s||''}</Badge>;
}

export function invoiceBadge(s?: string) {
  const map: Record<string, BadgeColor> = { Draft:'gray', Sent:'blue', Paid:'green', Overdue:'red' };
  return <Badge color={map[s||''] || 'gray'}>{s||''}</Badge>;
}

export function empBadge(s?: string) {
  return <Badge color={s === 'Active' ? 'green' : 'red'}>{s||''}</Badge>;
}

export function ynBadge(s?: string) {
  return <Badge color={s === 'Yes' ? 'green' : 'red'}>{s||''}</Badge>;
}
