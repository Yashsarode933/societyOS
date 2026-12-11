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

export const RevenueChart = ({
  data,
}: {
  data: { month: string; revenue: number }[];
}) => {
  if (!data.length) {
    return (
      <p className="flex h-72 items-center justify-center text-sm text-muted-foreground">
        No chart data available yet.
      </p>
    );
  }

  return (
    <div className="h-72 min-h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%" minHeight={288}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip
            formatter={(value) => [`INR ${Number(value).toLocaleString('en-IN')}`, 'Revenue']}
          />
          <Bar dataKey="revenue" fill="#4f46e5" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
