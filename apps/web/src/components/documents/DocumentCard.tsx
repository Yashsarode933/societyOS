'use client';

import { Download } from 'lucide-react';
import React from 'react';
import type { DocumentDto } from '@societyos/types';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export const DocumentCard = ({ doc }: { doc: DocumentDto }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{doc.name}</CardTitle>
        <CardDescription>
          {doc.category || 'general'} - {new Date(doc.createdAt).toLocaleDateString()}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{doc.description}</p>
      </CardContent>
      <CardFooter>
        <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="ml-auto">
          <Button size="sm">
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
        </a>
      </CardFooter>
    </Card>
  );
};
