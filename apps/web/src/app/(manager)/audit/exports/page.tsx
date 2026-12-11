'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

type AuditExport = {
  id: string;
  userId: string;
  tenantId: string;
  createdAt: string;
  newValue?: unknown;
};

export default function ExportHistoryPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-export-history'],
    queryFn: async () => {
      const res = await api.get('/audit', { params: { action: 'EXPORT', limit: 50 } });
      return res.data.data as AuditExport[];
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Export History</h1>
          <p className="text-sm text-muted-foreground">Recent audit exports (who exported, filters, row count)</p>
        </div>
        <div>
          <Button onClick={() => window.location.href = '/audit'}>Back to Audit</Button>
        </div>
      </div>

      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}

      {isError && <p className="text-sm text-destructive">Could not load export history.</p>}

      <div className="grid gap-3">
        {(data || []).map((e) => (
          <Card key={e.id}>
            <CardHeader className="flex items-start justify-between">
              <CardTitle className="text-sm">Export by {e.userId}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <div>Tenant: {e.tenantId}</div>
              <div>At: {new Date(e.createdAt).toLocaleString()}</div>
              <div>Details: <pre className="whitespace-pre-wrap">{JSON.stringify(e.newValue || {}, null, 2)}</pre></div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
