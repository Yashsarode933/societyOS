'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  tenantSlug: z.string().min(1),
});

type FormData = z.infer<typeof schema>;

const routeByRole = (router: ReturnType<typeof useRouter>, role: string) => {
  if (role === 'SUPER_ADMIN') router.push('/analytics');
  else if (role === 'MANAGER' || role === 'ADMIN') router.push('/overview');
  else router.push('/resident/dashboard');
};

const setProfile = (
  setAuth: ReturnType<typeof useAuthStore.getState>['setAuth'],
  profile: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    tenantId: string;
    flatNumber?: string;
    tenant?: { name: string; slug: string; logoUrl?: string };
  }
) => {
  setAuth({
    id: profile.id,
    email: profile.email,
    firstName: profile.firstName,
    lastName: profile.lastName,
    role: profile.role,
    tenantId: profile.tenantId,
    flatNumber: profile.flatNumber,
    tenant: profile.tenant,
  });
};

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');

  const { register, handleSubmit, formState } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const login = useMutation({
    mutationFn: async (values: FormData) => {
      const response = await api.post('/auth/login', values);
      const payload = response.data.data as { mfaRequired?: boolean; mfaToken?: string };
      if (payload.mfaRequired && payload.mfaToken) {
        return { mfaRequired: true as const, mfaToken: payload.mfaToken };
      }
      const { data } = await api.get('/auth/me');
      return { mfaRequired: false as const, profile: data.data };
    },
    onSuccess: (result) => {
      if (result.mfaRequired) {
        setMfaToken(result.mfaToken);
        toast.message('Enter your authenticator code');
        return;
      }
      setProfile(setAuth, result.profile);
      routeByRole(router, result.profile.role);
    },
    onError: () => toast.error('Login failed. Check credentials and tenant slug.'),
  });

  const verifyMfa = useMutation({
    mutationFn: async () => {
      await api.post('/auth/mfa/verify-login', { mfaToken, code: mfaCode });
      const { data } = await api.get('/auth/me');
      return data.data;
    },
    onSuccess: (profile) => {
      setProfile(setAuth, profile);
      routeByRole(router, profile.role);
    },
    onError: () => toast.error('Invalid verification code'),
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{mfaToken ? 'Two-Factor Authentication' : 'SocietyOS Login'}</CardTitle>
        </CardHeader>
        <CardContent>
          {!mfaToken ? (
            <form className="space-y-4" onSubmit={handleSubmit((values) => login.mutate(values))}>
              <Input placeholder="Email" {...register('email')} />
              <Input type="password" placeholder="Password" {...register('password')} />
              <Input placeholder="Society slug (e.g. green-valley)" {...register('tenantSlug')} />
              <Button type="submit" className="w-full" disabled={login.isPending}>
                {login.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Login'}
              </Button>
              <div className="flex items-center justify-between text-sm">
                <Link href="/forgot-password" className="text-primary hover:underline">
                  Forgot password?
                </Link>
                <Link href="/register" className="text-primary hover:underline">
                  Create account
                </Link>
              </div>
              {formState.errors.tenantSlug && (
                <p className="text-sm text-red-500">{formState.errors.tenantSlug.message}</p>
              )}
            </form>
          ) : (
            <div className="space-y-4">
              <Input
                placeholder="6-digit authenticator code"
                value={mfaCode}
                maxLength={6}
                onChange={(event) => setMfaCode(event.target.value)}
              />
              <Button
                className="w-full"
                disabled={mfaCode.length !== 6 || verifyMfa.isPending}
                onClick={() => verifyMfa.mutate()}
              >
                {verifyMfa.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify'}
              </Button>
              <Button className="w-full" variant="outline" onClick={() => setMfaToken(null)}>
                Back to login
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
