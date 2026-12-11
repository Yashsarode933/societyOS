'use client';

import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const schema = z.object({
  email: z.string().email('Invalid email'),
  tenantSlug: z.string().min(1, 'Society slug is required'),
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const form = useForm<FormData>({ resolver: zodResolver(schema) });

  const requestReset = useMutation({
    mutationFn: async (values: FormData) => {
      await api.post('/auth/forgot-password', values);
    },
    onSuccess: () => {
      toast.success('If the account exists, a reset link has been sent to the email.');
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Could not request reset link';
      toast.error(message);
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Forgot password</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit((v) => requestReset.mutate(v))}>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...form.register('email')} />
              {form.formState.errors.email && (
                <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="tenantSlug">Society slug</Label>
              <Input id="tenantSlug" placeholder="e.g. green-valley" {...form.register('tenantSlug')} />
              {form.formState.errors.tenantSlug && (
                <p className="text-sm text-destructive">{form.formState.errors.tenantSlug.message}</p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={requestReset.isPending}>
              {requestReset.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send reset link'}
            </Button>
            <p className="text-xs text-muted-foreground">
              This uses email delivery (Resend). If email isn’t configured locally, you may not receive the link.
            </p>
            <div className="flex items-center justify-between text-sm">
              <Link href="/login" className="text-primary hover:underline">
                Back to login
              </Link>
              <Link href="/reset-password" className="text-primary hover:underline">
                I already have a reset token
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

