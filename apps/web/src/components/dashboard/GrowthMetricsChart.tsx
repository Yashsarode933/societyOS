'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface GrowthData {
  month: number;
  year: number;
  count: number;
}

export const GrowthMetricsChart = ({
  data,
}: {
  data: GrowthData[];
}) => {
  const chartData = data.map((d) => ({
    ...d,
    label: `${d.month.toString().padStart(2, '0')}/${d.year.toString().slice(2)}`,
  }));

  if (!data.length) {
    return (
      <p className="flex h-72 items-center justify-center text-sm text-muted-foreground">
        No growth data available yet.
      </p>
    );
  }

  return (
    <div className="h-72 min-h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%" minHeight={288}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="label" />
          <YAxis />
          <Tooltip
            formatter={(value) => [`${value}`, 'New Tenants']}
          />
          <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
