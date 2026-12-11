'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { Menu, LogOut } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { NotificationBell } from './NotificationBell';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from '@/components/ui/sheet';

const linksByRole: Record<string, Array<{ href: string; label: string }>> = {
  RESIDENT: [
    { href: '/resident/dashboard', label: 'Dashboard' },
    { href: '/resident/profile', label: 'My Profile' },
    { href: '/resident/complaints', label: 'Complaints' },
    { href: '/resident/maintenance', label: 'Maintenance' },
    { href: '/resident/visitors', label: 'Visitors' },
    { href: '/resident/polls', label: 'Polls' },
    { href: '/resident/forum', label: 'Forum' },
    { href: '/resident/payment-plans', label: 'Payment Plans' },
    { href: '/resident/parking', label: 'Parking' },
    { href: '/resident/amenities', label: 'Amenities' },
    { href: '/resident/payments', label: 'Payments' },
    { href: '/resident/announcements', label: 'Announcements' },
    { href: '/resident/documents', label: 'Documents' },
    { href: '/resident/settings', label: 'Security' },
  ],
  MANAGER: [
    { href: '/overview', label: 'Overview' },
    { href: '/complaints', label: 'Complaints' },
    { href: '/maintenance', label: 'Maintenance' },
    { href: '/visitors', label: 'Visitors' },
    { href: '/polls', label: 'Polls' },
    { href: '/forum', label: 'Forum' },
    { href: '/payment-plans', label: 'Payment Plans' },
    { href: '/parking', label: 'Parking' },
    { href: '/members', label: 'Members' },
    { href: '/invites', label: 'Invitations' },
    { href: '/amenities', label: 'Amenities' },
    { href: '/announcements', label: 'Announcements' },
    { href: '/documents', label: 'Documents' },
    { href: '/audit', label: 'Audit Logs' },
    { href: '/settings', label: 'Security' },
    { href: '/templates', label: 'Email Templates' },
    { href: '/webhooks', label: 'Webhooks' },
  ],
  ADMIN: [
    { href: '/overview', label: 'Overview' },
    { href: '/complaints', label: 'Complaints' },
    { href: '/maintenance', label: 'Maintenance' },
    { href: '/visitors', label: 'Visitors' },
    { href: '/polls', label: 'Polls' },
    { href: '/forum', label: 'Forum' },
    { href: '/payment-plans', label: 'Payment Plans' },
    { href: '/parking', label: 'Parking' },
    { href: '/members', label: 'Members' },
    { href: '/invites', label: 'Invitations' },
    { href: '/amenities', label: 'Amenities' },
    { href: '/announcements', label: 'Announcements' },
    { href: '/documents', label: 'Documents' },
    { href: '/audit', label: 'Audit Logs' },
    { href: '/settings', label: 'Security' },
    { href: '/templates', label: 'Email Templates' },
    { href: '/webhooks', label: 'Webhooks' },
  ],
  SUPER_ADMIN: [
    { href: '/tenants', label: 'Tenants' },
    { href: '/subscription', label: 'Subscriptions' },
    { href: '/analytics', label: 'Analytics' },
    { href: '/features', label: 'Features' },
    { href: '/usage', label: 'Usage' },
    { href: '/branding', label: 'Branding' },
    { href: '/settings', label: 'Security' },
  ],
};

const NavLinks = ({ onNavigate }: { onNavigate?: () => void }) => {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const links = useMemo(() => linksByRole[user?.role || 'RESIDENT'] || [], [user?.role]);

  return (
    <nav className="flex-1 space-y-1 overflow-y-auto py-2">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          onClick={onNavigate}
          className={cn(
            'flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
            pathname === link.href
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
};

export const Sidebar = () => {
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* ignore */
    }
    clearAuth();
    router.push('/login');
  };

  return (
    <>
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-white px-4 lg:hidden">
        <div className="flex items-center gap-2">
          <Sheet>
            <SheetTrigger className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-transparent bg-background p-0 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-10 sm:w-10">
              <Menu className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <div className="flex h-full flex-col">
                <div className="border-b p-4">
                  <h2 className="text-lg font-semibold">{user?.tenant?.name || 'SocietyOS'}</h2>
                </div>
                <NavLinks onNavigate={() => {}} />
                <div className="border-t p-4">
                  <Button
                    variant="outline"
                    className="w-full justify-start gap-2"
                    onClick={handleLogout}
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
          <h1 className="text-xl font-bold">SocietyOS</h1>
        </div>
        <NotificationBell />
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 flex-col border-r bg-white lg:flex">
        <div className="border-b p-4">
          <p className="text-xs uppercase text-muted-foreground">Society</p>
          <h2 className="text-lg font-semibold">{user?.tenant?.name || 'SocietyOS'}</h2>
        </div>
        <NavLinks />
        <div className="border-t p-4">
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>
    </>
  );
};
