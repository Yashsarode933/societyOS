'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import api from '@/lib/api';
import {
  MIN_BOOKING_MINUTES,
  addMinutesToTime,
  bookingDurationHours,
  calculateBookingAmount,
  formatDurationLabel,
  parseTimeToMinutes,
} from '@/lib/bookingTime';

interface Amenity {
  id: string;
  name: string;
  openTime: string;
  closeTime: string;
  pricePerHour: number;
}

interface BookedSlot {
  startTime: string;
  endTime: string;
  status: string;
}

const DURATION_PRESETS_HOURS = [1, 2, 3, 4];

export function BookAmenityDialog({ amenity }: { amenity: Amenity }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [notes, setNotes] = useState('');

  const minEndTime = startTime ? addMinutesToTime(startTime, MIN_BOOKING_MINUTES) : '';

  const availability = useQuery({
    queryKey: ['amenity-availability', amenity.id, date],
    queryFn: async () => {
      const { data } = await api.get<{ data: BookedSlot[] }>(
        `/amenities/availability?amenityId=${amenity.id}&date=${date}`
      );
      return data.data;
    },
    enabled: open && Boolean(date),
  });

  const durationHours = useMemo(
    () => bookingDurationHours(startTime, endTime),
    [startTime, endTime]
  );

  const estimatedTotal = useMemo(
    () => calculateBookingAmount(amenity.pricePerHour, startTime, endTime),
    [amenity.pricePerHour, startTime, endTime]
  );

  const slotValid = useMemo(() => {
    if (!startTime || !endTime) return false;
    if (parseTimeToMinutes(endTime) <= parseTimeToMinutes(startTime)) return false;
    const durationHoursCheck = bookingDurationHours(startTime, endTime);
    if (durationHoursCheck < 1) return false;
    if (parseTimeToMinutes(startTime) < parseTimeToMinutes(amenity.openTime)) return false;
    if (parseTimeToMinutes(endTime) > parseTimeToMinutes(amenity.closeTime)) return false;
    return true;
  }, [startTime, endTime, amenity.openTime, amenity.closeTime]);

  const handleStartChange = (value: string) => {
    setStartTime(value);
    if (value) {
      const defaultEnd = addMinutesToTime(value, MIN_BOOKING_MINUTES);
      setEndTime(defaultEnd);
    } else {
      setEndTime('');
    }
  };

  const applyDurationPreset = (hours: number) => {
    if (!startTime) {
      toast.error('Select a start time first');
      return;
    }
    const newEnd = addMinutesToTime(startTime, hours * 60);
    if (parseTimeToMinutes(newEnd) > parseTimeToMinutes(amenity.closeTime)) {
      toast.error(`Booking cannot extend past ${amenity.closeTime}`);
      return;
    }
    setEndTime(newEnd);
  };

  const resetForm = () => {
    setDate('');
    setStartTime('');
    setEndTime('');
    setNotes('');
  };

  const book = useMutation({
    mutationFn: async () => {
      await api.post('/amenities/book', {
        amenityId: amenity.id,
        date,
        startTime,
        endTime,
        notes: notes || undefined,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['resident-bookings'] });
      await queryClient.invalidateQueries({ queryKey: ['amenities'] });
      toast.success('Booking request submitted');
      resetForm();
      setOpen(false);
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Booking failed. Check your time slot and try again.';
      toast.error(message);
    },
  });

  const today = new Date().toISOString().split('T')[0];

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) resetForm();
      }}
    >
      <DialogTrigger render={<Button size="sm" variant="outline" className="w-full" />}>
        <Calendar className="mr-2 h-4 w-4" />
        Book
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Book {amenity.name}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Open {amenity.openTime} – {amenity.closeTime} · ₹{amenity.pricePerHour}/hour (minimum 1
          hour)
        </p>

        <div className="space-y-3 py-2">
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="start">Start time</Label>
              <Input
                id="start"
                type="time"
                min={amenity.openTime}
                max={amenity.closeTime}
                value={startTime}
                onChange={(e) => handleStartChange(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end">End time</Label>
              <Input
                id="end"
                type="time"
                min={minEndTime || amenity.openTime}
                max={amenity.closeTime}
                value={endTime}
                disabled={!startTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          {startTime && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Quick duration (from start)</Label>
              <div className="flex flex-wrap gap-2">
                {DURATION_PRESETS_HOURS.map((h) => (
                  <Button
                    key={h}
                    type="button"
                    size="sm"
                    variant={Math.abs(durationHours - h) < 0.01 ? 'default' : 'outline'}
                    onClick={() => applyDurationPreset(h)}
                  >
                    {h}h
                  </Button>
                ))}
              </div>
            </div>
          )}

          {startTime && endTime && (
            <div className="rounded-md bg-muted/50 p-3 text-sm">
              <p>
                Duration: <span className="font-medium">{formatDurationLabel(durationHours)}</span>
              </p>
              <p>
                Estimated total:{' '}
                <span className="font-medium">₹{slotValid ? estimatedTotal : '—'}</span>
              </p>
              {durationHours > 0 && durationHours < 1 && (
                <p className="mt-1 text-destructive">Minimum booking is 1 hour.</p>
              )}
            </div>
          )}

          {date && (availability.data?.length ?? 0) > 0 && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="mb-1 font-medium">Already booked on this date:</p>
              <ul className="list-inside list-disc">
                {availability.data?.map((slot, i) => (
                  <li key={`${slot.startTime}-${i}`}>
                    {slot.startTime} – {slot.endTime} ({slot.status})
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Input
              id="notes"
              placeholder="Any special requests"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" type="button" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!date || !slotValid || book.isPending}
            onClick={() => book.mutate()}
          >
            {book.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              `Confirm · ₹${estimatedTotal}`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
