'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';

type ParkingSlot = {
  id: string;
  slotNumber: string;
  type: 'RESIDENT' | 'VISITOR' | 'HANDICAPPED' | 'TWO_WHEELER';
  isOccupied: boolean;
  vehicleNumber?: string;
  vehicleMake?: string;
  vehicleModel?: string;
};

export default function ResidentParkingPage() {
  const queryClient = useQueryClient();
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleMake, setVehicleMake] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');

  const slots = useQuery({
    queryKey: ['resident-parking'],
    queryFn: async () => {
      const result = await api.get('/parking');
      return (result.data.data || []) as ParkingSlot[];
    },
    retry: 1,
  });

  const assign = useMutation({
    mutationFn: async (slotId: string) => {
      await api.post('/parking/assign', {
        slotId,
        vehicleNumber,
        vehicleMake,
        vehicleModel,
      });
    },
    onSuccess: () => {
      toast.success('Slot assigned');
      queryClient.invalidateQueries({ queryKey: ['resident-parking'] });
    },
    onError: () => toast.error('Could not assign slot'),
  });

  const release = useMutation({
    mutationFn: async (slotId: string) => {
      await api.post('/parking/release', { slotId });
    },
    onSuccess: () => {
      toast.success('Slot released');
      queryClient.invalidateQueries({ queryKey: ['resident-parking'] });
    },
    onError: () => toast.error('Could not release slot'),
  });

  const availableSlots = slots.data?.filter((s) => !s.isOccupied) || [];
  const mySlot = slots.data?.find((s) => s.vehicleNumber && !s.isOccupied === false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Parking</h1>
        <p className="text-sm text-muted-foreground">
          View and manage your parking slot.
        </p>
      </div>

      {slots.isLoading && <Skeleton className="h-40 w-full" />}
      {slots.isError && (
        <p className="text-sm text-destructive">Could not load slots.</p>
      )}

      {/* My Slot */}
      {mySlot && (
        <Card>
          <CardHeader>
            <CardTitle>Your Parking Slot</CardTitle>
            <CardDescription>{mySlot.slotNumber}</CardDescription>
          </CardHeader>
          <CardContent>
            <p>Vehicle: {mySlot.vehicleNumber}</p>
            <p className="text-sm text-muted-foreground">
              {mySlot.vehicleMake} {mySlot.vehicleModel}
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => release.mutate(mySlot.id)}
              disabled={release.isPending}
            >
              Release Slot
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Assign Slot Form */}
      {!mySlot && availableSlots.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Assign Parking Slot</CardTitle>
            <CardDescription>
              Available slots: {availableSlots.length}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              placeholder="Vehicle Number"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value)}
            />
            <Input
              placeholder="Vehicle Make (optional)"
              value={vehicleMake}
              onChange={(e) => setVehicleMake(e.target.value)}
            />
            <Input
              placeholder="Vehicle Model (optional)"
              value={vehicleModel}
              onChange={(e) => setVehicleModel(e.target.value)}
            />
            <SelectSlot slots={availableSlots} onSelect={assign.mutate} loading={assign.isPending} />
          </CardContent>
        </Card>
      )}

      {/* Available Slots */}
      {availableSlots.length > 0 && (
        <div>
          <h2 className="text-lg font-medium mb-3">Available Slots</h2>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {availableSlots.map((slot) => (
              <div
                key={slot.id}
                className="rounded-lg border p-3 text-center"
              >
                <span className="font-bold text-lg">{slot.slotNumber}</span>
                <Badge
                  variant={slot.type === 'RESIDENT' ? 'default' : 'secondary'}
                  className="ml-2"
                >
                  {slot.type}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {!mySlot && availableSlots.length === 0 && !slots.isLoading && (
        <p className="text-sm text-muted-foreground">
          No available slots or you haven't been assigned one.
        </p>
      )}
    </div>
  );
}

function SelectSlot({
  slots,
  onSelect,
  loading,
}: {
  slots: ParkingSlot[];
  onSelect: (slotId: string) => void;
  loading: boolean;
}) {
  const [selected, setSelected] = useState<string>('');

  if (slots.length === 0) return null;

  return (
    <div className="flex gap-2">
      <select
        className="flex-1 rounded-md border px-3 py-2"
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
      >
        <option value="">Select a slot</option>
        {slots.map((s) => (
          <option key={s.id} value={s.id}>
            {s.slotNumber} - {s.type}
          </option>
        ))}
      </select>
      <Button
        disabled={!selected || loading}
        onClick={() => onSelect(selected)}
      >
        Assign
      </Button>
    </div>
  );
}