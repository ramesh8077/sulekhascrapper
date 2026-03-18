"use client";

import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';

const COLORS = ['#059669', '#0d9488', '#14b8a6', '#2dd4bf', '#5eead4'];

function truncate(str: string, max: number) {
  if (!str || str.length <= max) return str;
  return str.slice(0, max).trim() + '…';
}

/**
 * [UI] Horizontal bar chart for top business categories (e.g. top 5).
 */
export function CategoryBarChart({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 8, left: 8, right: 24, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
        <XAxis type="number" hide />
        <YAxis 
          dataKey="name" 
          type="category" 
          axisLine={false} 
          tickLine={false} 
          tick={{ fontSize: 13, fill: '#475569', fontWeight: 500 }} 
          width={180}
          tickFormatter={(val) => truncate(String(val), 32)}
        />
        <Tooltip 
          cursor={{ fill: 'rgba(241,245,249,0.8)' }}
          contentStyle={{ 
            borderRadius: '12px', 
            border: '1px solid #e2e8f0', 
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
            padding: '12px 16px',
            fontSize: '13px'
          }}
          formatter={(value: number) => [value, 'Leads']}
          labelFormatter={(label) => label}
        />
        <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={36} maxBarSize={48}>
          {data.map((_, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
