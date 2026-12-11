'use client';

import { ReactNode } from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { AppShell } from '@/components/layout/AppShell';

export default function ResidentLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard allowedRoles={['RESIDENT', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']}>
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}
