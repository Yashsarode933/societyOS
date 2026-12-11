'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';

interface ComplaintTrendsData {
  month: number;
  year: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
}

export const ComplaintTrendsChart = ({
  data,
}: {
  data: ComplaintTrendsData[];
}) => {
  const chartData = data.map((d) => ({
    ...d,
    label: `${d.month.toString().padStart(2, '0')}/${d.year.toString().slice(2)}`,
  }));

  if (!data.length) {
    return (
      <p className="flex h-72 items-center justify-center text-sm text-muted-foreground">
        No complaint data available yet.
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
            formatter={(value, name) => [`${value}`, name?.toString().replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())]}
          />
          <Legend />
          <Bar dataKey="open" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} name="Open" />
          <Bar dataKey="inProgress" stackId="a" fill="#3b82f6" radius={[0, 0, 0, 0]} name="In Progress" />
          <Bar dataKey="resolved" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} name="Resolved" />
          <Bar dataKey="closed" stackId="a" fill="#6b7280" radius={[4, 4, 0, 0]} name="Closed" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};