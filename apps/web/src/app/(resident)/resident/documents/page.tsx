'use client';

import { useQuery } from '@tanstack/react-query';
import type { DocumentDto } from '@societyos/types';
import api from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';
import { DocumentCard } from '@/components/documents/DocumentCard';

export default function ResidentDocumentsPage() {
  const docs = useQuery({
    queryKey: ['resident-documents'],
    queryFn: async () => (await api.get('/documents?limit=50')).data.data as DocumentDto[],
  });

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Documents</h1>
        </div>

        {docs.isLoading && (
          <div className="grid gap-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}

        {docs.isError && <p className="text-sm text-destructive">Could not load documents. Try refreshing.</p>}

        {!docs.isLoading && !docs.isError && (docs.data || []).length === 0 && (
          <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            <p className="mb-2">No documents available.</p>
          </div>
        )}

        <div className="grid gap-3">
          {(docs.data || []).map((d) => (
            <DocumentCard key={d.id} doc={d} />
          ))}
        </div>
      </div>
    </div>
  );
}
