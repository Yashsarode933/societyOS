'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import api from '@/lib/api';

type Maintenance = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  raisedBy?: {
    firstName?: string;
    lastName?: string;
    flatNumber?: string;
  };
  assignedTo?: {
    firstName?: string;
    lastName?: string;
  };
};

export default function ManagerMaintenancePage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<{ title: string; description: string; category: string; priority: string }>({
    title: '',
    description: '',
    category: 'OTHER',
    priority: 'MEDIUM',
  });

  const maintenances = useQuery({
    queryKey: ['manager-maintenance'],
    queryFn: async () => {
      const result = await api.get('/maintenance');
      return (result.data.data || []) as Maintenance[];
    },
    retry: 1,
  });

  const create = useMutation({
    mutationFn: async () =>
      (
        await api.post('/maintenance', {
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          priority: form.priority,
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Maintenance request created');
      setForm({ title: '', description: '', category: 'OTHER', priority: 'MEDIUM' } as any);
      queryClient.invalidateQueries({ queryKey: ['manager-maintenance'] });
    },
    onError: () => toast.error('Could not create maintenance request'),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.patch(`/maintenance/${id}`, { status });
    },
    onSuccess: () => {
      toast.success('Status updated');
      queryClient.invalidateQueries({ queryKey: ['manager-maintenance'] });
    },
    onError: () => toast.error('Could not update status'),
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'LOW':
        return 'secondary';
      case 'MEDIUM':
        return 'default';
      case 'HIGH':
        return 'outline';
      case 'URGENT':
        return 'destructive';
      default:
        return 'default';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN':
        return 'outline';
      case 'IN_PROGRESS':
        return 'default';
      case 'RESOLVED':
        return 'secondary';
      case 'CLOSED':
        return 'secondary';
      case 'REJECTED':
        return 'destructive';
      default:
        return 'default';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Maintenance Requests</h1>
        <p className="text-sm text-muted-foreground">
          View and manage society maintenance requests.
        </p>
      </div>

      {/* Create Form */}
      <div className="grid gap-3 rounded-lg border p-4">
        <h2 className="font-medium">Report New Issue</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Input
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
          />
          <select
            className="border rounded px-2 py-1 text-sm"
            value={form.category}
            onChange={(e) => setForm((s) => ({ ...s, category: e.target.value }))}
          >
            <option value="PLUMBING">Plumbing</option>
            <option value="ELECTRICAL">Electrical</option>
            <option value="CARPENTRY">Carpentry</option>
            <option value="HVAC">HVAC</option>
            <option value="PAINTING">Painting</option>
            <option value="OTHER">Other</option>
          </select>
          <select
            className="border rounded px-2 py-1 text-sm"
            value={form.priority}
            onChange={(e) => setForm((s) => ({ ...s, priority: e.target.value }))}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>
        <Textarea
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
        />
        <Button
          disabled={!form.title.trim() || !form.description.trim() || create.isPending}
          onClick={() => create.mutate()}
        >
          Report Issue
        </Button>
      </div>

      {/* List */}
      {maintenances.isLoading && <Skeleton className="h-40 w-full" />}
      {maintenances.isError && (
        <p className="text-sm text-destructive">Could not load maintenance requests.</p>
      )}

      {!maintenances.isLoading && !maintenances.isError && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Reported By</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(maintenances.data || []).map((m) => (
              <TableRow key={m.id}>
                <TableCell>
                  <div>
                    <p className="font-medium">{m.title}</p>
                    <p className="text-xs text-muted-foreground truncate max-w-xs">
                      {m.description.substring(0, 50)}...
                    </p>
                  </div>
                </TableCell>
                <TableCell>{m.category.replace('_', ' ')}</TableCell>
                <TableCell>
                  <Badge variant={getPriorityColor(m.priority) as any}>
                    {m.priority}
                  </Badge>
                </TableCell>
                <TableCell>
                  {m.raisedBy?.firstName} {m.raisedBy?.lastName}{' '}
                  {m.raisedBy?.flatNumber && `(${m.raisedBy.flatNumber})`}
                </TableCell>
                <TableCell>
                  <Badge variant={getStatusColor(m.status) as any}>
                    {m.status.replace('_', ' ')}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <select
                    className="border rounded px-2 py-1 text-sm"
                    value={m.status}
                    onChange={(e) =>
                      updateStatus.mutate({ id: m.id, status: e.target.value })
                    }
                    disabled={updateStatus.isPending}
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
