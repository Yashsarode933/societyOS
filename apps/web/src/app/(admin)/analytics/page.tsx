'use client';

import { useQuery } from '@tanstack/react-query';
import { RevenueTrendChart } from '@/components/dashboard/RevenueTrendChart';
import { GrowthMetricsChart } from '@/components/dashboard/GrowthMetricsChart';
import { ComplaintTrendsChart } from '@/components/dashboard/ComplaintTrendsChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';

export default function AdminAnalyticsPage() {
  const analytics = useQuery({
    queryKey: ['super-analytics'],
    queryFn: async () => (await api.get('/analytics/super')).data.data,
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Platform Analytics</h1>

      {analytics.isLoading && <Skeleton className="h-32 w-full" />}

      {analytics.isError && (
        <p className="text-sm text-destructive">Could not load platform analytics.</p>
      )}

      {analytics.data && (
        <>
          <div className="grid gap-3 md:grid-cols-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">Total societies</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                {analytics.data.totalTenants}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">Active societies</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                {analytics.data.activeTenants}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">MRR</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                ₹{analytics.data.mrr?.toLocaleString('en-IN') ?? 0}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">ARPU (Annual)</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                ₹{analytics.data.arpu?.toLocaleString('en-IN') ?? 0}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">Est. LTV</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                ₹{analytics.data.ltv?.toLocaleString('en-IN') ?? 0}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">Total users</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">{analytics.data.totalUsers}</CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">Total revenue</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                ₹{analytics.data.totalRevenue?.toLocaleString('en-IN') ?? 0}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">Churn rate</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                {analytics.data.churnRate?.toFixed(1) ?? 0}%
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Revenue Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <RevenueTrendChart data={analytics.data.revenueByMonth || []} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Growth Metrics</CardTitle>
            </CardHeader>
            <CardContent>
              <GrowthMetricsChart data={analytics.data.tenantsByMonth || []} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Complaint Trends</CardTitle>
            </CardHeader>
            <CardContent>
              <ComplaintTrendsChart data={analytics.data.complaintsByMonth || []} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Plan Distribution</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {analytics.data.planDistribution?.map(
                (p: { plan: string; count: number }) => (
                  <div key={p.plan} className="flex justify-between border-b py-2 last:border-0">
                    <span className="capitalize">{p.plan.toLowerCase().replace('_', ' ')}</span>
                    <span className="text-muted-foreground font-medium">{p.count} societies</span>
                  </div>
                )
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
