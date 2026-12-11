'use client';

import { ReactNode } from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { AppShell } from '@/components/layout/AppShell';

export default function ManagerLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard allowedRoles={['MANAGER', 'ADMIN', 'SUPER_ADMIN']}>
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}
