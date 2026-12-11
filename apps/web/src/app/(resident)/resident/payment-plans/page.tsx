'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
};

export default function ResidentPaymentPlansPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<{
    title: string;
    description: string;
    totalAmount: string;
    totalInstallments: string;
  }>({
    title: '',
    description: '',
    totalAmount: '',
    totalInstallments: '2',
  });

  const plans = useQuery({
    queryKey: ['resident-payment-plans'],
    queryFn: async () => {
      const result = await api.get('/payment-plans');
      return (result.data.data || []) as PaymentPlan[];
    },
    retry: 1,
  });

  const create = useMutation({
    mutationFn: async () =>
      (
        await api.post('/payment-plans', {
          title: form.title.trim(),
          description: form.description.trim() || undefined,
          totalAmount: Number(form.totalAmount),
          totalInstallments: Number(form.totalInstallments),
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Payment plan requested');
      setForm({ title: '', description: '', totalAmount: '', totalInstallments: '' });
      queryClient.invalidateQueries({ queryKey: ['resident-payment-plans'] });
    },
    onError: () => toast.error('Could not create plan'),
  });

  const payInstallment = useMutation({
    mutationFn: async (planId: string) => {
      await api.post('/payment-plans/pay', { planId });
    },
    onSuccess: () => {
      toast.success('Installment paid');
      queryClient.invalidateQueries({ queryKey: ['resident-payment-plans'] });
    },
    onError: () => toast.error('Could not pay installment'),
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
          Request payment plans for large payments.
        </p>
      </div>

      {/* Create Form */}
      <div className="grid gap-3 rounded-lg border p-4">
        <h2 className="font-medium">Request New Payment Plan</h2>
        <Input
          placeholder="Plan Title (e.g., Maintenance Deposit)"
          value={form.title}
          onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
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
        <Button
          disabled={
            !form.title.trim() ||
            !form.totalAmount ||
            !form.totalInstallments ||
            create.isPending
          }
          onClick={() => create.mutate()}
        >
          Request Plan
        </Button>
      </div>

      {/* List */}
      {plans.isLoading && <Skeleton className="h-40 w-full" />}
      {plans.isError && (
        <p className="text-sm text-destructive">Could not load plans.</p>
      )}

      {!plans.isLoading && !plans.isError && !plans.data?.length && (
        <p className="text-sm text-muted-foreground">No payment plans found.</p>
      )}

      <div className="space-y-4">
        {plans.data?.map((p) => (
          <Card key={p.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>{p.title}</CardTitle>
                  {p.description && (
                    <CardDescription>{p.description}</CardDescription>
                  )}
                </div>
                <Badge variant={getStatusColor(p.status) as any}>
                  {p.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p>
                  Total: ₹{p.totalAmount} | Installment:{' '}
                  ₹{p.installmentAmount}
                </p>
                <p>
                  Progress: {p.paidInstallments} / {p.totalInstallments} paid
                </p>
              </div>
              {p.status === 'ACTIVE' && p.paidInstallments < p.totalInstallments && (
                <Button
                  className="mt-4"
                  size="sm"
                  onClick={() => payInstallment.mutate(p.id)}
                  disabled={payInstallment.isPending}
                >
                  Pay Installment (₹{p.installmentAmount})
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}