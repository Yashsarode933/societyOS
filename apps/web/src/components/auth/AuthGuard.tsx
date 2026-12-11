'use client';

import { useRouter } from 'next/navigation';
import { ReactNode, useEffect } from 'react';
import { useAuthHydration } from '@/hooks/useAuthHydration';
import { useAuthStore } from '@/store/auth.store';

const ROLE_HOME: Record<string, string> = {
  SUPER_ADMIN: '/analytics',
  ADMIN: '/overview',
  MANAGER: '/overview',
  RESIDENT: '/resident/dashboard',
};

interface AuthGuardProps {
  children: ReactNode;
  allowedRoles: string[];
}

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const hydrated = useAuthHydration();
  const { isAuthenticated, user } = useAuthStore();
  const router = useRouter();
  const allowed = Boolean(hydrated && isAuthenticated && user && allowedRoles.includes(user.role));

  useEffect(() => {
    if (!hydrated) return;

    if (!isAuthenticated || !user) {
      router.replace('/login');
      return;
    }
    if (!allowedRoles.includes(user.role)) {
      router.replace(ROLE_HOME[user.role] ?? '/login');
      return;
    }
  }, [hydrated, isAuthenticated, user, allowedRoles, router]);

  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return <>{children}</>;
}
