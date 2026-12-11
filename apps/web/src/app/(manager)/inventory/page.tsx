'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Package, Pencil, Trash2, X, BarChart3 } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import api from '@/lib/api';

type InventoryItem = {
  id: string;
  name: string;
  description?: string | null;
  quantity: number;
  unit: string;
  status: 'GOOD' | 'FAIR' | 'POOR' | 'MAINTENANCE' | 'LOST';
  location?: string | null;
  purchaseDate?: string | null;
  warrantyExpiry?: string | null;
  nextMaintenance?: string | null;
  notes?: string | null;
  amenityId?: string | null;
  amenity?: { id: string; name: string } | null;
};

type Amenity = {
  id: string;
  name: string;
};

const emptyForm = {
  name: '',
  description: '',
  quantity: '1',
  unit: 'pcs',
  status: 'GOOD' as const,
  location: '',
  notes: '',
};

export default function ManagerInventoryPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: amenities } = useQuery({
    queryKey: ['amenities-for-inventory'],
    queryFn: async () =>
      (await api.get('/amenities?includeInactive=true')).data.data as Amenity[],
  });

  const inventory = useQuery({
    queryKey: ['manager-inventory', statusFilter],
    queryFn: async () =>
      (
        await api.get(`/inventory?status=${statusFilter !== 'all' ? statusFilter : ''}`)
      ).data.data as InventoryItem[],
  });

  const stats = useQuery({
    queryKey: ['inventory-stats'],
    queryFn: async () => (await api.get('/inventory/stats')).data.data as any,
  });

  const selectedItem = useMemo(
    () => inventory.data?.find((item) => item.id === editingId),
    [inventory.data, editingId]
  );

  const create = useMutation({
    mutationFn: async () =>
      (
        await api.post('/inventory', {
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          quantity: Number(form.quantity) || 1,
          unit: form.unit,
          status: form.status,
          location: form.location.trim() || undefined,
          notes: form.notes.trim() || undefined,
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Inventory item created');
      setForm(emptyForm);
      queryClient.invalidateQueries({ queryKey: ['manager-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-stats'] });
    },
    onError: () => toast.error('Could not create inventory item'),
  });

  const update = useMutation({
    mutationFn: async () =>
      (
        await api.patch(`/inventory/${editingId}`, {
          name: editForm.name.trim(),
          description: editForm.description.trim() || undefined,
          quantity: Number(editForm.quantity) || 1,
          unit: editForm.unit,
          status: editForm.status,
          location: editForm.location.trim() || undefined,
          notes: editForm.notes.trim() || undefined,
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Inventory item updated');
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ['manager-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-stats'] });
    },
    onError: () => toast.error('Could not update inventory item'),
  });

  const deleteItem = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/inventory/${id}`);
    },
    onSuccess: () => {
      toast.success('Inventory item deleted');
      queryClient.invalidateQueries({ queryKey: ['manager-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-stats'] });
    },
    onError: () => toast.error('Could not delete inventory item'),
  });

  const startEdit = (item: InventoryItem) => {
    setEditingId(item.id);
    setEditForm({
      name: item.name,
      description: item.description || '',
      quantity: String(item.quantity),
      unit: item.unit,
      status: item.status as any,
      location: item.location || '',
      notes: item.notes || '',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'GOOD':
        return 'default';
      case 'FAIR':
        return 'secondary';
      case 'POOR':
        return 'outline';
      case 'MAINTENANCE':
        return 'outline';
      case 'LOST':
        return 'destructive';
      default:
        return 'default';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Facility Inventory</h1>
          <p className="text-sm text-muted-foreground">
            Track and manage assets for society amenities and facilities.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <BarChart3 className="h-4 w-4" />
          <span>Total: {stats.data?.total ?? 0} items</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value || 'all')}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="GOOD">Good</SelectItem>
            <SelectItem value="FAIR">Fair</SelectItem>
            <SelectItem value="POOR">Poor</SelectItem>
            <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
            <SelectItem value="LOST">Lost</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-3 rounded-lg border p-4">
        <h2 className="font-medium">Add Inventory Item</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <Input
            placeholder="Name"
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
          />
          <Input
            placeholder="Quantity"
            type="number"
            value={form.quantity}
            onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}
          />
          <Input
            placeholder="Unit (e.g., pcs, set)"
            value={form.unit}
            onChange={(event) => setForm((current) => ({ ...current, unit: event.target.value }))}
          />
          <Input
            placeholder="Location"
            value={form.location}
            onChange={(event) =>
              setForm((current) => ({ ...current, location: event.target.value }))
            }
          />
        </div>
        <Textarea
          placeholder="Description"
          value={form.description}
          onChange={(event) =>
            setForm((current) => ({ ...current, description: event.target.value }))
          }
        />
        <Textarea
          placeholder="Notes"
          value={form.notes}
          onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
        />
        <Button
          disabled={!form.name.trim() || create.isPending}
          onClick={() => create.mutate()}
        >
          <Package className="h-4 w-4 mr-2" />
          Add Inventory Item
        </Button>
      </div>

      {inventory.isLoading && <Skeleton className="h-40 w-full" />}
      {inventory.isError && (
        <p className="text-sm text-destructive">Could not load inventory items.</p>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Location</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(inventory.data || []).map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                <div>
                  <p className="font-medium">{item.name}</p>
                  {item.description && (
                    <p className="text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  )}
                </div>
              </TableCell>
              <TableCell>
                {item.quantity} {item.unit}
              </TableCell>
              <TableCell>
                <Badge variant={getStatusColor(item.status) as any}>
                  {item.status}
                </Badge>
              </TableCell>
              <TableCell>{item.location || '-'}</TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => startEdit(item)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={deleteItem.isPending}
                    onClick={() => deleteItem.mutate(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {editingId && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg space-y-4 rounded-lg bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Edit Inventory Item</h2>
              <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <Input
              value={editForm.name}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, name: event.target.value }))
              }
            />
            <Textarea
              value={editForm.description}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, description: event.target.value }))
              }
            />
            <div className="grid gap-3 md:grid-cols-3">
              <Input
                type="number"
                value={editForm.quantity}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, quantity: event.target.value }))
                }
              />
              <Input
                value={editForm.unit}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, unit: event.target.value }))
                }
              />
              <Select
                value={editForm.status}
                onValueChange={(value) =>
                  setEditForm((current) => ({ ...current, status: value as any }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GOOD">Good</SelectItem>
                  <SelectItem value="FAIR">Fair</SelectItem>
                  <SelectItem value="POOR">Poor</SelectItem>
                  <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                  <SelectItem value="LOST">Lost</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Input
              value={editForm.location}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, location: event.target.value }))
              }
              placeholder="Location"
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