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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import api from '@/lib/api';

type PaymentPlan = {
  id: string;
  title: string;
  description?: string;
  totalAmount: number;
  installmentAmount: number;
  totalInstallments: number;
  paidInstallments: number;
  status: 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  dueDate?: string;
  createdAt: string;
  user: { firstName: string; lastName: string };
};

export default function ManagerPaymentPlansPage() {
  const queryClient = useQueryClient();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState<{
    userId: string;
    title: string;
    description: string;
    totalAmount: string;
    totalInstallments: string;
  }>({
    userId: '',
    title: '',
    description: '',
    totalAmount: '',
    totalInstallments: '2',
  });

  const plans = useQuery({
    queryKey: ['manager-payment-plans'],
    queryFn: async () => {
      const result = await api.get('/payment-plans');
      return (result.data.data || []) as PaymentPlan[];
    },
    retry: 1,
  });

  const approve = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/payment-plans/${id}/approve`);
    },
    onSuccess: () => {
      toast.success('Plan approved');
      queryClient.invalidateQueries({ queryKey: ['manager-payment-plans'] });
    },
    onError: () => toast.error('Could not approve plan'),
  });

  const cancelPlan = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/payment-plans/${id}/cancel`);
    },
    onSuccess: () => {
      toast.success('Plan cancelled');
      queryClient.invalidateQueries({ queryKey: ['manager-payment-plans'] });
    },
    onError: () => toast.error('Could not cancel plan'),
  });

  const createPlan = useMutation({
    mutationFn: async () => {
      if (!form.userId || !form.title || !form.totalAmount) return;
      await api.post('/payment-plans', {
        userId: form.userId,
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        totalAmount: Number(form.totalAmount),
        totalInstallments: Number(form.totalInstallments),
      });
    },
    onSuccess: () => {
      toast.success('Payment plan created');
      setShowCreateForm(false);
      setForm({ userId: '', title: '', description: '', totalAmount: '', totalInstallments: '2' });
      queryClient.invalidateQueries({ queryKey: ['manager-payment-plans'] });
    },
    onError: () => toast.error('Could not create plan'),
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'secondary';
      case 'ACTIVE':
        return 'default';
      case 'COMPLETED':
        return 'outline';
      case 'CANCELLED':
        return 'destructive';
      default:
        return 'default';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Payment Plans</h1>
        <p className="text-sm text-muted-foreground">
          Manage resident payment plan requests.
        </p>
      </div>

      {plans.isLoading && <Skeleton className="h-40 w-full" />}
      {plans.isError && (
        <p className="text-sm text-destructive">Could not load plans.</p>
      )}

      {!plans.isLoading && !plans.isError && !plans.data?.length && (
        <p className="text-sm text-muted-foreground">No payment plans found.</p>
      )}

      {plans.data && plans.data.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Resident</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Progress</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {plans.data.map((p) => (
              <TableRow key={p.id}>
                <TableCell>
                  <p className="font-medium">{p.title}</p>
                  {p.description && (
                    <p className="text-xs text-muted-foreground">
                      {p.description.substring(0, 40)}...
                    </p>
                  )}
                </TableCell>
                <TableCell>
                  {p.user.firstName} {p.user.lastName}
                </TableCell>
                <TableCell>
                  ₹{p.totalAmount} / {p.totalInstallments} installments
                </TableCell>
                <TableCell>
                  {p.paidInstallments} / {p.totalInstallments} paid
                </TableCell>
                <TableCell>
                  <Badge variant={getStatusColor(p.status) as any}>
                    {p.status}
                  </Badge>
                </TableCell>
                <TableCell>{new Date(p.createdAt).toLocaleDateString()}</TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    {p.status === 'PENDING' && (
                      <Button
                        size="sm"
                        onClick={() => approve.mutate(p.id)}
                        disabled={approve.isPending}
                      >
                        Approve
                      </Button>
                    )}
                    {(p.status === 'ACTIVE' || p.status === 'PENDING') && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => cancelPlan.mutate(p.id)}
                        disabled={cancelPlan.isPending}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* Create Plan Form */}
      {showCreateForm && (
        <Card>
          <CardHeader>
            <CardTitle>Create Payment Plan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Resident User ID"
              value={form.userId}
              onChange={(e) => setForm((s) => ({ ...s, userId: e.target.value }))}
            />
            <Input
              placeholder="Plan Title"
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
            />
            <Input
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
            />
            <Input
              placeholder="Total Amount"
              value={form.totalAmount}
              onChange={(e) => setForm((s) => ({ ...s, totalAmount: e.target.value }))}
              type="number"
            />
            <Select
              value={form.totalInstallments}
              onValueChange={(v) => setForm((s) => ({ ...s, totalInstallments: v || '2' }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Number of Installments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2">2 Installments</SelectItem>
                <SelectItem value="3">3 Installments</SelectItem>
                <SelectItem value="4">4 Installments</SelectItem>
                <SelectItem value="6">6 Installments</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Button
                onClick={() => createPlan.mutate()}
                disabled={!form.userId || !form.title || !form.totalAmount || createPlan.isPending}
              >
                {createPlan.isPending ? 'Creating...' : 'Create Plan'}
              </Button>
              <Button variant="outline" onClick={() => setShowCreateForm(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {!showCreateForm && (
        <Button onClick={() => setShowCreateForm(true)}>Create Payment Plan</Button>
      )}
    </div>
  );
}