'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, CheckCircle, Clock } from 'lucide-react'; // (lucide-react)
import { loadRazorpayScript } from '@/lib/razorpay';
import api from '@/lib/api';
import { toast } from 'sonner';

interface Payment {
  id: string;
  amount: number;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  dueDate: string;
  paidAt?: string | null;
  months: number[];
  description?: string;
}

export default function ResidentPaymentsPage() {
  const queryClient = useQueryClient();
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  const payments = useQuery({
    queryKey: ['resident-payments'],
    queryFn: async () => {
      const { data } = await api.get('/billing/my?limit=50');
      return data.data as Payment[];
    },
  });

  const createOrderMutation = useMutation({
    mutationFn: async (paymentId: string) => {
      const { data } = await api.post('/billing/create-order', { paymentId });
      return data.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['resident-payments'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to create order');
    },
  });

  const verifyPaymentMutation = useMutation({
    mutationFn: async (payload: {
      razorpayOrderId: string;
      razorpayPaymentId: string;
      signature: string;
    }) => {
      const { data } = await api.post('/billing/verify', payload);
      return data.data;
    },
    onSuccess: async () => {
      toast.success('Payment successful!');
      await queryClient.invalidateQueries({ queryKey: ['resident-payments'] });
      setSelectedPayment(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Payment verification failed');
    },
  });

  useEffect(() => {
    if (selectedPayment && createOrderMutation.data) {
      const openRazorpay = async () => {
        const scriptLoaded = await loadRazorpayScript();
        if (!scriptLoaded) {
          toast.error('Failed to load Razorpay');
          return;
        }
        const options = {
          key: (window as any).ENV?.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
          amount: createOrderMutation.data.amount,
          currency: createOrderMutation.data.currency || 'INR',
          order_id: createOrderMutation.data.orderId,
          name: 'SocietyOS',
          description: selectedPayment.description || `Payment for ${selectedPayment.months?.join(', ')}`,
          handler: function (response: any) {
            verifyPaymentMutation.mutate({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
          },
          theme: { color: '#2563eb' },
        };
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      };
      openRazorpay();
    }
  }, [selectedPayment, createOrderMutation.data, verifyPaymentMutation]);

  const handlePay = (payment: Payment) => {
    setSelectedPayment(payment);
    createOrderMutation.mutate(payment.id);
  };

  const getStatusBadge = (status: Payment['status']) => {
    const variants: Record<Payment['status'], 'default' | 'secondary' | 'destructive'> = {
      PAID: 'default',
      PENDING: 'secondary',
      OVERDUE: 'destructive',
    };
    return (
      <Badge variant={variants[status]}>
        {status === 'PAID' && <CheckCircle className="h-3 w-3 mr-1" />}
        {status === 'PENDING' && <Clock className="h-3 w-3 mr-1" />}
        {status}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Payments</h1>
        <p className="text-sm text-muted-foreground">View and pay your monthly dues.</p>
      </div>

      {payments.isLoading && (
        <div className="grid gap-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {payments.isError && (
        <p className="text-sm text-destructive">Could not load payments. Try refreshing.</p>
      )}

      {!payments.isLoading && !payments.isError && (payments.data || []).length === 0 && (
        <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          No pending payments.
        </div>
      )}

      <div className="grid gap-4">
        {(payments.data || []).map((p) => (
          <Card key={p.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div>
                <p className="font-medium">
                  ₹{p.amount} · {p.months?.length ? p.months.join(', ') : 'Bill'}
                </p>
                <p className="text-sm text-muted-foreground">
                  Due: {new Date(p.dueDate).toLocaleDateString()}
                  {p.paidAt && ` · Paid: ${new Date(p.paidAt).toLocaleDateString()}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {getStatusBadge(p.status)}
                {p.status !== 'PAID' && (
                  <Button
                    size="sm"
                    disabled={createOrderMutation.isPending}
                    onClick={() => handlePay(p)}
                  >
                    {createOrderMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      'Pay Now'
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
