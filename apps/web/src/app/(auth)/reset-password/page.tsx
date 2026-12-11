'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const schema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain uppercase letter')
    .regex(/[0-9]/, 'Must contain a number')
    .regex(/[^A-Za-z0-9]/, 'Must contain special character'),
});

type FormData = z.infer<typeof schema>;

export default function ResetPasswordPage() {
  const router = useRouter();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { token: '', password: '' },
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const t = params.get('token') || '';
      if (t) form.setValue('token', t);
    }
  }, [form]);

  const reset = useMutation({
    mutationFn: async (values: FormData) => {
      await api.post('/auth/reset-password', values);
    },
    onSuccess: () => {
      toast.success('Password reset successful. Please login with your new password.');
      router.push('/login');
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Could not reset password';
      toast.error(message);
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Reset password</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit((v) => reset.mutate(v))}>
            <div className="space-y-2">
              <Label htmlFor="token">Reset token</Label>
              <Input id="token" placeholder="Paste token from email link" {...form.register('token')} />
              {form.formState.errors.token && (
                <p className="text-sm text-destructive">{form.formState.errors.token.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">New password</Label>
              <Input id="password" type="password" {...form.register('password')} />
              {form.formState.errors.password && (
                <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Must be 8+ chars and include uppercase, number, and special character.
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={reset.isPending}>
              {reset.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Reset password'}
            </Button>
            <div className="flex items-center justify-between text-sm">
              <Link href="/login" className="text-primary hover:underline">
                Back to login
              </Link>
              <Link href="/forgot-password" className="text-primary hover:underline">
                Request reset link
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
