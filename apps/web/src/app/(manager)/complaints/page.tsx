'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ComplaintCard } from '@/components/complaints/ComplaintCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';
import { toast } from 'sonner';

export default function ManagerComplaintsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const complaints = useQuery({
    queryKey: ['manager-complaints', statusFilter],
    queryFn: async () => {
      const params: Record<string, string> = { limit: '100' };
      if (statusFilter) params.status = statusFilter;
      return (await api.get('/complaints', { params })).data.data;
    },
  });

  const update = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      api.patch(`/complaints/${id}/status`, { status }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['manager-complaints'] });
      await queryClient.invalidateQueries({ queryKey: ['manager-stats'] });
      toast.success('Complaint status updated');
    },
    onError: () => toast.error('Failed to update complaint'),
  });

  const handleExport = () => {
    const params = new URLSearchParams({ limit: '10000' });
    if (statusFilter) params.append('status', statusFilter);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const url = `${apiUrl}/complaints/export?${params.toString()}`;
    window.location.href = url;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Complaints</h1>
          <p className="text-sm text-muted-foreground">Review and update resident complaints.</p>
        </div>
        <Button variant="outline" onClick={handleExport}>
          Export CSV
        </Button>
      </div>

      <div className="flex gap-2">
        <select
          className="border rounded px-2 py-1 text-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </select>
      </div>

      {complaints.isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {complaints.isError && (
        <p className="text-sm text-destructive">Could not load complaints.</p>
      )}

      {!complaints.isLoading && !complaints.isError && (complaints.data || []).length === 0 && (
        <p className="text-sm text-muted-foreground">No complaints yet.</p>
      )}

      <div className="grid gap-3">
        {(complaints.data || []).map((c: {
          id: string;
          title: string;
          category: string;
          status: string;
          description?: string;
          createdAt: string;
          _count?: { comments: number };
        }) => (
          <ComplaintCard
            key={c.id}
            complaint={c}
            onStatusUpdate={(status) => update.mutate({ id: c.id, status })}
          />
        ))}
      </div>
    </div>
  );
}
