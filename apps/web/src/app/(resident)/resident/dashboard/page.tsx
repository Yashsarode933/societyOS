'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { buttonVariants } from '@/components/ui/button';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';

export default function ResidentDashboardPage() {
  const { user } = useAuthStore();

  const stats = useQuery({
    queryKey: ['resident-stats'],
    queryFn: async () => (await api.get('/societies/stats')).data.data,
  });

  const recentComplaints = useQuery({
    queryKey: ['resident-complaints-preview'],
    queryFn: async () => {
      const { data } = await api.get('/complaints?limit=3');
      return data.data as Array<{ id: string; title: string; status: string }>;
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">
          Welcome{user?.firstName ? `, ${user.firstName}` : ''}
        </h1>
        <p className="text-sm text-muted-foreground">
          {user?.flatNumber ? `Flat ${user.flatNumber}` : 'Resident dashboard'} -{' '}
          {user?.tenant?.name || 'Your society'}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {stats.isLoading ? (
          <>
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Open complaints
                </CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                {stats.data?.openComplaints ?? 0}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Pending payments
                </CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                {stats.data?.pendingPayments ?? 0}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Upcoming bookings
                </CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                {stats.data?.upcomingBookings ?? 0}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/resident/complaints" className={cn(buttonVariants())}>
          Raise complaint
        </Link>
        <Link href="/resident/amenities" className={cn(buttonVariants({ variant: 'outline' }))}>
          Book amenity
        </Link>
        <Link href="/resident/payments" className={cn(buttonVariants({ variant: 'outline' }))}>
          View payments
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent complaints</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {recentComplaints.isLoading && <Skeleton className="h-8 w-full" />}
          {!recentComplaints.isLoading && (recentComplaints.data || []).length === 0 && (
            <p className="text-muted-foreground">No complaints yet.</p>
          )}
          {(recentComplaints.data || []).map((c) => (
            <div key={c.id} className="flex justify-between border-b py-2 last:border-0">
              <span>{c.title}</span>
              <span className="text-muted-foreground">{c.status}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
