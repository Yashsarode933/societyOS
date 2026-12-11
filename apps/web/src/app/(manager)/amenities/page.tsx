'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2, X, Calendar as CalendarIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import api from '@/lib/api';

type Amenity = {
  id: string;
  name: string;
  description?: string | null;
  capacity: number;
  openTime: string;
  closeTime: string;
  pricePerHour: number;
  isActive: boolean;
};

const emptyForm = {
  name: '',
  description: '',
  capacity: '1',
  openTime: '06:00',
  closeTime: '22:00',
  pricePerHour: '0',
};

export default function ManagerAmenitiesPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [editActive, setEditActive] = useState(true);

  const amenities = useQuery({
    queryKey: ['manager-amenities'],
    queryFn: async () =>
      (await api.get('/amenities?includeInactive=true')).data.data as Amenity[],
  });

  const selectedAmenity = useMemo(
    () => amenities.data?.find((amenity) => amenity.id === editingId),
    [amenities.data, editingId]
  );

  const create = useMutation({
    mutationFn: async () =>
      (
        await api.post('/amenities', {
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          capacity: Number(form.capacity) || 1,
          openTime: form.openTime,
          closeTime: form.closeTime,
          pricePerHour: Number(form.pricePerHour) || 0,
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Amenity created');
      setForm(emptyForm);
      queryClient.invalidateQueries({ queryKey: ['manager-amenities'] });
      queryClient.invalidateQueries({ queryKey: ['amenities'] });
    },
    onError: () => toast.error('Could not create amenity'),
  });

  const update = useMutation({
    mutationFn: async () =>
      (
        await api.patch(`/amenities/${editingId}`, {
          name: editForm.name.trim(),
          description: editForm.description.trim() || undefined,
          capacity: Number(editForm.capacity) || 1,
          openTime: editForm.openTime,
          closeTime: editForm.closeTime,
          pricePerHour: Number(editForm.pricePerHour) || 0,
          isActive: editActive,
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Amenity updated');
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ['manager-amenities'] });
      queryClient.invalidateQueries({ queryKey: ['amenities'] });
    },
    onError: () => toast.error('Could not update amenity'),
  });

  const deactivate = useMutation({
    mutationFn: async (amenityId: string) => {
      await api.delete(`/amenities/${amenityId}`);
    },
    onSuccess: () => {
      toast.success('Amenity deactivated');
      queryClient.invalidateQueries({ queryKey: ['manager-amenities'] });
      queryClient.invalidateQueries({ queryKey: ['amenities'] });
    },
    onError: () => toast.error('Could not deactivate amenity'),
  });

  const startEdit = (amenity: Amenity) => {
    setEditingId(amenity.id);
    setEditForm({
      name: amenity.name,
      description: amenity.description || '',
      capacity: String(amenity.capacity),
      openTime: amenity.openTime,
      closeTime: amenity.closeTime,
      pricePerHour: String(amenity.pricePerHour),
    });
    setEditActive(amenity.isActive);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Amenity Management</h1>
          <p className="text-sm text-muted-foreground">Create, edit, and deactivate society amenities.</p>
        </div>
        <a href="/amenities/calendar">
          <Button variant="outline" size="sm">
            <CalendarIcon className="h-4 w-4 mr-2" />
            View Calendar
          </Button>
        </a>
      </div>

      <div className="grid gap-3 rounded-lg border p-4">
        <h2 className="font-medium">Add Amenity</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Input
            placeholder="Name"
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
          />
          <Input
            placeholder="Capacity"
            type="number"
            value={form.capacity}
            onChange={(event) => setForm((current) => ({ ...current, capacity: event.target.value }))}
          />
          <Input
            placeholder="Open time (HH:mm)"
            value={form.openTime}
            onChange={(event) => setForm((current) => ({ ...current, openTime: event.target.value }))}
          />
          <Input
            placeholder="Close time (HH:mm)"
            value={form.closeTime}
            onChange={(event) => setForm((current) => ({ ...current, closeTime: event.target.value }))}
          />
          <Input
            placeholder="Price per hour"
            type="number"
            value={form.pricePerHour}
            onChange={(event) =>
              setForm((current) => ({ ...current, pricePerHour: event.target.value }))
            }
          />
        </div>
        <Textarea
          placeholder="Description"
          value={form.description}
          onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
        />
        <Button disabled={!form.name.trim() || create.isPending} onClick={() => create.mutate()}>
          Create Amenity
        </Button>
      </div>

      {amenities.isLoading && <Skeleton className="h-40 w-full" />}
      {amenities.isError && <p className="text-sm text-destructive">Could not load amenities.</p>}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Hours</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(amenities.data || []).map((amenity) => (
            <TableRow key={amenity.id}>
              <TableCell>
                <div>
                  <p className="font-medium">{amenity.name}</p>
                  {amenity.description && (
                    <p className="text-xs text-muted-foreground">{amenity.description}</p>
                  )}
                </div>
              </TableCell>
              <TableCell>
                {amenity.openTime} - {amenity.closeTime}
              </TableCell>
              <TableCell>₹{amenity.pricePerHour}/hr</TableCell>
              <TableCell>
                <Badge variant={amenity.isActive ? 'default' : 'secondary'}>
                  {amenity.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={() => startEdit(amenity)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  {amenity.isActive && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={deactivate.isPending}
                      onClick={() => deactivate.mutate(amenity.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {editingId && selectedAmenity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg space-y-4 rounded-lg bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Edit Amenity</h2>
              <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <Input
              value={editForm.name}
              onChange={(event) => setEditForm((current) => ({ ...current, name: event.target.value }))}
            />
            <Textarea
              value={editForm.description}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, description: event.target.value }))
              }
            />
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                value={editForm.openTime}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, openTime: event.target.value }))
                }
              />
              <Input
                value={editForm.closeTime}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, closeTime: event.target.value }))
                }
              />
              <Input
                type="number"
                value={editForm.pricePerHour}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, pricePerHour: event.target.value }))
                }
              />
              <Input
                type="number"
                value={editForm.capacity}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, capacity: event.target.value }))
                }
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={editActive} onCheckedChange={(checked) => setEditActive(Boolean(checked))} />
              Active
            </label>
            <Button disabled={update.isPending} onClick={() => update.mutate()}>
              Save Changes
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
