'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import api from '@/lib/api';

type ParkingSlot = {
  id: string;
  slotNumber: string;
  type: 'RESIDENT' | 'VISITOR' | 'HANDICAPPED' | 'TWO_WHEELER';
  isOccupied: boolean;
  vehicleNumber?: string;
  user?: { firstName: string; lastName: string } | null;
};

export default function ManagerParkingPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<{ slotNumber: string; type: string }>({
    slotNumber: '',
    type: 'RESIDENT',
  });

  const slots = useQuery({
    queryKey: ['manager-parking'],
    queryFn: async () => {
      const result = await api.get('/parking');
      return (result.data.data || []) as ParkingSlot[];
    },
    retry: 1,
  });

  const create = useMutation({
    mutationFn: async () =>
      (
        await api.post('/parking', {
          slotNumber: form.slotNumber.trim(),
          type: form.type,
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Slot created');
      setForm({ slotNumber: '', type: 'RESIDENT' });
      queryClient.invalidateQueries({ queryKey: ['manager-parking'] });
    },
    onError: () => toast.error('Could not create slot'),
  });

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'RESIDENT':
        return 'default';
      case 'VISITOR':
        return 'secondary';
      case 'HANDICAPPED':
        return 'outline';
      case 'TWO_WHEELER':
        return 'outline';
      default:
        return 'default';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Parking Management</h1>
        <p className="text-sm text-muted-foreground">
          Manage parking slots for residents and visitors.
        </p>
      </div>

      {/* Create Form */}
      <div className="grid gap-3 rounded-lg border p-4">
        <h2 className="font-medium">Add New Parking Slot</h2>
        <div className="flex gap-2">
          <Input
            placeholder="Slot Number (e.g., A1, B2)"
            value={form.slotNumber}
            onChange={(e) =>
              setForm((s) => ({ ...s, slotNumber: e.target.value }))
            }
          />
          <Select
            value={form.type}
            onValueChange={(v) => setForm((s) => ({ ...s, type: v || 'RESIDENT' }))}
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="RESIDENT">Resident</SelectItem>
              <SelectItem value="VISITOR">Visitor</SelectItem>
              <SelectItem value="HANDICAPPED">Handicapped</SelectItem>
              <SelectItem value="TWO_WHEELER">Two Wheeler</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          disabled={!form.slotNumber.trim() || create.isPending}
          onClick={() => create.mutate()}
        >
          Add Slot
        </Button>
      </div>

      {/* Slots Grid */}
      {slots.isLoading && <Skeleton className="h-40 w-full" />}
      {slots.isError && (
        <p className="text-sm text-destructive">Could not load slots.</p>
      )}

      {!slots.isLoading && !slots.isError && !slots.data?.length && (
        <p className="text-sm text-muted-foreground">No parking slots found.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {slots.data?.map((slot) => (
          <div
            key={slot.id}
            className={`rounded-lg border p-4 ${
              slot.isOccupied ? 'bg-muted' : 'bg-white'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-lg">{slot.slotNumber}</span>
              <Badge variant={getTypeColor(slot.type) as any}>{slot.type}</Badge>
            </div>
            <Badge variant={slot.isOccupied ? 'secondary' : 'default'}>
              {slot.isOccupied ? 'Occupied' : 'Available'}
            </Badge>
            {slot.vehicleNumber && (
              <p className="text-xs mt-2">{slot.vehicleNumber}</p>
            )}
            {slot.user && (
              <p className="text-xs mt-1">
                {slot.user.firstName} {slot.user.lastName}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}