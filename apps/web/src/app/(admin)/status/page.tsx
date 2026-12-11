'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { RefreshCcw, CheckCircle2, XCircle, AlertCircle, Cpu, HardDrive } from 'lucide-react';

interface HealthResponse {
  status: 'ok' | 'degraded' | 'error';
  checks: {
    api: 'ok' | 'error';
    db: 'ok' | 'error' | 'unknown' | 'degraded';
    redis: 'ok' | 'error' | 'unknown' | 'degraded';
    memory: 'ok' | 'error' | 'unknown' | 'degraded';
    disk: 'ok' | 'error' | 'unknown' | 'degraded';
  };
  timestamp: string;
  uptime?: number;
  version?: string;
}

export default function StatusPage() {
  const { data, isLoading, isError, refetch, isFetching } = useQuery<HealthResponse>({
    queryKey: ['health'],
    queryFn: async () => {
      // Fetch from /health directly to avoid potential /api prefix redirect issues if any,
      // though api instance uses baseURL.
      // Since we added /api/health in the backend, let's use that.
      const res = await api.get('/health'); // api instance baseURL is .../api, so this calls .../api/health or .../health?
      // Wait, api.baseURL is http://localhost:5000/api
      // So api.get('/health') calls http://localhost:5000/api/health
      return res.data;
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ok':
        return <Badge className="bg-green-500 hover:bg-green-600">Healthy</Badge>;
      case 'degraded':
        return <Badge variant="secondary" className="bg-yellow-500 text-white hover:bg-yellow-600">Degraded</Badge>;
      case 'error':
        return <Badge variant="destructive">Critical</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getServiceIcon = (status: string) => {
    switch (status) {
      case 'ok':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Status</h1>
          <p className="text-muted-foreground">Monitor the health of SocietyOS services</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCcw className={`mr-2 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-1/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : isError ? (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-destructive">
              <XCircle className="h-5 w-5" />
              <p className="font-semibold">Failed to fetch system status. The API might be offline.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2 text-sm font-medium">Overall Status</CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold capitalize">{data?.status}</span>
                  {getStatusBadge(data?.status || 'unknown')}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2 text-sm font-medium">Last Checked</CardHeader>
              <CardContent>
                <span className="text-2xl font-bold">
                  {data?.timestamp ? new Date(data.timestamp).toLocaleTimeString() : 'N/A'}
                </span>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2 text-sm font-medium">Uptime</CardHeader>
              <CardContent>
                <span className="text-2xl font-bold text-green-500">
                  {data?.uptime ? `${Math.floor(data.uptime / 60)} min` : 'N/A'}
                </span>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Core Services</CardTitle>
              <CardDescription>Individual health status of backing infrastructure</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b pb-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-blue-100 p-2 text-blue-600">
                      <RefreshCcw className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">API Server</p>
                      <p className="text-xs text-muted-foreground">Main application interface</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getServiceIcon(data?.checks.api || 'error')}
                    <span className="text-sm font-medium uppercase">{data?.checks.api}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-b pb-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-purple-100 p-2 text-purple-600">
                      <RefreshCcw className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">PostgreSQL Database</p>
                      <p className="text-xs text-muted-foreground">Primary data storage</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getServiceIcon(data?.checks.db || 'error')}
                    <span className="text-sm font-medium uppercase">{data?.checks.db}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-b pb-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-red-100 p-2 text-red-600">
                      <RefreshCcw className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">Redis Cache & Queue</p>
                      <p className="text-xs text-muted-foreground">Job processing and caching</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getServiceIcon(data?.checks.redis || 'error')}
                    <span className="text-sm font-medium uppercase">{data?.checks.redis}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-b pb-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-indigo-100 p-2 text-indigo-600">
                      <Cpu className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">Memory Usage</p>
                      <p className="text-xs text-muted-foreground">CPU memory allocation</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getServiceIcon(data?.checks.memory || 'error')}
                    <span className="text-sm font-medium uppercase">{data?.checks.memory}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-orange-100 p-2 text-orange-600">
                      <HardDrive className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">Disk Storage</p>
                      <p className="text-xs text-muted-foreground">Log file write access</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getServiceIcon(data?.checks.disk || 'error')}
                    <span className="text-sm font-medium uppercase">{data?.checks.disk}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
