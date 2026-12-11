'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Plus } from 'lucide-react';
import { toast } from 'sonner';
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

type Booking = {
  id: string;
  amenityId: string;
  amenity?: { id: string; name: string };
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  user?: { id: string; firstName?: string; lastName?: string; flatNumber?: string };
};

export default function ManagerBookingsCalendarPage() {
  const queryClient = useQueryClient();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');

  const amenities = useQuery({
    queryKey: ['manager-amenities'],
    queryFn: async () =>
      (await api.get('/amenities?includeInactive=true')).data.data as Amenity[],
  });

  const bookings = useQuery({
    queryKey: ['manager-bookings'],
    queryFn: async () =>
      (await api.get('/amenities/bookings')).data.data as Booking[],
  });

  const cancelBooking = useMutation({
    mutationFn: async (bookingId: string) => {
      await api.patch(`/amenities/bookings/${bookingId}/cancel`);
    },
    onSuccess: () => {
      toast.success('Booking cancelled');
      queryClient.invalidateQueries({ queryKey: ['manager-bookings'] });
    },
    onError: () => toast.error('Could not cancel booking'),
  });

  // Get bookings for current month
  const monthBookings = useMemo(() => {
    if (!bookings.data) return [];
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    return bookings.data.filter((b) => {
      const bookingDate = new Date(b.date);
      return bookingDate.getFullYear() === year && bookingDate.getMonth() === month;
    });
  }, [bookings.data, currentMonth]);

  // Generate calendar days
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];

    // Fill from previous month
    const prevMonthDays = firstDay.getDay();
    for (let i = prevMonthDays - 1; i >= 0; i--) {
      const date = new Date(year, month, -i);
      days.push({ date, isCurrentMonth: false });
    }

    // Fill current month
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }

    // Fill next month
    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
      const date = new Date(year, month + 1, i);
      days.push({ date, isCurrentMonth: false });
    }

    return days;
  }, [currentMonth]);

  // Group bookings by date
  const bookingsByDate = useMemo(() => {
    const map: Record<string, Booking[]> = {};
    monthBookings.forEach((booking) => {
      const dateStr = booking.date;
      if (!map[dateStr]) map[dateStr] = [];
      map[dateStr].push(booking);
    });
    return map;
  }, [monthBookings]);

  const goToPrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Amenity Bookings</h1>
        <p className="text-sm text-muted-foreground">
          View and manage facility bookings in calendar or list view.
        </p>
      </div>

      <div className="flex gap-2">
        <Button
          variant={viewMode === 'calendar' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setViewMode('calendar')}
        >
          <CalendarIcon className="h-4 w-4 mr-2" />
          Calendar
        </Button>
        <Button
          variant={viewMode === 'list' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setViewMode('list')}
        >
          List
        </Button>
      </div>

      {viewMode === 'calendar' && (
        <>
          <div className="flex items-center justify-between">
            <Button variant="outline" size="sm" onClick={goToPrevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <h2 className="text-lg font-medium">
              {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
            </h2>
            <Button variant="outline" size="sm" onClick={goToNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="rounded-lg border">
            <div className="grid grid-cols-7 gap-px bg-muted">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="bg-background p-2 text-center text-sm font-medium">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-px">
              {calendarDays.map((day, index) => {
                const dateStr = day.date.toISOString().split('T')[0];
                const dayBookings = bookingsByDate[dateStr] || [];
                const isToday = day.date.toDateString() === new Date().toDateString();

                return (
                  <div
                    key={index}
                    className={`min-h-24 border p-1 ${
                      !day.isCurrentMonth ? 'bg-muted/30' : ''
                    } ${isToday ? 'border-primary' : ''}`}
                  >
                    <div className="text-xs font-medium">{day.date.getDate()}</div>
                    <div className="mt-1 space-y-1">
                      {dayBookings.slice(0, 2).map((booking) => (
                        <div
                          key={booking.id}
                          className="truncate rounded bg-blue-100 px-1 text-xs"
                          title={`${booking.amenity?.name} (${booking.startTime}-${booking.endTime})`}
                        >
                          {booking.amenity?.name?.substring(0, 12)}
                        </div>
                      ))}
                      {dayBookings.length > 2 && (
                        <div className="text-xs text-muted-foreground">
                          +{dayBookings.length - 2} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {viewMode === 'list' && (
        <>
          {bookings.isLoading && <Skeleton className="h-96 w-full" />}
          {bookings.isError && <p className="text-sm text-destructive">Could not load bookings.</p>}

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Amenity</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(bookings.data || []).map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell>{new Date(booking.date).toLocaleDateString()}</TableCell>
                  <TableCell>
                    {booking.startTime} - {booking.endTime}
                  </TableCell>
                  <TableCell>{booking.amenity?.name}</TableCell>
                  <TableCell>
                    {booking.user?.firstName} {booking.user?.lastName}{' '}
                    {booking.user?.flatNumber && `(${booking.user.flatNumber})`}
                  </TableCell>
                  <TableCell>
                    <Badge variant={booking.status === 'CONFIRMED' || booking.status === 'PENDING' ? 'default' : 'secondary'}>
                      {booking.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {(booking.status === 'CONFIRMED' || booking.status === 'PENDING') && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => cancelBooking.mutate(booking.id)}
                        disabled={cancelBooking.isPending}
                      >
                        Cancel
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </div>
  );
}
