'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Shield, Pencil, Trash2, X, CheckCircle, Clock, Calendar as CalendarIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import api from '@/lib/api';

type Patrol = {
  id: string;
  guardId: string;
  date: string;
  shift: 'DAY' | 'NIGHT' | 'WEEKEND';
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'MISSED';
  checkInAt?: string | null;
  checkOutAt?: string | null;
  notes?: string | null;
  route?: string | null;
  guard: {
    id: string;
    firstName: string;
    lastName: string;
  };
};

type Guard = {
  id: string;
  firstName: string;
  lastName: string;
};

type PatrolForm = {
  guardId: string;
  date: string;
  shift: 'DAY' | 'NIGHT' | 'WEEKEND';
  route: string;
  notes: string;
};

type PatrolEditForm = PatrolForm & {
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'MISSED';
  checkInAt: string;
  checkOutAt: string;
};

const emptyForm: PatrolForm = {
  guardId: '',
  date: '',
  shift: 'DAY',
  route: '',
  notes: '',
};

const emptyEditForm: PatrolEditForm = {
  ...emptyForm,
  status: 'SCHEDULED',
  checkInAt: '',
  checkOutAt: '',
};

export default function ManagerSecurityPatrolPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(emptyEditForm);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: guards } = useQuery({
    queryKey: ['guards-for-patrol'],
    queryFn: async () =>
      (await api.get('/users')).data.data as Guard[],
  });

  const patrols = useQuery({
    queryKey: ['manager-patrols', statusFilter],
    queryFn: async () =>
      (
        await api.get(`/security-patrol?status=${statusFilter !== 'all' ? statusFilter : ''}`)
      ).data.data as Patrol[],
  });

  const stats = useQuery({
    queryKey: ['patrol-stats'],
    queryFn: async () => (await api.get('/security-patrol/stats')).data.data as any,
  });

  const create = useMutation({
    mutationFn: async () =>
      (
        await api.post('/security-patrol', {
          guardId: form.guardId,
          date: form.date,
          shift: form.shift,
          route: form.route || undefined,
          notes: form.notes || undefined,
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Patrol created');
      setForm(emptyForm);
      queryClient.invalidateQueries({ queryKey: ['manager-patrols'] });
      queryClient.invalidateQueries({ queryKey: ['patrol-stats'] });
    },
    onError: () => toast.error('Could not create patrol'),
  });

  const update = useMutation({
    mutationFn: async () =>
      (
        await api.patch(`/security-patrol/${editingId}`, {
          status: editForm.status,
          checkInAt: editForm.checkInAt,
          checkOutAt: editForm.checkOutAt,
          notes: editForm.notes || undefined,
          route: editForm.route || undefined,
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Patrol updated');
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ['manager-patrols'] });
      queryClient.invalidateQueries({ queryKey: ['patrol-stats'] });
    },
    onError: () => toast.error('Could not update patrol'),
  });

  const deletePatrol = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/security-patrol/${id}`);
    },
    onSuccess: () => {
      toast.success('Patrol deleted');
      queryClient.invalidateQueries({ queryKey: ['manager-patrols'] });
      queryClient.invalidateQueries({ queryKey: ['patrol-stats'] });
    },
    onError: () => toast.error('Could not delete patrol'),
  });

  const startEdit = (patrol: Patrol) => {
    setEditingId(patrol.id);
    const editFormData: PatrolEditForm = {
      guardId: patrol.guardId,
      date: patrol.date.split('T')[0],
      shift: patrol.shift,
      route: patrol.route || '',
      notes: patrol.notes || '',
      status: patrol.status,
      checkInAt: patrol.checkInAt || '',
      checkOutAt: patrol.checkOutAt || '',
    };
    setEditForm(editFormData);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SCHEDULED':
        return 'default';
      case 'IN_PROGRESS':
        return 'outline';
      case 'COMPLETED':
        return 'secondary';
      case 'MISSED':
        return 'destructive';
      default:
        return 'default';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Security Patrol</h1>
          <p className="text-sm text-muted-foreground">
            Track and manage security guard patrol schedules and check-ins.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Shield className="h-4 w-4" />
          <span>Total: {stats.data?.total ?? 0} patrols</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value || 'all')}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="SCHEDULED">Scheduled</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="MISSED">Missed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-3 rounded-lg border p-4">
        <h2 className="font-medium">Schedule Patrol</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <Select
            value={form.guardId}
            onValueChange={(value) => setForm((current) => ({ ...current, guardId: value ?? '' }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select Guard" />
            </SelectTrigger>
            <SelectContent>
              {(guards || []).map((guard) => (
                <SelectItem key={guard.id} value={guard.id}>
                  {guard.firstName} {guard.lastName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={form.date}
            onChange={(event) =>
              setForm((current) => ({ ...current, date: event.target.value }))
            }
          />
          <Select
            value={form.shift}
            onValueChange={(value) =>
              setForm((current) => ({ ...current, shift: value as any }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="DAY">Day Shift</SelectItem>
              <SelectItem value="NIGHT">Night Shift</SelectItem>
              <SelectItem value="WEEKEND">Weekend Shift</SelectItem>
            </SelectContent>
          </Select>
          <Input
            placeholder="Route/Area to patrol"
            value={form.route}
            onChange={(event) =>
              setForm((current) => ({ ...current, route: event.target.value }))
            }
          />
        </div>
        <Textarea
          placeholder="Notes"
          value={form.notes}
          onChange={(event) =>
            setForm((current) => ({ ...current, notes: event.target.value }))
          }
        />
        <Button
          disabled={!form.guardId || !form.date || create.isPending}
          onClick={() => create.mutate()}
        >
          <Shield className="h-4 w-4 mr-2" />
          Schedule Patrol
        </Button>
      </div>

      {patrols.isLoading && <Skeleton className="h-40 w-full" />}
      {patrols.isError && (
        <p className="text-sm text-destructive">Could not load patrols.</p>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Guard</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Shift</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Check-in</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(patrols.data || []).map((patrol) => (
            <TableRow key={patrol.id}>
              <TableCell>
                <div>
                  <p className="font-medium">
                    {patrol.guard.firstName} {patrol.guard.lastName}
                  </p>
                </div>
              </TableCell>
              <TableCell>{new Date(patrol.date).toLocaleDateString()}</TableCell>
              <TableCell>{patrol.shift}</TableCell>
              <TableCell>
                <Badge variant={getStatusColor(patrol.status) as any}>
                  {patrol.status}
                </Badge>
              </TableCell>
              <TableCell>
                {patrol.checkInAt ? new Date(patrol.checkInAt).toLocaleTimeString() : '-'}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => startEdit(patrol)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={deletePatrol.isPending}
                    onClick={() => deletePatrol.mutate(patrol.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {editingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg space-y-4 rounded-lg bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Update Patrol</h2>
              <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <Select
              value={editForm.status}
              onValueChange={(value) =>
                setEditForm((current) => ({ ...current, status: (value || 'SCHEDULED') as any }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="MISSED">Missed</SelectItem>
              </SelectContent>
            </Select>
            <Input
              type="time"
              value={editForm.checkInAt?.split('T')[1]?.substring(0, 5) || ''}
              onChange={(event) =>
                setEditForm((current) => ({
                  ...current,
                  checkInAt: `1970-01-01T${event.target.value}`,
                }))
              }
              placeholder="Check-in time"
            />
            <Input
              type="time"
              value={editForm.checkOutAt?.split('T')[1]?.substring(0, 5) || ''}
              onChange={(event) =>
                setEditForm((current) => ({
                  ...current,
                  checkOutAt: `1970-01-01T${event.target.value}`,
                }))
              }
              placeholder="Check-out time"
            />
            <Input
              value={editForm.route}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, route: event.target.value }))
              }
              placeholder="Route/Area"
            />
            <Textarea
              value={editForm.notes}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, notes: event.target.value }))
              }
              placeholder="Notes"
            />
            <Button disabled={update.isPending} onClick={() => update.mutate()}>
              Save Changes
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}