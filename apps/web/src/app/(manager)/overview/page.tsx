'use client';

import { useQuery } from '@tanstack/react-query';
import { GenerateDuesDialog } from '@/components/billing/GenerateDuesDialog';
import { RevenueChart } from '@/components/dashboard/RevenueChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';

export default function ManagerOverviewPage() {
  const stats = useQuery({
    queryKey: ['manager-stats'],
    queryFn: async () => (await api.get('/societies/stats')).data.data,
  });
  const revenue = useQuery({
    queryKey: ['manager-revenue'],
    queryFn: async () => (await api.get('/billing/revenue-stats')).data.data,
  });
  const analytics = useQuery({
    queryKey: ['manager-analytics'],
    queryFn: async () => (await api.get('/analytics')).data.data,
  });

  const chartData = (revenue.data || []).map(
    (r: { month: number; year: number; revenue: number }) => ({
      month: `${r.month}/${String(r.year).slice(-2)}`,
      revenue: r.revenue,
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Manager Overview</h1>
        <GenerateDuesDialog />
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        {stats.isLoading ? (
          <>
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">Members</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                {stats.data?.totalMembers ?? 0}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">Open complaints</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                {stats.data?.openComplaints ?? 0}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">Pending payments</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                {stats.data?.pendingPayments ?? 0}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">Upcoming bookings</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                {stats.data?.upcomingBookings ?? 0}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {!analytics.isLoading && analytics.data && (
        <div className="grid gap-3 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Resolved this month</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">
              {analytics.data.resolvedThisMonth ?? 0}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Active complaints</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">
              {analytics.data.activeComplaints ?? 0}
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Revenue (last 12 months)</CardTitle>
        </CardHeader>
        <CardContent>
          {revenue.isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : (
            <RevenueChart data={chartData} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
