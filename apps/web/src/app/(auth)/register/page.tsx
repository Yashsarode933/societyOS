'use client';

import Link from 'next/link';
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
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  phone: z.string().optional(),
  tenantSlug: z.string().min(3, 'Society slug is required'),
  flatNumber: z.string().optional(),
  block: z.string().optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain uppercase letter')
    .regex(/[0-9]/, 'Must contain a number')
    .regex(/[^A-Za-z0-9]/, 'Must contain special character'),
});

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const form = useForm<FormData>({ resolver: zodResolver(schema) });

  const registerUser = useMutation({
    mutationFn: async (values: FormData) => {
      const { data } = await api.post('/auth/register', values);
      return data.data as { userId: string; message: string; otp?: string };
    },
    onSuccess: (result, values) => {
      const message = result.otp
        ? `${result.message} (OTP: ${result.otp})`
        : result.message || 'Registered. Please verify your email.';
      toast.success(message, { duration: 10000 }); // Show for 10 seconds
      const otpParam = result.otp ? `&otp=${encodeURIComponent(result.otp)}` : '';
      router.push(`/verify-email?userId=${encodeURIComponent(result.userId)}&tenantSlug=${encodeURIComponent(values.tenantSlug)}${otpParam}`);
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Registration failed';
      toast.error(message);
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Create account</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4"
            onSubmit={form.handleSubmit((v) => registerUser.mutate(v))}
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="firstName">First name</Label>
                <Input id="firstName" {...form.register('firstName')} />
                {form.formState.errors.firstName && (
                  <p className="text-sm text-destructive">{form.formState.errors.firstName.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last name</Label>
                <Input id="lastName" {...form.register('lastName')} />
                {form.formState.errors.lastName && (
                  <p className="text-sm text-destructive">{form.formState.errors.lastName.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...form.register('email')} />
              {form.formState.errors.email && (
                <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone (optional)</Label>
              <Input id="phone" placeholder="10-digit mobile" {...form.register('phone')} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tenantSlug">Society slug</Label>
              <Input id="tenantSlug" placeholder="e.g. green-valley" {...form.register('tenantSlug')} />
              {form.formState.errors.tenantSlug && (
                <p className="text-sm text-destructive">{form.formState.errors.tenantSlug.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="flatNumber">Flat (optional)</Label>
                <Input id="flatNumber" placeholder="e.g. A-101" {...form.register('flatNumber')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="block">Block (optional)</Label>
                <Input id="block" placeholder="e.g. A" {...form.register('block')} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" {...form.register('password')} />
              {form.formState.errors.password && (
                <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Must be 8+ chars and include uppercase, number, and special character.
              </p>
            </div>

            <Button type="submit" disabled={registerUser.isPending}>
              {registerUser.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create account'}
            </Button>

            <p className="text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link href="/login" className="text-primary hover:underline">
                Login
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
