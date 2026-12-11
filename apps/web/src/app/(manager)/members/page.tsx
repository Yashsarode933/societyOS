'use client';

import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

interface Member {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  flatNumber?: string;
  block?: string;
  phone?: string;
  isEmailVerified: boolean;
}

export default function ManagerMembersPage() {
  const members = useQuery({
    queryKey: ['manager-members'],
    queryFn: async () => (await api.get('/societies/members')).data.data as Member[],
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Members</h1>
      <p className="text-sm text-muted-foreground">Active residents and staff in your society.</p>

      {members.isLoading && (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}

      {members.isError && (
        <p className="text-sm text-destructive">Could not load members. Try refreshing the page.</p>
      )}

      {!members.isLoading && !members.isError && (members.data || []).length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">No members found.</CardContent>
        </Card>
      )}

      {(members.data || []).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{members.data?.length} members</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Flat</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Verified</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.data?.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">
                      {m.firstName} {m.lastName}
                    </TableCell>
                    <TableCell>{m.email}</TableCell>
                    <TableCell>{m.flatNumber || '—'}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{m.role}</Badge>
                    </TableCell>
                    <TableCell>{m.isEmailVerified ? 'Yes' : 'No'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
