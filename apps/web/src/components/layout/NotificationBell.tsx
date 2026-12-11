'use client';

import { Bell } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useNotificationStore } from '@/store/notification.store';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export const NotificationBell = () => {
  const queryClient = useQueryClient();
  const { notifications, unreadCount, setNotifications, markAllRead } = useNotificationStore();

  useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await api.get('/notifications?limit=10');
      const list = data.data ?? [];
      const unread = list.filter((n: { isRead: boolean }) => !n.isRead).length;
      setNotifications(list, unread);
      return list;
    },
  });

  const markAll = useMutation({
    mutationFn: async () => api.patch('/notifications/read-all'),
    onSuccess: async () => {
      markAllRead();
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-transparent bg-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-10 sm:w-10">
        <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-0 -top-0 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white sm:-right-0.5 sm:-top-0.5 sm:text-xs">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 sm:w-80">
        <DropdownMenuLabel className="flex items-center justify-between py-2">
          <span>Notifications</span>
          {notifications.length > 0 && (
            <Button
              variant="link"
              size="sm"
              className="h-auto px-0 text-xs"
              onClick={() => markAll.mutate()}
            >
              Mark all read
            </Button>
          )}
        </DropdownMenuLabel>
        {notifications.length === 0 ? (
          <div className="px-2 py-4 text-center text-sm text-muted-foreground">No notifications</div>
        ) : (
          notifications.map((n: { id: string; message: string; isRead: boolean; createdAt: string }) => (
            <DropdownMenuItem
              key={n.id}
              className={cn('flex flex-col items-start gap-1', !n.isRead && 'bg-muted/50')}
            >
              <span className="text-sm">{n.message}</span>
              <span className="text-xs text-muted-foreground">
                {new Date(n.createdAt).toLocaleDateString()}
              </span>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
