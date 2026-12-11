'use client';

import { useEffect } from 'react';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import { useAuthStore } from '@/store/auth.store';
import { useNotificationStore } from '@/store/notification.store';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export const useSocket = () => {
  const { user, isAuthenticated } = useAuthStore();
  const { addNotification } = useNotificationStore();
  const qc = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated || !user?.tenantId) return;

    const socket = connectSocket(user.tenantId);

    socket.on('notification:new', (notification) => {
      addNotification(notification);
      // Show toast for specific notification types
      if (notification.type === 'COMPLAINT_UPDATE') {
        toast.info(notification.title, { description: notification.message });
      } else if (notification.type === 'BOOKING_CONFIRMED') {
        toast.success(notification.title, { description: notification.message });
      } else if (notification.type === 'ANNOUNCEMENT') {
        toast.success('New announcement');
      } else if (notification.type === 'SYSTEM') {
        toast.info(notification.title, { description: notification.message });
      } else if (notification.type === 'PAYMENT_DUE') {
        toast.info(notification.title, { description: notification.message });
      }
    });

    return () => {
      disconnectSocket();
    };
  }, [isAuthenticated, user?.tenantId, addNotification, qc]);

  return null;
};
