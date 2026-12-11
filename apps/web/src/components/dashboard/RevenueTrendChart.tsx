'use client';

import {
  Line,
  LineChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';

interface RevenueTrendData {
  month: number;
  year: number;
  revenue: number;
  count: number;
}

export const RevenueTrendChart = ({
  data,
}: {
  data: RevenueTrendData[];
}) => {
  const chartData = data.map((d) => ({
    ...d,
    label: `${d.month.toString().padStart(2, '0')}/${d.year.toString().slice(2)}`,
  }));

  if (!data.length) {
    return (
      <p className="flex h-72 items-center justify-center text-sm text-muted-foreground">
        No revenue data available yet.
      </p>
    );
  }

  return (
    <div className="h-72 min-h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%" minHeight={288}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="label" />
          <YAxis
            yAxisId="left"
            tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
          />
          <YAxis yAxisId="right" orientation="right" />
          <Tooltip
            formatter={(value, name) =>
              name === 'revenue'
                ? [`₹${Number(value).toLocaleString('en-IN')}`, 'Revenue']
                : [`${value}`, 'Payments']
            }
          />
          <Legend />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="revenue"
            stroke="#4f46e5"
            strokeWidth={2}
            dot={{ r: 4 }}
            name="Revenue"
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="count"
            stroke="#10b981"
            strokeWidth={2}
            dot={{ r: 4 }}
            name="Payments"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
