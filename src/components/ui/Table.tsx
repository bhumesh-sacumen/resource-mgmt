import React, { useState } from 'react';

interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  filterable?: boolean;
  filterType?: 'input' | 'select';
  filterOptions?: string[];
  width?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  emptyIcon?: string;
  emptyText?: string;
}

export function DataTable<T>({ columns, rows, rowKey, emptyIcon = '📋', emptyText = 'No data' }: DataTableProps<T>) {
  const [filters, setFilters] = useState<Record<string, string>>({});

  const filtered = rows.filter(row =>
    columns.every(col => {
      const fv = filters[col.key];
      if (!fv) return true;
      const cellVal = String((row as Record<string, unknown>)[col.key] ?? '').toLowerCase();
      return cellVal.includes(fv.toLowerCase());
    })
  );

  return (
    <div className="overflow-auto flex-1 min-h-0">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col.key} className="bg-slate-50 text-slate-500 font-semibold text-xs uppercase tracking-wide px-3 py-2.5 text-left border-b border-slate-200 whitespace-nowrap sticky top-0 z-10" style={col.width ? {width:col.width}:{}}>
                {col.header}
              </th>
            ))}
          </tr>
          <tr className="sticky top-10 z-10 bg-white">
            {columns.map(col => (
              <th key={col.key} className="px-2 py-1.5 border-b border-slate-100">
                {col.filterable && col.filterType === 'select' ? (
                  <select className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 bg-white text-slate-700 focus:outline-none focus:border-blue-400" value={filters[col.key]||''} onChange={e => setFilters(f => ({...f, [col.key]: e.target.value}))}>
                    <option value="">All</option>
                    {col.filterOptions?.map(o => <option key={o}>{o}</option>)}
                  </select>
                ) : col.filterable ? (
                  <input className="w-full text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none focus:border-blue-400" placeholder="Filter..." value={filters[col.key]||''} onChange={e => setFilters(f => ({...f, [col.key]: e.target.value}))} />
                ) : null}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <tr><td colSpan={columns.length} className="text-center py-16 text-slate-400">
              <div className="text-4xl opacity-25 mb-2">{emptyIcon}</div>
              <p className="text-sm">{emptyText}</p>
            </td></tr>
          ) : filtered.map(row => (
            <tr key={rowKey(row)} className="hover:bg-blue-50/30 transition-colors border-b border-slate-100 last:border-0">
              {columns.map(col => (
                <td key={col.key} className="px-3 py-2.5 text-slate-800 align-middle">
                  {col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
