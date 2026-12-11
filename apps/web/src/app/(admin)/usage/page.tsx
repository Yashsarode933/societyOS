'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';

interface UsageData {
  apiCalls: number;
  storageUsed: number;
  storageLimit: number;
  members: number;
  complaints: number;
  bookings: number;
}

interface TenantUsage {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  members: number;
  storageMB: number;
  apiCalls: number;
  complaints: number;
  totalRevenue: number;
  lastActive: string;
  webhookDeliveries?: number;
  webhookSuccessRate?: number;
}

export default function AdminUsagePage() {
  const usage = useQuery<TenantUsage[]>({
    queryKey: ['admin-usage'],
    queryFn: async () => (await api.get('/analytics/super/usage')).data.data,
  });

  // Calculate aggregated totals from all tenants
  const aggregatedData: UsageData | null = usage.data
    ? {
        apiCalls: usage.data.reduce((sum, t) => sum + (t.apiCalls || 0), 0),
        storageUsed: usage.data.reduce((sum, t) => sum + (t.storageMB || 0) * 1024 * 1024, 0),
        storageLimit: 0, // Not applicable for platform-wide
        members: usage.data.reduce((sum, t) => sum + (t.members || 0), 0),
        complaints: usage.data.reduce((sum, t) => sum + (t.complaints || 0), 0),
        bookings: 0, // Not in response
      }
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Usage Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Platform-wide resource usage statistics.
        </p>
      </div>

      {usage.isLoading && <Skeleton className="h-64 w-full" />}

      {usage.isError && (
        <p className="text-sm text-destructive">Could not load usage data.</p>
      )}

      {usage.data && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">API Calls (30d)</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">{aggregatedData?.apiCalls.toLocaleString() ?? 0}</CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">Storage Used</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                {((aggregatedData?.storageUsed ?? 0) / 1024 / 1024).toFixed(2)} MB
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">Total Members</CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">{aggregatedData?.members.toLocaleString() ?? 0}</CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Webhook Delivery Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Total deliveries (30d)</p>
                  <p className="text-2xl font-semibold">
                    {usage.data.reduce((sum, t) => sum + (t.webhookDeliveries || 0), 0).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Avg. success rate</p>
                  <p className="text-2xl font-semibold">
                    {(usage.data.reduce((sum, t) => sum + (t.webhookSuccessRate || 0), 0) / (usage.data.length || 1)).toFixed(1)}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
