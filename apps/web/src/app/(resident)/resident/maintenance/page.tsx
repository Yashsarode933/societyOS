'use client';

import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import api from '@/lib/api';

type Maintenance = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
};

export default function ResidentMaintenancePage() {
  const maintenances = useQuery({
    queryKey: ['resident-maintenance'],
    queryFn: async () => {
      const result = await api.get('/maintenance');
      return (result.data.data || []) as Maintenance[];
    },
    retry: 1,
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'LOW':
        return 'secondary';
      case 'MEDIUM':
        return 'default';
      case 'HIGH':
        return 'outline';
      case 'URGENT':
        return 'destructive';
      default:
        return 'default';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN':
        return 'outline';
      case 'IN_PROGRESS':
        return 'default';
      case 'RESOLVED':
        return 'secondary';
      case 'CLOSED':
        return 'secondary';
      case 'REJECTED':
        return 'destructive';
      default:
        return 'default';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Maintenance Requests</h1>
        <p className="text-sm text-muted-foreground">
          Report and track maintenance issues in your society.
        </p>
      </div>

      {maintenances.isLoading && <Skeleton className="h-40 w-full" />}
      {maintenances.isError && (
        <p className="text-sm text-destructive">Could not load maintenance requests.</p>
      )}

      {!maintenances.isLoading && !maintenances.isError && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Reported On</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(maintenances.data || []).map((m) => (
              <TableRow key={m.id}>
                <TableCell>
                  <div>
                    <p className="font-medium">{m.title}</p>
                    <p className="text-xs text-muted-foreground truncate max-w-xs">
                      {m.description.substring(0, 50)}...
                    </p>
                  </div>
                </TableCell>
                <TableCell>{m.category.replace('_', ' ')}</TableCell>
                <TableCell>
                  <Badge variant={getPriorityColor(m.priority) as any}>
                    {m.priority}
                  </Badge>
                </TableCell>
                <TableCell>{new Date(m.createdAt).toLocaleDateString()}</TableCell>
                <TableCell>
                  <Badge variant={getStatusColor(m.status) as any}>
                    {m.status.replace('_', ' ')}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
