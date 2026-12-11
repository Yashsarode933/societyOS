'use client';

import { useQuery } from '@tanstack/react-query';
import type { AnnouncementDto } from '@societyos/types';
import { AnnouncementCard } from '@/components/AnnouncementCard';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';

export default function ResidentAnnouncementsPage() {
  const announcements = useQuery({
    queryKey: ['resident-announcements'],
    queryFn: async () =>
      (await api.get('/announcements?onlyActive=true&limit=50')).data
        .data as AnnouncementDto[],
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Announcements</h1>
      </div>

      {announcements.isLoading && (
        <div className="grid gap-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {announcements.isError && (
        <p className="text-sm text-destructive">Could not load announcements. Try refreshing.</p>
      )}

      {!announcements.isLoading &&
        !announcements.isError &&
        (announcements.data || []).length === 0 && (
          <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            No announcements available.
          </div>
        )}

      <div className="grid gap-3">
        {(announcements.data || []).map((announcement) => (
          <AnnouncementCard key={announcement.id} a={announcement} />
        ))}
      </div>
    </div>
  );
}
