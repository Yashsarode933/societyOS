'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const schema = z.object({
  userId: z.string().min(1, 'Missing userId'),
  otp: z.string().min(4, 'OTP is required').max(10, 'OTP is too long'),
});

type FormData = z.infer<typeof schema>;

export default function VerifyEmailPage() {
  const router = useRouter();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { userId: '', otp: '' },
  });

  const verify = useMutation({
    mutationFn: async (values: FormData) => {
      await api.post('/auth/verify-email', { userId: values.userId, otp: values.otp });
    },
    onSuccess: () => {
      toast.success('Email verified. You can login now.');
      const tenantSlug =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('tenantSlug') || ''
          : '';
      const qs = tenantSlug ? `?tenantSlug=${encodeURIComponent(tenantSlug)}` : '';
      router.push(`/login${qs}`);
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Could not verify email';
      toast.error(message);
    },
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const userId = params.get('userId') || '';
    const otp = params.get('otp') || '';
    if (userId) form.setValue('userId', userId);
    if (otp && otp.length >= 4 && otp.length <= 10) {
      form.setValue('otp', otp);
    }
  }, [form]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Verify your email</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit((v) => verify.mutate(v))}>
            <div className="space-y-2">
              <Label htmlFor="userId">User ID</Label>
              <Input id="userId" readOnly {...form.register('userId')} />
              {form.formState.errors.userId && (
                <p className="text-sm text-destructive">{form.formState.errors.userId.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="otp">OTP</Label>
              <Input id="otp" placeholder="Enter the 6-digit code" {...form.register('otp')} />
              {form.formState.errors.otp && (
                <p className="text-sm text-destructive">{form.formState.errors.otp.message}</p>
              )}
              <p className="text-xs text-muted-foreground">
                The OTP should be auto-filled if you came from registration. If not, check your email or use the OTP shown in the registration success message.
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={verify.isPending}>
              {verify.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify email'}
            </Button>
            <div className="flex items-center justify-between text-sm">
              <Link href="/login" className="text-primary hover:underline">
                Back to login
              </Link>
              <Link href="/register" className="text-primary hover:underline">
                Create another account
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
