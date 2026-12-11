'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookAmenityDialog } from '@/components/amenities/BookAmenityDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';
import { formatDurationLabel, bookingDurationHours } from '@/lib/bookingTime';
import { toast } from 'sonner';

interface Amenity {
  id: string;
  name: string;
  description?: string;
  openTime: string;
  closeTime: string;
  pricePerHour: number;
  capacity: number;
}

interface Booking {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  totalAmount: number;
  amenity: { name: string; pricePerHour?: number };
}

export default function ResidentAmenitiesPage() {
  const queryClient = useQueryClient();

  const amenities = useQuery({
    queryKey: ['amenities'],
    queryFn: async () => (await api.get('/amenities')).data.data as Amenity[],
  });

  const bookings = useQuery({
    queryKey: ['resident-bookings'],
    queryFn: async () => (await api.get('/amenities/bookings?limit=20')).data.data as Booking[],
  });

  const cancelBooking = useMutation({
    mutationFn: async (bookingId: string) => {
      await api.patch(`/amenities/bookings/${bookingId}/cancel`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['resident-bookings'] });
      await queryClient.invalidateQueries({ queryKey: ['amenities'] });
      toast.success('Booking cancelled');
    },
    onError: () => toast.error('Could not cancel booking'),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Amenities</h1>
        <p className="text-sm text-muted-foreground">
          Book society facilities in 1-hour minimum slots. Price is calculated per hour.
        </p>
      </div>

      {amenities.isLoading && (
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      )}

      {amenities.isError && (
        <p className="text-sm text-destructive">Could not load amenities. Try refreshing.</p>
      )}

      {!amenities.isLoading && !amenities.isError && (amenities.data || []).length === 0 && (
        <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          <p className="mb-2">No amenities are set up for your society yet.</p>
          <p className="text-sm">
            Run <code className="rounded bg-muted px-1">npx prisma db seed</code> in{' '}
            <code className="rounded bg-muted px-1">apps/api</code> for demo amenities.
          </p>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {(amenities.data || []).map((a) => (
          <Card key={a.id}>
            <CardHeader>
              <CardTitle>{a.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              {a.description && <p>{a.description}</p>}
              <p>
                {a.openTime} – {a.closeTime} · Capacity {a.capacity}
              </p>
              <p className="font-medium text-foreground">₹{a.pricePerHour} per hour</p>
            </CardContent>
            <CardFooter>
              <BookAmenityDialog amenity={a} />
            </CardFooter>
          </Card>
        ))}
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">My bookings</h2>
        {bookings.isLoading && <Skeleton className="h-16 w-full" />}
        {!bookings.isLoading && (bookings.data || []).length === 0 && (
          <p className="text-sm text-muted-foreground">No bookings yet.</p>
        )}
        <div className="grid gap-2">
          {(bookings.data || []).map((b) => {
            const hours = bookingDurationHours(b.startTime, b.endTime);
            const canCancel = b.status === 'PENDING' || b.status === 'CONFIRMED';
            return (
              <Card key={b.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
                  <div>
                    <p className="font-medium">{b.amenity.name}</p>
                    <p className="text-muted-foreground">
                      {new Date(b.date).toLocaleDateString()} · {b.startTime} – {b.endTime} (
                      {formatDurationLabel(hours)})
                    </p>
                    <p className="text-muted-foreground">Total: ₹{b.totalAmount}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{b.status}</Badge>
                    {canCancel && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={cancelBooking.isPending}
                        onClick={() => cancelBooking.mutate(b.id)}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
