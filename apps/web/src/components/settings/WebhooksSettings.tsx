'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCw, Trash2, Clock, Check, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import api from '@/lib/api';

type WebhookEvent = 'COMPLAINT_CREATED' | 'COMPLAINT_UPDATED' | 'PAYMENT_COMPLETED' | 'PAYMENT_DUE' | 'BOOKING_CREATED' | 'BOOKING_CONFIRMED' | 'MEMBER_ADDED' | 'MEMBER_REMOVED' | 'ANNOUNCEMENT_PUBLISHED';

type Webhook = {
  id: string;
  url: string;
  events: WebhookEvent[];
  isActive: boolean;
  lastDelivery?: string | null;
  failureCount: number;
  createdAt: string;
};

type WebhookDelivery = {
  id: string;
  event: WebhookEvent;
  statusCode?: number | null;
  success: boolean;
  error?: string | null;
  deliveredAt: string;
  webhook: {
    id: string;
    url: string;
  };
};

const EVENT_LABELS: Record<WebhookEvent, string> = {
  COMPLAINT_CREATED: 'Complaint Created',
  COMPLAINT_UPDATED: 'Complaint Updated',
  PAYMENT_COMPLETED: 'Payment Completed',
  PAYMENT_DUE: 'Payment Due',
  BOOKING_CREATED: 'Booking Created',
  BOOKING_CONFIRMED: 'Booking Confirmed',
  MEMBER_ADDED: 'Member Added',
  MEMBER_REMOVED: 'Member Removed',
  ANNOUNCEMENT_PUBLISHED: 'Announcement Published',
};

export const WebhooksSettings = () => {
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isDeliveriesDialogOpen, setIsDeliveriesDialogOpen] = useState(false);
  const [newUrl, setNewUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<WebhookEvent[]>([]);

  const { data: webhooks, isLoading } = useQuery({
    queryKey: ['webhooks'],
    queryFn: async () => (await api.get('/webhooks')).data.data as Webhook[],
  });

  const { data: deliveries, isLoading: deliveriesLoading } = useQuery({
    queryKey: ['webhook-deliveries'],
    queryFn: async () => (await api.get('/webhooks/deliveries')).data.data as WebhookDelivery[],
    enabled: isDeliveriesDialogOpen,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/webhooks', { url: newUrl, events: selectedEvents });
    },
    onSuccess: () => {
      toast.success('Webhook created');
      setIsCreateDialogOpen(false);
      setNewUrl('');
      setSelectedEvents([]);
      queryClient.invalidateQueries({ queryKey: ['webhooks'] });
    },
    onError: () => toast.error('Failed to create webhook'),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      await api.patch(`/webhooks/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhooks'] });
    },
    onError: () => toast.error('Failed to update webhook'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/webhooks/${id}`);
    },
    onSuccess: () => {
      toast.success('Webhook deleted');
      queryClient.invalidateQueries({ queryKey: ['webhooks'] });
    },
    onError: () => toast.error('Failed to delete webhook'),
  });

  const handleEventToggle = (event: WebhookEvent) => {
    setSelectedEvents((prev) =>
      prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event]
    );
  };

  const handleCreate = () => {
    if (!newUrl.trim() || selectedEvents.length === 0) {
      toast.error('URL and at least one event are required');
      return;
    }
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Webhooks</h1>
        <p className="text-sm text-muted-foreground">
          Configure webhooks to receive real-time notifications for events in your society.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Webhook
          </Button>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Webhook</DialogTitle>
              <DialogDescription>
                Enter the URL where you want to receive webhook events.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="url">Webhook URL</Label>
                <Input
                  id="url"
                  placeholder="https://example.com/webhook"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Events to Subscribe</Label>
                <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto">
                  {Object.entries(EVENT_LABELS).map(([value, label]) => (
                    <label key={value} className="flex items-center gap-2 cursor-pointer">
                      <Switch
                        checked={selectedEvents.includes(value as WebhookEvent)}
                        onCheckedChange={() => handleEventToggle(value as WebhookEvent)}
                      />
                      <span className="text-sm">{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreate} disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create Webhook'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isDeliveriesDialogOpen} onOpenChange={setIsDeliveriesDialogOpen}>
          <Button variant="outline" onClick={() => setIsDeliveriesDialogOpen(true)}>
            <Clock className="h-4 w-4 mr-2" />
            View Deliveries
          </Button>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Webhook Deliveries</DialogTitle>
              <DialogDescription>
                Recent webhook delivery attempts and their status.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-4 max-h-96 overflow-y-auto">
              {deliveriesLoading && <Skeleton className="h-32 w-full" />}
              {deliveries?.length === 0 && (
                <p className="text-sm text-muted-foreground">No deliveries yet.</p>
              )}
              {deliveries?.map((delivery) => (
                <div key={delivery.id} className="flex items-center justify-between p-3 border-b">
                  <div>
                    <p className="font-medium">{EVENT_LABELS[delivery.event]}</p>
                    <p className="text-xs text-muted-foreground truncate max-w-md">
                      {delivery.webhook.url}
                    </p>
                  </div>
                  <Badge variant={delivery.success ? 'default' : 'destructive'}>
                    {delivery.success ? 'Success' : 'Failed'}
                  </Badge>
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {isLoading && <Skeleton className="h-24 w-full" />}
        {webhooks?.map((webhook) => (
          <Card key={webhook.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="font-medium truncate">{webhook.url}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {webhook.events.map((event) => (
                      <Badge key={event} variant="secondary" className="text-xs">
                        {EVENT_LABELS[event]}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                    <span>Created {new Date(webhook.createdAt).toLocaleDateString()}</span>
                    {webhook.lastDelivery && (
                      <span>Last delivery {new Date(webhook.lastDelivery).toLocaleDateString()}</span>
                    )}
                    {webhook.failureCount > 0 && (
                      <span className="text-destructive">Failed {webhook.failureCount} times</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={webhook.isActive}
                    onCheckedChange={(checked) =>
                      updateMutation.mutate({ id: webhook.id, isActive: checked })
                    }
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMutation.mutate(webhook.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
