'use client';

import React from 'react';
import type { AnnouncementDto } from '@societyos/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

export const AnnouncementCard = ({ a }: { a: AnnouncementDto }) => {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{a.title}</CardTitle>
            <CardDescription className="text-sm">{new Date(a.createdAt).toLocaleString()}</CardDescription>
          </div>
          {a.isPinned && <span className="rounded bg-accent px-2 py-1 text-xs">Pinned</span>}
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{a.content}</p>
        {a.expiresAt && (
          <p className="mt-2 text-xs text-muted-foreground">Expires: {new Date(a.expiresAt).toLocaleDateString()}</p>
        )}
      </CardContent>
    </Card>
  );
};
