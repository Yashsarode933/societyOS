'use client';

import { useQuery } from '@tanstack/react-query';
import { ComplaintCard } from '@/components/complaints/ComplaintCard';
import { CreateComplaintDialog } from '@/components/complaints/CreateComplaintDialog';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';

export default function ResidentComplaintsPage() {
  const complaints = useQuery({
    queryKey: ['resident-complaints'],
    queryFn: async () => (await api.get('/complaints?limit=50')).data.data,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">My Complaints</h1>
        <CreateComplaintDialog />
      </div>

      {complaints.isLoading && (
        <div className="grid gap-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {complaints.isError && (
        <p className="text-sm text-destructive">Could not load complaints. Try refreshing.</p>
      )}

      {!complaints.isLoading && !complaints.isError && (complaints.data || []).length === 0 && (
        <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          <p className="mb-2">You have not raised any complaints yet.</p>
          <p className="text-sm">Click &quot;New complaint&quot; above to report an issue.</p>
        </div>
      )}

      <div className="grid gap-3">
        {(complaints.data || []).map((c: {
          id: string;
          title: string;
          category: string;
          status: string;
          description?: string;
          createdAt: string;
          _count?: { comments: number };
        }) => (
          <ComplaintCard key={c.id} complaint={c} />
        ))}
      </div>
    </div>
  );
}
