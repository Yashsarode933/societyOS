'use client';

import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

type Visitor = {
  id: string;
  name: string;
  phone?: string;
  purpose: string;
  vehicleNo?: string;
  status: string;
  checkInAt?: string;
  checkOutAt?: string;
  createdAt: string;
};

export default function ResidentVisitorsPage() {
  const visitors = useQuery({
    queryKey: ['resident-visitors'],
    queryFn: async () => {
      const result = await api.get('/visitors');
      return (result.data.data || []) as Visitor[];
    },
    retry: 1,
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'outline';
      case 'CHECKED_IN':
        return 'default';
      case 'CHECKED_OUT':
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
        <h1 className="text-2xl font-semibold">My Visitors</h1>
        <p className="text-sm text-muted-foreground">
          Track visitors expected and registered for your flat.
        </p>
      </div>

      {visitors.isLoading && <Skeleton className="h-40 w-full" />}
      {visitors.isError && (
        <p className="text-sm text-destructive">Could not load visitors.</p>
      )}

      {!visitors.isLoading && !visitors.isError && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Purpose</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Registered On</TableHead>
              <TableHead>Check-in Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(visitors.data || []).map((v) => (
              <TableRow key={v.id}>
                <TableCell>
                  <div>
                    <p className="font-medium">{v.name}</p>
                    {v.phone && <p className="text-xs text-muted-foreground">{v.phone}</p>}
                  </div>
                </TableCell>
                <TableCell>{v.purpose.replace('_', ' ')}</TableCell>
                <TableCell>
                  <Badge variant={getStatusColor(v.status) as any}>
                    {v.status.replace('_', ' ')}
                  </Badge>
                </TableCell>
                <TableCell>{new Date(v.createdAt).toLocaleDateString()}</TableCell>
                <TableCell>
                  {v.checkInAt ? new Date(v.checkInAt).toLocaleString() : 'Pending'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}