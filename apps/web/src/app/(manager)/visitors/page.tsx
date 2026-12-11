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
import api from '@/lib/api';

type Visitor = {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  purpose: string;
  vehicleNo?: string;
  status: string;
  checkInAt?: string;
  checkOutAt?: string;
  createdAt: string;
  host?: {
    firstName?: string;
    lastName?: string;
    flatNumber?: string;
  };
};

export default function ManagerVisitorsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<{
    name: string;
    phone: string;
    purpose: string;
    vehicleNo: string;
    hostId: string;
  }>({
    name: '',
    phone: '',
    purpose: 'GUEST',
    vehicleNo: '',
    hostId: '',
  });

  const visitors = useQuery({
    queryKey: ['manager-visitors'],
    queryFn: async () => {
      const result = await api.get('/visitors');
      return (result.data.data || []) as Visitor[];
    },
    retry: 1,
  });

  const residents = useQuery({
    queryKey: ['residents-for-visitor'],
    queryFn: async () => {
      const result = await api.get('/societies/members');
      return (result.data.data || []) as Array<{ id: string; firstName: string; lastName: string; flatNumber?: string }>;
    },
    retry: 1,
  });

  const create = useMutation({
    mutationFn: async () =>
      (
        await api.post('/visitors', {
          name: form.name.trim(),
          phone: form.phone.trim(),
          purpose: form.purpose,
          vehicleNo: form.vehicleNo.trim() || undefined,
          hostId: form.hostId || undefined,
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Visitor registered');
      setForm({ name: '', phone: '', purpose: 'GUEST', vehicleNo: '', hostId: '' });
      queryClient.invalidateQueries({ queryKey: ['manager-visitors'] });
    },
    onError: () => toast.error('Could not register visitor'),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.patch(`/visitors/${id}`, { status });
    },
    onSuccess: () => {
      toast.success('Status updated');
      queryClient.invalidateQueries({ queryKey: ['manager-visitors'] });
    },
    onError: () => toast.error('Could not update status'),
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'outline';
      case 'CHECKED_IN':
        return 'default';
      case 'CHECKED_OUT':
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
        <h1 className="text-2xl font-semibold">Visitor Management</h1>
        <p className="text-sm text-muted-foreground">
          Register and manage visitor entries for your society.
        </p>
      </div>

      {/* Create Form */}
      <div className="grid gap-3 rounded-lg border p-4">
        <h2 className="font-medium">Register New Visitor</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Input
            placeholder="Visitor Name"
            value={form.name}
            onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
          />
          <Input
            placeholder="Phone Number"
            value={form.phone}
            onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))}
          />
          <select
            className="border rounded px-2 py-1 text-sm"
            value={form.purpose}
            onChange={(e) => setForm((s) => ({ ...s, purpose: e.target.value }))}
          >
            <option value="GUEST">Guest</option>
            <option value="DELIVERY">Delivery</option>
            <option value="SERVICE">Service</option>
            <option value="OTHER">Other</option>
          </select>
          <Input
            placeholder="Vehicle Number (optional)"
            value={form.vehicleNo}
            onChange={(e) => setForm((s) => ({ ...s, vehicleNo: e.target.value }))}
          />
          <select
            className="border rounded px-2 py-1 text-sm md:col-span-2"
            value={form.hostId}
            onChange={(e) => setForm((s) => ({ ...s, hostId: e.target.value }))}
          >
            <option value="">Select Resident (Optional)</option>
            {(residents.data || []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.firstName} {r.lastName} {r.flatNumber && `(${r.flatNumber})`}
              </option>
            ))}
          </select>
        </div>
        <Button
          disabled={!form.name.trim() || create.isPending}
          onClick={() => create.mutate()}
        >
          Register Visitor
        </Button>
      </div>

      {/* List */}
      {visitors.isLoading && <Skeleton className="h-40 w-full" />}
      {visitors.isError && (
        <p className="text-sm text-destructive">Could not load visitors.</p>
      )}

      {!visitors.isLoading && !visitors.isError && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Purpose</TableHead>
              <TableHead>Host</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Check-in</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(visitors.data || []).map((v) => (
              <TableRow key={v.id}>
                <TableCell>
                  <div>
                    <p className="font-medium">{v.name}</p>
                    {v.phone && <p className="text-xs text-muted-foreground">{v.phone}</p>}
                  </div>
                </TableCell>
                <TableCell>{v.purpose.replace('_', ' ')}</TableCell>
                <TableCell>
                  {v.host ? (
                    <>
                      {v.host.firstName} {v.host.lastName}{' '}
                      {v.host.flatNumber && `(${v.host.flatNumber})`}
                    </>
                  ) : (
                    'N/A'
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={getStatusColor(v.status) as any}>
                    {v.status.replace('_', ' ')}
                  </Badge>
                </TableCell>
                <TableCell>
                  {v.checkInAt ? new Date(v.checkInAt).toLocaleString() : 'Not checked in'}
                </TableCell>
                <TableCell className="text-right">
                  <select
                    className="border rounded px-2 py-1 text-sm"
                    value={v.status}
                    onChange={(e) =>
                      updateStatus.mutate({ id: v.id, status: e.target.value })
                    }
                    disabled={updateStatus.isPending || v.status === 'CHECKED_OUT'}
                  >
                    <option value="PENDING">Pending</option>
                    <option value="CHECKED_IN">Check In</option>
                    <option value="CHECKED_OUT">Check Out</option>
                    <option value="REJECTED">Reject</option>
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