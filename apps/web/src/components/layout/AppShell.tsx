'use client';

import { ReactNode } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { Sidebar } from './Sidebar';

export const AppShell = ({ children }: { children: ReactNode }) => {
  useSocket();

  return (
    <div className="flex min-h-screen flex-col bg-muted/30 lg:flex-row">
      <Sidebar />
      <div className="flex min-h-screen flex-1 flex-col">
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
};
