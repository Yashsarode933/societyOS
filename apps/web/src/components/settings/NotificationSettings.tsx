'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, MessageSquare, Smartphone, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import api from '@/lib/api';

type NotificationPrefs = {
  id: string;
  userId: string;
  complaintUpdates: boolean;
  paymentReminders: boolean;
  announcements: boolean;
  bookingUpdates: boolean;
  visitorNotifications: boolean;
  smsEnabled: boolean;
  whatsappEnabled: boolean;
};

export const NotificationSettings = () => {
  const queryClient = useQueryClient();

  const { data: prefs, isLoading } = useQuery<NotificationPrefs>({
    queryKey: ['notification-prefs'],
    queryFn: async () => {
      const { data } = await api.get('/settings/notifications');
      return data.data;
    },
  });

  const [localPrefs, setLocalPrefs] = useState<Partial<NotificationPrefs>>({});

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<NotificationPrefs>) => {
      const response = await api.patch('/settings/notifications', data);
      return response.data.data;
    },
    onSuccess: () => {
      toast.success('Notification preferences updated');
      queryClient.invalidateQueries({ queryKey: ['notification-prefs'] });
    },
    onError: () => toast.error('Failed to update preferences'),
  });

  const handleToggle = (key: keyof NotificationPrefs, value: boolean) => {
    setLocalPrefs((prev) => ({ ...prev, [key]: value }));
    updateMutation.mutate({ ...localPrefs, [key]: value });
  };

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Notification Settings</h1>
        <p className="text-sm text-muted-foreground">
          Choose how you want to be notified about important updates.
        </p>
      </div>

      {/* Email Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4" />
            Email Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="complaintUpdates">Complaint Updates</Label>
              <p className="text-xs text-muted-foreground">
                Get notified when your complaints are updated
              </p>
            </div>
            <Switch
              id="complaintUpdates"
              checked={localPrefs.complaintUpdates ?? prefs?.complaintUpdates ?? true}
              onCheckedChange={(checked) => handleToggle('complaintUpdates', checked)}
              disabled={updateMutation.isPending}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="paymentReminders">Payment Reminders</Label>
              <p className="text-xs text-muted-foreground">
                Get notified about upcoming and overdue payments
              </p>
            </div>
            <Switch
              id="paymentReminders"
              checked={localPrefs.paymentReminders ?? prefs?.paymentReminders ?? true}
              onCheckedChange={(checked) => handleToggle('paymentReminders', checked)}
              disabled={updateMutation.isPending}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="announcements">Announcements</Label>
              <p className="text-xs text-muted-foreground">
                Receive important society announcements
              </p>
            </div>
            <Switch
              id="announcements"
              checked={localPrefs.announcements ?? prefs?.announcements ?? true}
              onCheckedChange={(checked) => handleToggle('announcements', checked)}
              disabled={updateMutation.isPending}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="bookingUpdates">Booking Updates</Label>
              <p className="text-xs text-muted-foreground">
                Get notified about amenity booking status changes
              </p>
            </div>
            <Switch
              id="bookingUpdates"
              checked={localPrefs.bookingUpdates ?? prefs?.bookingUpdates ?? true}
              onCheckedChange={(checked) => handleToggle('bookingUpdates', checked)}
              disabled={updateMutation.isPending}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="visitorNotifications">Visitor Notifications</Label>
              <p className="text-xs text-muted-foreground">
                Get notified when you have a visitor
              </p>
            </div>
            <Switch
              id="visitorNotifications"
              checked={localPrefs.visitorNotifications ?? prefs?.visitorNotifications ?? true}
              onCheckedChange={(checked) => handleToggle('visitorNotifications', checked)}
              disabled={updateMutation.isPending}
            />
          </div>
        </CardContent>
      </Card>

      {/* SMS Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Smartphone className="h-4 w-4" />
            SMS Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="smsEnabled">Enable SMS Alerts</Label>
              <p className="text-xs text-muted-foreground">
                Receive critical notifications via SMS
              </p>
              <Badge variant="secondary" className="text-xs">PRO+ Required</Badge>
            </div>
            <Switch
              id="smsEnabled"
              checked={localPrefs.smsEnabled ?? prefs?.smsEnabled ?? false}
              onCheckedChange={(checked) => handleToggle('smsEnabled', checked)}
              disabled={updateMutation.isPending}
            />
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-4 w-4" />
            WhatsApp Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="whatsappEnabled">Enable WhatsApp Alerts</Label>
              <p className="text-xs text-muted-foreground">
                Receive notifications via WhatsApp
              </p>
              <Badge variant="secondary" className="text-xs">PRO+ Required</Badge>
            </div>
            <Switch
              id="whatsappEnabled"
              checked={localPrefs.whatsappEnabled ?? prefs?.whatsappEnabled ?? false}
              onCheckedChange={(checked) => handleToggle('whatsappEnabled', checked)}
              disabled={updateMutation.isPending}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};