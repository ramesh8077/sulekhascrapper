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

/**
 * [UI] Horizontal bar chart for pin code distribution.
 */
export function PinCodeBarChart({ data }: { data: any[] }) {
  const gradientPairs = [
    ['#6366f1', '#8b5cf6'],
    ['#06b6d4', '#3b82f6'],
    ['#10b981', '#14b8a6'],
    ['#f59e0b', '#f97316'],
    ['#ec4899', '#f43f5e'],
    ['#22c55e', '#84cc16'],
  ];

  const chartData = (data || [])
    .map((item) => {
      const rawName = String(item?.name ?? "").trim();
      return {
        ...item,
        name: rawName || "Uncategorized",
        value: Number(item?.value || 0),
      };
    })
    .filter((item) => item.value > 0)
    .slice(0, 10);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={chartData} layout="vertical" margin={{ top: 8, right: 24, left: 20, bottom: 8 }}>
        <defs>
          {gradientPairs.map(([start, end], index) => (
            <linearGradient key={index} id={`analyticsBarGradient-${index}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={start} />
              <stop offset="100%" stopColor={end} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
        <XAxis 
          type="number"
          axisLine={false} 
          tickLine={false} 
          tick={{ fontSize: 11, fill: '#64748b' }} 
        />
        <YAxis 
          dataKey="name"
          type="category"
          width={210}
          axisLine={false} 
          tickLine={false} 
          tick={{ fontSize: 12, fill: '#334155' }}
          tickFormatter={(value: string) =>
            value.length > 28 ? `${value.slice(0, 28)}...` : value
          }
        />
        <Tooltip 
          cursor={{ fill: '#f8fafc' }}
          formatter={(value: number) => [value, 'Score']}
          labelFormatter={(label: string) => `Category: ${label}`}
          contentStyle={{ 
            borderRadius: '12px', 
            border: 'none', 
            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
          }}
        />
        <Bar 
          dataKey="value" 
          radius={[0, 8, 8, 0]} 
          barSize={20} 
        >
          {chartData.map((_: any, index: number) => (
            <Cell
              key={`cell-${index}`}
              fill={`url(#analyticsBarGradient-${index % gradientPairs.length})`}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
