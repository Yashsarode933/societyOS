'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

type AuditLog = {
  id: string;
  entity: string;
  action: string;
  userId: string;
  createdAt: string;
  oldValue?: unknown;
  newValue?: unknown;
};

type AuditResponse = {
  data: AuditLog[];
};

type AuditParams = {
  page: number;
  limit: number;
  action?: string;
  entity?: string;
  userId?: string;
  from?: string;
  to?: string;
  tenantId?: string;
};

interface Props {
  allowTenant?: boolean; // for super-admins who can pass tenantId
}

export default function AuditList({ allowTenant = false }: Props) {
  const [action, setAction] = useState('');
  const [entity, setEntity] = useState('');
  const [userId, setUserId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [page, setPage] = useState(1);

  const qKey = ['audit', action, entity, userId, from, to, tenantId, page];
  const { data, isLoading, isError } = useQuery<AuditResponse, Error, AuditResponse, (string | number)[]>({
    queryKey: qKey,
    queryFn: async () => {
      const params: AuditParams = { page, limit: 50 };
      if (action) params.action = action;
      if (entity) params.entity = entity;
      if (userId) params.userId = userId;
      if (from) params.from = from;
      if (to) params.to = to;
      if (allowTenant && tenantId) params.tenantId = tenantId;
      const res = await api.get('/audit', { params });
      return res.data;
    },
  });

  const handleExport = () => {
    const params = new URLSearchParams();
    if (action) params.append('action', action);
    if (entity) params.append('entity', entity);
    if (userId) params.append('userId', userId);
    if (from) params.append('from', from);
    if (to) params.append('to', to);
    if (allowTenant && tenantId) params.append('tenantId', tenantId);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const url = `${apiUrl}/audit/export?${params.toString()}`;
    window.location.href = url;
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
        <Input placeholder="Action (CREATE/UPDATE/DELETE)" value={action} onChange={(e) => setAction(e.target.value)} />
        <Input placeholder="Entity (Document, Announcement, User)" value={entity} onChange={(e) => setEntity(e.target.value)} />
        <Input placeholder="User ID" value={userId} onChange={(e) => setUserId(e.target.value)} />
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        {allowTenant && <Input placeholder="Tenant ID (platform only)" value={tenantId} onChange={(e) => setTenantId(e.target.value)} />}
      </div>

      <div className="flex gap-2">
        <Button onClick={() => setPage(1)}>Filter</Button>
        <Button variant="outline" onClick={() => { setAction(''); setEntity(''); setUserId(''); setFrom(''); setTo(''); setTenantId(''); setPage(1); }}>Reset</Button>
        <Button onClick={handleExport}>Export CSV</Button>
      </div>

      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}

      {isError && <p className="text-sm text-destructive">Could not load audit logs.</p>}

      <div className="grid gap-3">
        {(data?.data || []).map((log) => (
          <Card key={log.id}>
            <CardHeader className="flex items-start justify-between">
              <CardTitle className="text-sm">{log.entity} — {log.action}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <div>By: {log.userId}</div>
              <div>At: {new Date(log.createdAt).toLocaleString()}</div>
              <div>Details: <pre className="whitespace-pre-wrap">{JSON.stringify(log.newValue || log.oldValue || {}, null, 2)}</pre></div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <Button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1}>Prev</Button>
        <div>Page {page}</div>
        <Button onClick={() => setPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}
